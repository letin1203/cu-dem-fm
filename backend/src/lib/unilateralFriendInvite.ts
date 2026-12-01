/**
 * "Don phuong ru ban" (one-sided friend invite) is a friend invite that skips
 * the target's consent.
 *
 * These helpers are pure so the visibility and money rules can be unit tested:
 * the invite must be visible to its requester only, the target must never be
 * charged, and the requester pays a fixed 20.000 fee.
 */

export interface FriendInviteRow {
  requesterPlayerId: string;
  targetPlayerId: string;
  status: string;
  isUnilateral?: boolean | null;
}

export interface FriendInviteView {
  id: string;
  status: string;
  opponentPlayerId: string;
  direction: 'SENT' | 'RECEIVED';
  isUnilateral: boolean;
}

/**
 * Convert friend-invite rows into the per-player view returned by the API.
 *
 * A unilateral invite is written only for the requester. Skipping the target
 * entry is what hides the feature: any leaked row would tell the target that
 * somebody silently pulled them onto their team.
 */
export const buildFriendInviteViews = (
  invites: ReadonlyArray<FriendInviteRow & { id: string }>,
  viewerPlayerId: string | null,
): Map<string, FriendInviteView> => {
  const views = new Map<string, FriendInviteView>();
  for (const invite of invites) {
    const isUnilateral = Boolean(invite.isUnilateral);
    if (isUnilateral) {
      if (invite.requesterPlayerId !== viewerPlayerId) continue;
      views.set(invite.requesterPlayerId, {
        id: invite.id,
        status: invite.status,
        opponentPlayerId: invite.targetPlayerId,
        direction: 'SENT',
        isUnilateral: true,
      });
      continue;
    }
    views.set(invite.targetPlayerId, {
      id: invite.id,
      status: invite.status,
      opponentPlayerId: invite.requesterPlayerId,
      direction: 'RECEIVED',
      isUnilateral: false,
    });
    views.set(invite.requesterPlayerId, {
      id: invite.id,
      status: invite.status,
      opponentPlayerId: invite.targetPlayerId,
      direction: 'SENT',
      isUnilateral: false,
    });
  }
  return views;
};

/** Fixed fee the requester pays for a one-sided friend invite. */
export const UNILATERAL_FRIEND_INVITE_FEE = 20_000;

export interface FriendInviteSettlement {
  /** Normal friend-pair fee per player id. */
  normalFeeByPlayerId: Map<string, number>;
  /** One-sided friend-pair fee, charged to the requester only. */
  unilateralFeeByPlayerId: Map<string, number>;
}

/**
 * Split accepted friend invites into the money rules they imply.
 *
 * A normal invite charges the requester 10.000 (20.000 when the target is the
 * requester's own friend, which covers the friend's share too) and charges the
 * target 10.000 unless it is that same own friend. A one-sided invite charges
 * the requester a flat 20.000 and leaves the target untouched.
 *
 * The two fees are kept in separate maps so settlement can label them
 * differently and so a player holding both is charged both.
 */
export const buildFriendInviteSettlement = (
  accepted: ReadonlyArray<
    FriendInviteRow & {
      /** True when the target belongs to the requester's own account. */
      requesterOwnsTarget?: boolean;
    }
  >,
): FriendInviteSettlement => {
  const normalFeeByPlayerId = new Map<string, number>();
  const unilateralFeeByPlayerId = new Map<string, number>();
  const add = (map: Map<string, number>, playerId: string, amount: number) =>
    map.set(playerId, (map.get(playerId) ?? 0) + amount);
  for (const invite of accepted) {
    if (invite.isUnilateral) {
      add(unilateralFeeByPlayerId, invite.requesterPlayerId, UNILATERAL_FRIEND_INVITE_FEE);
      continue;
    }
    add(normalFeeByPlayerId, invite.requesterPlayerId, invite.requesterOwnsTarget ? 20_000 : 10_000);
    if (!invite.requesterOwnsTarget) add(normalFeeByPlayerId, invite.targetPlayerId, 10_000);
  }
  return { normalFeeByPlayerId, unilateralFeeByPlayerId };
};
