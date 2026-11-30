import { describe, expect, it } from 'vitest';
import { buildChallengeSettlementMaps, buildChallengeViews } from './unilateralChallenge';

const normal = { id: 'c1', requesterPlayerId: 'p1', targetPlayerId: 'p2', status: 'ACCEPTED', isUnilateral: false };
const unilateral = { id: 'c2', requesterPlayerId: 'p3', targetPlayerId: 'p4', status: 'ACCEPTED', isUnilateral: true };

describe('buildChallengeViews', () => {
  it('shows both sides of a normal challenge to its pair', () => {
    const views = buildChallengeViews([normal], 'p1');
    expect(views.get('p1')).toMatchObject({ direction: 'SENT', opponentPlayerId: 'p2', isUnilateral: false });
    expect(views.get('p2')).toMatchObject({ direction: 'RECEIVED', opponentPlayerId: 'p1' });
  });

  it('shows a unilateral challenge only to its requester', () => {
    const views = buildChallengeViews([unilateral], 'p3');
    expect(views.get('p3')).toMatchObject({ direction: 'SENT', opponentPlayerId: 'p4', isUnilateral: true });
    expect(views.has('p4')).toBe(false);
  });

  it('hides a unilateral challenge from the target', () => {
    const views = buildChallengeViews([unilateral], 'p4');
    expect(views.has('p4')).toBe(false);
    expect(views.has('p3')).toBe(false);
  });

  it('hides a unilateral challenge from any other viewer', () => {
    expect(buildChallengeViews([unilateral], 'p9').size).toBe(0);
    expect(buildChallengeViews([unilateral], null).size).toBe(0);
  });
});

describe('buildChallengeSettlementMaps', () => {
  it('maps a normal challenge as a battle pair', () => {
    const result = buildChallengeSettlementMaps([normal]);
    expect(result.challengeOpponentByPlayerId.get('p1')).toBe('p2');
    expect(result.challengeOpponentByPlayerId.get('p2')).toBe('p1');
    expect(result.unilateralRequesterIds.size).toBe(0);
  });

  it('excludes a unilateral pair from battle money', () => {
    const result = buildChallengeSettlementMaps([unilateral]);
    expect(result.challengeOpponentByPlayerId.has('p3')).toBe(false);
    expect(result.challengeOpponentByPlayerId.has('p4')).toBe(false);
    expect(result.unilateralRequesterIds.has('p3')).toBe(true);
    expect(result.unilateralTargetIds.has('p4')).toBe(true);
  });

  it('keeps mixed challenges apart', () => {
    const result = buildChallengeSettlementMaps([normal, unilateral]);
    expect(result.challengeOpponentByPlayerId.get('p1')).toBe('p2');
    expect(result.unilateralRequesterIds.has('p3')).toBe(true);
  });
});
