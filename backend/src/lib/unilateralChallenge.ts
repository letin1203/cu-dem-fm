/**
 * "Ne cau thu" (dodge a player) is a one-sided challenge.
 *
 * These helpers are pure so the visibility rules can be unit tested: the
 * challenge must be visible to its requester only, and the target must never be
 * charged.
 */

export interface ChallengeRow {
  requesterPlayerId: string;
  targetPlayerId: string;
  status: string;
  isUnilateral?: boolean | null;
}

export type UnilateralLimitViolation = 'REQUESTER_USED' | 'TARGET_DODGED';

/**
 * Enforce the per-tournament dodge quotas.
 *
 * Each player may dodge once and be dodged once, and the two quotas are
 * independent: being dodged does not stop you from dodging someone else.
 *
 * Every unilateral row counts, whatever its status. A cancellation is not a
 * refund in either direction: refunding the requester would let them dodge one
 * opponent, cancel, then dodge another; refunding the target would silently
 * reopen a slot and invite a second person onto the same victim.
 */
export const checkUnilateralLimits = (
  existing: ReadonlyArray<ChallengeRow & { isUnilateral?: boolean | null }>,
  requesterPlayerId: string,
  targetPlayerId: string,
): UnilateralLimitViolation | null => {
  const unilateral = existing.filter((challenge) => challenge.isUnilateral);
  if (unilateral.some((challenge) => challenge.requesterPlayerId === requesterPlayerId)) {
    return 'REQUESTER_USED';
  }
  if (unilateral.some((challenge) => challenge.targetPlayerId === targetPlayerId)) {
    return 'TARGET_DODGED';
  }
  return null;
};

export interface ChallengeView {
  id: string;
  status: string;
  opponentPlayerId: string;
  direction: 'SENT' | 'RECEIVED';
  isUnilateral: boolean;
}

/**
 * Convert challenge rows into the per-player view returned by the API.
 *
 * A unilateral row is written only for the requester. Skipping the target entry
 * is what hides the feature: any leaked row would let the target discover that
 * they were dodged.
 */
export const buildChallengeViews = (
  challenges: ReadonlyArray<ChallengeRow & { id: string }>,
  viewerPlayerId: string | null,
): Map<string, ChallengeView> => {
  const views = new Map<string, ChallengeView>();
  for (const challenge of challenges) {
    const isUnilateral = Boolean(challenge.isUnilateral);
    if (isUnilateral) {
      if (challenge.requesterPlayerId !== viewerPlayerId) continue;
      views.set(challenge.requesterPlayerId, {
        id: challenge.id,
        status: challenge.status,
        opponentPlayerId: challenge.targetPlayerId,
        direction: 'SENT',
        isUnilateral: true,
      });
      continue;
    }
    views.set(challenge.targetPlayerId, {
      id: challenge.id,
      status: challenge.status,
      opponentPlayerId: challenge.requesterPlayerId,
      direction: 'RECEIVED',
      isUnilateral: false,
    });
    views.set(challenge.requesterPlayerId, {
      id: challenge.id,
      status: challenge.status,
      opponentPlayerId: challenge.targetPlayerId,
      direction: 'SENT',
      isUnilateral: false,
    });
  }
  return views;
};

/**
 * Split accepted challenges into the money rules they imply.
 *
 * Every participating player is a battle opponent, except the target of a
 * unilateral challenge: they neither win nor lose money. The requester pays the
 * fixed fee instead of the normal stake.
 */
export const buildChallengeSettlementMaps = (
  accepted: ReadonlyArray<ChallengeRow>,
): {
  challengeOpponentByPlayerId: Map<string, string>;
  unilateralRequesterIds: Set<string>;
  unilateralTargetIds: Set<string>;
} => {
  const challengeOpponentByPlayerId = new Map<string, string>();
  const unilateralRequesterIds = new Set<string>();
  const unilateralTargetIds = new Set<string>();
  for (const challenge of accepted) {
    if (challenge.isUnilateral) {
      unilateralRequesterIds.add(challenge.requesterPlayerId);
      unilateralTargetIds.add(challenge.targetPlayerId);
      continue;
    }
    challengeOpponentByPlayerId.set(challenge.requesterPlayerId, challenge.targetPlayerId);
    challengeOpponentByPlayerId.set(challenge.targetPlayerId, challenge.requesterPlayerId);
  }
  return { challengeOpponentByPlayerId, unilateralRequesterIds, unilateralTargetIds };
};
