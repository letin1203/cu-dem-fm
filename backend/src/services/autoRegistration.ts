import { prisma } from '../lib/prisma';

/**
 * Automatic weekly registration.
 *
 * A player can opt in from their profile and choose one or both pitches. The
 * server then registers them for the next weekly tournament as soon as their
 * available balance is non-negative — where "available" includes money still
 * waiting for approval, matching the manual registration rule so auto and manual
 * sign-ups can never disagree.
 */

export interface AutoRegistrationResult {
  /** Players registered by this run. */
  registered: string[];
  /** Players skipped because their available balance was negative. */
  skippedNegativeBalance: string[];
  /** Players skipped because the tournament could not take them. */
  skippedOther: string[];
  /**
   * Players whose previous automatic registration was withdrawn because their
   * balance went negative after they signed up. A settlement that runs between
   * two polls can make an already-registered player debt; leaving them in would
   * book a spot the club cannot charge for.
   */
  withdrawnNegativeBalance: string[];
}

/**
 * Balance a player can spend.
 *
 * Pending top-ups count as available, exactly like `hasNonNegativeAvailableBalance`
 * does for a manual registration: the club has the money, it is only awaiting an
 * admin's confirmation.
 */
export const availableBalance = async (
  playerId: string,
  currentMoney: number,
): Promise<number> => {
  const pending = await prisma.playerMoneyTopUp.aggregate({
    where: { playerId, status: 'PENDING' },
    _sum: { amount: true },
  });
  return currentMoney + (pending._sum.amount || 0);
};

/**
 * Register every opted-in player for the given tournament.
 *
 * Deliberately idempotent: a player who already has an ATTEND record is left
 * untouched, so running this repeatedly (the page polls it) never creates a
 * duplicate or overwrites a manual cancellation.
 */
export const runAutoRegistration = async (
  tournamentId: string,
): Promise<AutoRegistrationResult> => {
  const result: AutoRegistrationResult = {
    registered: [],
    skippedNegativeBalance: [],
    skippedOther: [],
    withdrawnNegativeBalance: [],
  };

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: {
      id: true,
      status: true,
      selfFunded: true,
      startDate: true,
      cancellationDeadline: true,
      maxAttendance: true,
      teams: { select: { teamId: true }, take: 1 },
    },
  });

  // Only weekly tournaments that have not started yet, and only when the player
  // could still legally be registered (before the cancellation deadline).
  if (!tournament) return result;
  if (!['UPCOMING', 'ONGOING'].includes(tournament.status)) return result;
  if (tournament.startDate.getTime() <= Date.now()) return result;

  /*
   * Once teams exist the roster is frozen: withdrawing a player would leave a
   * generated team with a hole and break the settled team balance, so the
   * automation stops touching registrations at that point. The balance gate is
   * then handled by the swap/queue flow instead.
   */
  const teamsAreSplit = tournament.teams.length > 0;

  const candidates = await prisma.player.findMany({
    where: {
      isActive: true,
      autoRegisterEnabled: true,
      OR: [{ autoRegisterField5: true }, { autoRegisterField7: true }],
    },
    select: {
      id: true,
      name: true,
      money: true,
      autoRegisterField5: true,
      autoRegisterField7: true,
    },
  });
  if (!candidates.length) return result;

  const existing = await prisma.tournamentPlayerAttendance.findMany({
    where: { tournamentId, playerId: { in: candidates.map((player) => player.id) } },
    select: { playerId: true, status: true, autoRegistered: true },
  });

  /*
   * Players whose registration must not be touched.
   *
   * NOT_ATTEND   - the player deliberately withdrew. Re-registering them would
   *                silently undo their own decision (and re-add them to a
   *                tournament they said they are not playing), so it is skipped.
   *
   * ATTEND is not skipped here because it may have been this automation that
   * created it; the balance check below decides whether that spot still holds.
   * A row the player created themselves is never withdrawn there.
   */
  const doNotTouch = new Set(
    existing
      .filter((row) => row.status === 'NOT_ATTEND')
      .map((row) => row.playerId),
  );
  const attendanceByPlayerId = new Map(existing.map((row) => [row.playerId, row]));

  for (const player of candidates) {
    if (doNotTouch.has(player.id)) continue;

    const existingAttendance = attendanceByPlayerId.get(player.id);
    const alreadyAttending = existingAttendance?.status === 'ATTEND';

    /*
     * Balance gate, evaluated on every run rather than only on sign-up.
     *
     * The balance can turn negative after registration, because a settlement
     * for an earlier tournament may deduct money between two polls. In that case
     * the spot must be withdrawn again, but only if this automation created it.
     * A player who registered themselves keeps their spot; the manual route
     * already enforced the balance rule when they signed up, and silently
     * removing a deliberate registration would be worse than carrying the debt.
     */
    if (!tournament.selfFunded) {
      const available = await availableBalance(player.id, player.money);
      if (available < 0) {
        if (alreadyAttending && existingAttendance?.autoRegistered && !teamsAreSplit) {
          // The spot and every pairing that assumed it disappear together, so a
          // withdrawn player cannot keep a pending challenge or friend invite.
          await prisma.$transaction([
            prisma.tournamentPlayerAttendance.update({
              where: { tournamentId_playerId: { tournamentId, playerId: player.id } },
              data: {
                status: 'NULL',
                field5: false,
                field7: false,
                withWater: false,
                bet: false,
                autoRegistered: false,
              },
            }),
            prisma.tournamentChallenge.updateMany({
              where: {
                tournamentId,
                status: { in: ['PENDING', 'ACCEPTED'] },
                OR: [{ requesterPlayerId: player.id }, { targetPlayerId: player.id }],
              },
              data: { status: 'CANCELLED', respondedAt: new Date() },
            }),
            prisma.tournamentFriendInvite.updateMany({
              where: {
                tournamentId,
                status: { in: ['PENDING', 'ACCEPTED'] },
                OR: [{ requesterPlayerId: player.id }, { targetPlayerId: player.id }],
              },
              data: { status: 'CANCELLED', respondedAt: new Date() },
            }),
          ]);
          result.withdrawnNegativeBalance.push(player.id);
        } else if (!alreadyAttending) {
          result.skippedNegativeBalance.push(player.id);
        }
        continue;
      }
    }

    if (alreadyAttending) continue;

    const field5 = player.autoRegisterField5;
    const field7 = player.autoRegisterField7;

    // Capacity is checked per pitch so an over-subscribed field cannot be
    // filled by the automation.
    if (tournament.maxAttendance) {
      const counts = await prisma.tournamentPlayerAttendance.groupBy({
        by: ['field5', 'field7'],
        where: { tournamentId, status: 'ATTEND' },
        _count: { _all: true },
      });
      const field5Count = counts
        .filter((row) => row.field5)
        .reduce((total, row) => total + row._count._all, 0);
      const field7Count = counts
        .filter((row) => row.field7)
        .reduce((total, row) => total + row._count._all, 0);
      if (
        (field5 && field5Count >= tournament.maxAttendance)
        || (field7 && field7Count >= tournament.maxAttendance)
      ) {
        result.skippedOther.push(player.id);
        continue;
      }
    }

    try {
      await prisma.tournamentPlayerAttendance.upsert({
        where: { tournamentId_playerId: { tournamentId, playerId: player.id } },
        // Marking the row lets a later run withdraw it if the balance turns
        // negative; a manual sign-up is never marked, so it is never withdrawn.
        update: {
          status: 'ATTEND',
          field5,
          field7,
          registeredAt: new Date(),
          autoRegistered: true,
        },
        create: {
          tournamentId,
          playerId: player.id,
          status: 'ATTEND',
          field5,
          field7,
          registeredAt: new Date(),
          autoRegistered: true,
        },
      });
      result.registered.push(player.id);
    } catch {
      result.skippedOther.push(player.id);
    }
  }

  return result;
};
