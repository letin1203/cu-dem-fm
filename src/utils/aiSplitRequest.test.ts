import { describe, expect, it } from 'vitest';
import { buildAiSplitPayload } from './aiSplitRequest';

describe('buildAiSplitPayload', () => {
  const base = {
    playerIds: ['a', 'b', 'c'],
    teamCount: 3,
    battlePairs: [{ firstId: 'a', secondId: 'b' }],
  };

  it('includes the tournament id so the server can apply accepted pairs', () => {
    expect(buildAiSplitPayload({ ...base, tournamentId: 't-1' })).toEqual({
      ...base,
      tournamentId: 't-1',
    });
  });

  it('omits a missing tournament id instead of sending null', () => {
    expect(buildAiSplitPayload({ ...base, tournamentId: null })).toEqual(base);
  });

  it('omits an empty tournament id', () => {
    expect(buildAiSplitPayload({ ...base, tournamentId: '' })).toEqual(base);
  });
});
