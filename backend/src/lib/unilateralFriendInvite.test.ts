import { describe, expect, it } from 'vitest';
import {
  buildFriendInviteSettlement,
  buildFriendInviteViews,
} from './unilateralFriendInvite';

const normal = { id: 'f1', requesterPlayerId: 'p1', targetPlayerId: 'p2', status: 'ACCEPTED', isUnilateral: false };
const unilateral = { id: 'f2', requesterPlayerId: 'p3', targetPlayerId: 'p4', status: 'ACCEPTED', isUnilateral: true };

describe('buildFriendInviteViews', () => {
  it('shows both sides of a normal invite', () => {
    const views = buildFriendInviteViews([normal], 'p1');
    expect(views.get('p1')).toMatchObject({ direction: 'SENT', opponentPlayerId: 'p2' });
    expect(views.get('p2')).toMatchObject({ direction: 'RECEIVED', opponentPlayerId: 'p1' });
  });

  it('shows a one-sided invite only to its requester', () => {
    const views = buildFriendInviteViews([unilateral], 'p3');
    expect(views.get('p3')).toMatchObject({ isUnilateral: true, opponentPlayerId: 'p4' });
    expect(views.has('p4')).toBe(false);
  });

  it('hides a one-sided invite from the target and bystanders', () => {
    expect(buildFriendInviteViews([unilateral], 'p4').size).toBe(0);
    expect(buildFriendInviteViews([unilateral], 'p9').size).toBe(0);
    expect(buildFriendInviteViews([unilateral], null).size).toBe(0);
  });
});

describe('buildFriendInviteSettlement', () => {
  it('charges 10.000 to each side of a normal pair', () => {
    const { normalFeeByPlayerId, unilateralFeeByPlayerId } = buildFriendInviteSettlement([normal]);
    expect(normalFeeByPlayerId.get('p1')).toBe(10_000);
    expect(normalFeeByPlayerId.get('p2')).toBe(10_000);
    expect(unilateralFeeByPlayerId.size).toBe(0);
  });

  it('charges the requester 20.000 when the target is their own friend', () => {
    const { normalFeeByPlayerId } = buildFriendInviteSettlement([
      { ...normal, requesterOwnsTarget: true },
    ]);
    expect(normalFeeByPlayerId.get('p1')).toBe(20_000);
    expect(normalFeeByPlayerId.has('p2')).toBe(false);
  });

  it('charges only the requester 20.000 for a one-sided invite', () => {
    const { normalFeeByPlayerId, unilateralFeeByPlayerId } = buildFriendInviteSettlement([unilateral]);
    expect(unilateralFeeByPlayerId.get('p3')).toBe(20_000);
    expect(unilateralFeeByPlayerId.has('p4')).toBe(false);
    expect(normalFeeByPlayerId.size).toBe(0);
  });

  it('stacks a normal and a one-sided fee for the same requester', () => {
    const { normalFeeByPlayerId, unilateralFeeByPlayerId } = buildFriendInviteSettlement([
      normal,
      { ...unilateral, requesterPlayerId: 'p1' },
    ]);
    expect(normalFeeByPlayerId.get('p1')).toBe(10_000);
    expect(unilateralFeeByPlayerId.get('p1')).toBe(20_000);
  });
});
