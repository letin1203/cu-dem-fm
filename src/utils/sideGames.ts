export type InviteDirection = 'SENT' | 'RECEIVED';

import { isLowTier } from './tiers';

export interface SideGameInvite {
  id: string;
  status: string;
  opponentPlayerId: string;
  direction: InviteDirection;
  isUnilateral?: boolean;
}

export interface InvitePlayer {
  id?: string;
  tier?: number;
  challenge?: { status: string } | null;
  friendInvite?: SideGameInvite | null;
}

export interface SideGameAttendance {
  status?: string;
  field5?: boolean;
  field7?: boolean;
  challenge?: { status: string } | null;
  friendInvite?: SideGameInvite | null;
}

/**
 * The recipient of a pending friend invite has no card of their own that shows
 * the invite, so the invite must stay reachable from the requester's card.
 */
export const isPendingIncomingFriendInvite = (
  self: SideGameAttendance | undefined,
  player: InvitePlayer,
): boolean =>
  Boolean(
    self?.friendInvite?.direction === 'RECEIVED' &&
      self.friendInvite.status === 'PENDING' &&
      self.friendInvite.opponentPlayerId === player.id,
  );

export const isPendingOutgoingFriendInviteTarget = (
  selfPlayerId: string | null,
  self: SideGameAttendance | undefined,
  player: InvitePlayer,
): boolean =>
  Boolean(
    self?.friendInvite?.direction === 'SENT' &&
      self.friendInvite.status === 'PENDING' &&
      player.friendInvite?.direction === 'RECEIVED' &&
      player.friendInvite?.status === 'PENDING' &&
      player.friendInvite?.opponentPlayerId === selfPlayerId,
  );

/**
 * The requester's own one-sided invite. It exists only on their side, is already
 * accepted, and must stay visible so they can review or cancel it.
 */
export const isUnilateralFriendInviteTarget = (
  selfPlayerId: string | null,
  self: SideGameAttendance | undefined,
  player: InvitePlayer,
): boolean =>
  Boolean(
    self?.friendInvite?.direction === 'SENT' &&
      self.friendInvite.isUnilateral &&
      self.friendInvite.status === 'ACCEPTED' &&
      self.friendInvite.opponentPlayerId === player.id,
  );

/**
 * Decide whether the friend-invite pin is rendered next to a player.
 *
 * A pending invite keeps the pin visible for both halves so either side can
 * open it. Without that, the receiver had nothing to click and the invite was
 * effectively invisible.
 */
export const canShowFriendInvitePin = (options: {
  currentPlayerId: string | null;
  field: 'FIELD_5' | 'FIELD_7';
  self: SideGameAttendance | undefined;
  selfTier: number;
  player: InvitePlayer;
}): boolean => {
  const { currentPlayerId, field, self, selfTier, player } = options;
  if (!currentPlayerId || player.id === currentPlayerId) return false;
  if (self?.status !== 'ATTEND') return false;
  if (field === 'FIELD_5' ? !self.field5 : !self.field7) return false;
  // A pending invite is already stored, so both halves must be able to reach it
  // and resolve it (accept, decline, cancel) even when either side has since
  // picked up an unrelated challenge. Hiding it would strand the invite forever.
  if (
    isPendingIncomingFriendInvite(self, player) ||
    isPendingOutgoingFriendInviteTarget(currentPlayerId, self, player) ||
    isUnilateralFriendInviteTarget(currentPlayerId, self, player)
  )
    return true;
  if (self.challenge) return false;
  return (
    !player.challenge &&
    !self.friendInvite &&
    !player.friendInvite &&
    !(isLowTier(selfTier) && isLowTier(player.tier ?? 0))
  );
};

export type FriendInvitePinState = 'INCOMING' | 'OUTGOING' | 'UNILATERAL' | 'AVAILABLE';

/**
 * Visual state for the friend-invite pin. A pending invite is the only
 * actionable state for the receiver, so it is highlighted instead of looking
 * like an ordinary "invite this player" button.
 */
export const friendInvitePinState = (options: {
  currentPlayerId: string | null;
  self: SideGameAttendance | undefined;
  player: InvitePlayer;
}): FriendInvitePinState => {
  if (isPendingIncomingFriendInvite(options.self, options.player))
    return 'INCOMING';
  if (
    isPendingOutgoingFriendInviteTarget(
      options.currentPlayerId,
      options.self,
      options.player,
    )
  )
    return 'OUTGOING';
  if (
    isUnilateralFriendInviteTarget(
      options.currentPlayerId,
      options.self,
      options.player,
    )
  )
    return 'UNILATERAL';
  return 'AVAILABLE';
};

