import { prisma } from './prisma';

export const getDefaultCancellationDeadline = (startDate: Date): Date => {
  const deadline = new Date(startDate);
  const daysSinceThursday = (deadline.getDay() - 4 + 7) % 7;
  deadline.setDate(deadline.getDate() - daysSinceThursday);
  deadline.setHours(14, 0, 0, 0);
  if (deadline.getTime() >= startDate.getTime()) {
    deadline.setDate(deadline.getDate() - 7);
  }
  return deadline;
};

export const getTournamentCancellationDeadline = (tournament: {
  startDate: Date;
  cancellationDeadline: Date | null;
}): Date => tournament.cancellationDeadline ?? getDefaultCancellationDeadline(tournament.startDate);

export const hasNonNegativeAvailableBalance = async (
  playerId: string,
  currentBalance: number,
): Promise<boolean> => {
  if (currentBalance >= 0) return true;

  const pendingTopUps = await prisma.playerMoneyTopUp.aggregate({
    where: { playerId, status: 'PENDING' },
    _sum: { amount: true },
  });
  return currentBalance + (pendingTopUps._sum.amount || 0) >= 0;
};

export const hasAttendanceCapacity = async (
  tournamentId: string,
  maxAttendance: number | null | undefined,
  field5: boolean,
  field7: boolean,
  additions = 1,
): Promise<boolean> => {
  if (!maxAttendance) return true;
  const [field5Count, field7Count] = await Promise.all([
    field5 ? prisma.tournamentPlayerAttendance.count({ where: { tournamentId, status: { in: ['ATTEND', 'ATTENDING'] }, field5: true } }) : 0,
    field7 ? prisma.tournamentPlayerAttendance.count({ where: { tournamentId, status: { in: ['ATTEND', 'ATTENDING'] }, field7: true } }) : 0,
  ]);
  return (!field5 || field5Count + additions <= maxAttendance) && (!field7 || field7Count + additions <= maxAttendance);
};

export const isChallengeEligible = (
  attendance: { status: string; field5: boolean; field7: boolean } | null,
  field: string | null,
): boolean =>
  attendance?.status === 'ATTEND'
  && (field === 'FIELD_5' ? attendance.field5 : field === 'FIELD_7' ? attendance.field7 : false);

export interface TeamSplitAssignment {
  teams: string[][];
}

/**
 * Check that a submitted team layout honours the tournament's accepted pairs.
 *
 * A battle pair must be on different teams and a friend-invite pair must be on
 * the same team. `apply-ai-teams` trusts the client's layout, so this is the
 * only place that can stop a stale or tampered roster from being stored.
 *
 * Pairs whose players are not part of the layout are ignored, because a player
 * can be filtered out (wrong pitch, inactive) between the preview and the save.
 */
export const findTeamSplitConstraintViolations = (
  teams: string[][],
  options: {
    battlePairs: Array<{ firstId: string; secondId: string }>;
    friendInvitePairs: Array<{ firstId: string; secondId: string }>;
  },
): { battlesTogether: number; friendsApart: number } => {
  const teamIndexByPlayer = new Map<string, number>();
  teams.forEach((team, index) => {
    team.forEach((playerId) => teamIndexByPlayer.set(playerId, index));
  });
  const bothPresent = (pair: { firstId: string; secondId: string }) =>
    teamIndexByPlayer.has(pair.firstId) && teamIndexByPlayer.has(pair.secondId);
  return {
    battlesTogether: options.battlePairs.filter(
      (pair) =>
        bothPresent(pair) &&
        teamIndexByPlayer.get(pair.firstId) === teamIndexByPlayer.get(pair.secondId),
    ).length,
    friendsApart: options.friendInvitePairs.filter(
      (pair) =>
        bothPresent(pair) &&
        teamIndexByPlayer.get(pair.firstId) !== teamIndexByPlayer.get(pair.secondId),
    ).length,
  };
};
