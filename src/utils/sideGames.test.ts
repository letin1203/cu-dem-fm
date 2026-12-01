import { describe, expect, it } from 'vitest';
import {
  canShowFriendInvitePin,
  friendInvitePinState,
  isPendingIncomingFriendInvite,
  isPendingOutgoingFriendInviteTarget,
  isUnilateralFriendInviteTarget,
} from './sideGames';
import type { SideGameAttendance, SideGameInvite } from './sideGames';

const invite = (overrides: Partial<SideGameInvite> = {}): SideGameInvite => ({
  id: 'invite-1',
  status: 'PENDING',
  opponentPlayerId: 'target',
  direction: 'SENT',
  ...overrides,
});

const self = (overrides: Partial<SideGameAttendance> = {}): SideGameAttendance => ({
  status: 'ATTEND',
  field5: false,
  field7: true,
  challenge: null,
  friendInvite: null,
  ...overrides,
});

const player = (overrides: Record<string, unknown> = {}) => ({
  id: 'target',
  tier: 3,
  challenge: null,
  friendInvite: null,
  ...overrides,
});

describe('isPendingIncomingFriendInvite', () => {
  it('is true for the receiver of a pending invite', () => {
    expect(
      isPendingIncomingFriendInvite(
        self({
          friendInvite: invite({
            direction: 'RECEIVED',
            opponentPlayerId: 'requester',
          }),
        }),
        { id: 'requester' },
      ),
    ).toBe(true);
  });

  it('is false when the invite belongs to a different opponent', () => {
    expect(
      isPendingIncomingFriendInvite(
        self({
          friendInvite: invite({
            direction: 'RECEIVED',
            opponentPlayerId: 'someone-else',
          }),
        }),
        { id: 'requester' },
      ),
    ).toBe(false);
  });

  it('is false once the invite is no longer pending', () => {
    expect(
      isPendingIncomingFriendInvite(
        self({
          friendInvite: invite({
            direction: 'RECEIVED',
            status: 'ACCEPTED',
            opponentPlayerId: 'requester',
          }),
        }),
        { id: 'requester' },
      ),
    ).toBe(false);
  });
});

describe('isPendingOutgoingFriendInviteTarget', () => {
  it('is true for the requester looking at the asked player', () => {
    expect(
      isPendingOutgoingFriendInviteTarget(
        'me',
        self({ friendInvite: invite({ direction: 'SENT', opponentPlayerId: 'target' }) }),
        player({
          id: 'target',
          friendInvite: invite({ direction: 'RECEIVED', opponentPlayerId: 'me' }),
        }),
      ),
    ).toBe(true);
  });

  it('is false when the target has no mirrored invite', () => {
    expect(
      isPendingOutgoingFriendInviteTarget(
        'me',
        self({ friendInvite: invite({ direction: 'SENT', opponentPlayerId: 'target' }) }),
        player({ id: 'target' }),
      ),
    ).toBe(false);
  });
});

describe('canShowFriendInvitePin', () => {
  const base = {
    currentPlayerId: 'me',
    field: 'FIELD_7' as const,
    selfTier: 3,
  };

  it('shows the pin to the receiver of a pending invite', () => {
    expect(
      canShowFriendInvitePin({
        ...base,
        currentPlayerId: 'target',
        self: self({
          friendInvite: invite({
            direction: 'RECEIVED',
            opponentPlayerId: 'requester',
          }),
        }),
        selfTier: 1,
        player: player({ id: 'requester', tier: 3 }),
      }),
    ).toBe(true);
  });

  it('shows the pin to the requester while waiting', () => {
    expect(
      canShowFriendInvitePin({
        ...base,
        self: self({ friendInvite: invite({ direction: 'SENT' }) }),
        player: player({
          friendInvite: invite({ direction: 'RECEIVED', opponentPlayerId: 'me' }),
        }),
      }),
    ).toBe(true);
  });

  it('hides the pin when the viewer is not registered on that field', () => {
    expect(
      canShowFriendInvitePin({
        ...base,
        field: 'FIELD_5',
        self: self({ field5: false }),
        player: player(),
      }),
    ).toBe(false);
  });

  it('blocks a fresh pin between two Tier 1-2 players', () => {
    expect(
      canShowFriendInvitePin({
        ...base,
        selfTier: 2,
        self: self(),
        player: player({ tier: 2 }),
      }),
    ).toBe(false);
  });

  it('does not offer a pin next to a player with an existing challenge', () => {
    expect(
      canShowFriendInvitePin({
        ...base,
        self: self(),
        player: player({ challenge: { status: 'PENDING' } }),
      }),
    ).toBe(false);
  });

  it('still shows a pending invite when the viewer has an unrelated challenge', () => {
    expect(
      canShowFriendInvitePin({
        ...base,
        self: self({
          challenge: { status: 'ACCEPTED' },
          friendInvite: invite({ direction: 'SENT', opponentPlayerId: 'target' }),
        }),
        player: player({
          friendInvite: invite({ direction: 'RECEIVED', opponentPlayerId: 'me' }),
        }),
      }),
    ).toBe(true);
  });
});

describe('friendInvitePinState', () => {
  it('marks a received pending invite as INCOMING', () => {
    expect(
      friendInvitePinState({
        currentPlayerId: 'receiver',
        self: self({
          friendInvite: invite({
            direction: 'RECEIVED',
            opponentPlayerId: 'requester',
          }),
        }),
        player: { id: 'requester' },
      }),
    ).toBe('INCOMING');
  });

  it('marks the waiting requester as OUTGOING', () => {
    expect(
      friendInvitePinState({
        currentPlayerId: 'me',
        self: self({
          friendInvite: invite({ direction: 'SENT', opponentPlayerId: 'target' }),
        }),
        player: {
          id: 'target',
          friendInvite: invite({ direction: 'RECEIVED', opponentPlayerId: 'me' }),
        },
      }),
    ).toBe('OUTGOING');
  });

  it('falls back to AVAILABLE when nothing is pending', () => {
    expect(
      friendInvitePinState({
        currentPlayerId: 'me',
        self: self(),
        player: { id: 'target' },
      }),
    ).toBe('AVAILABLE');
  });
});

describe('isUnilateralFriendInviteTarget', () => {
  it('is true only for the requester of an accepted one-sided invite', () => {
    expect(
      isUnilateralFriendInviteTarget(
        'me',
        self({
          friendInvite: invite({
            direction: 'SENT',
            status: 'ACCEPTED',
            isUnilateral: true,
            opponentPlayerId: 'target',
          }),
        }),
        { id: 'target' },
      ),
    ).toBe(true);
  });

  it('is false for a normal accepted invite', () => {
    expect(
      isUnilateralFriendInviteTarget(
        'me',
        self({
          friendInvite: invite({
            direction: 'SENT',
            status: 'ACCEPTED',
            opponentPlayerId: 'target',
          }),
        }),
        { id: 'target' },
      ),
    ).toBe(false);
  });
});

describe('friendInvitePinState for a one-sided invite', () => {
  it('reports UNILATERAL to the requester', () => {
    expect(
      friendInvitePinState({
        currentPlayerId: 'me',
        self: self({
          friendInvite: invite({
            direction: 'SENT',
            status: 'ACCEPTED',
            isUnilateral: true,
            opponentPlayerId: 'target',
          }),
        }),
        player: { id: 'target' },
      }),
    ).toBe('UNILATERAL');
  });

  it('offers the target an ordinary pin, because the server hides the invite', () => {
    expect(
      canShowFriendInvitePin({
        currentPlayerId: 'target',
        field: 'FIELD_7',
        self: self(),
        selfTier: 3,
        player: { id: 'me' },
      }),
    ).toBe(true);
  });
});


