import { describe, expect, it } from 'vitest';
import { findTeamSplitConstraintViolations } from './tournamentRules';

const pairs = {
  battlePairs: [] as Array<{ firstId: string; secondId: string }>,
  friendInvitePairs: [] as Array<{ firstId: string; secondId: string }>,
};

describe('findTeamSplitConstraintViolations', () => {
  it('reports a battle pair placed on the same team', () => {
    const result = findTeamSplitConstraintViolations(
      [
        ['a', 'b'],
        ['c'],
      ],
      { ...pairs, battlePairs: [{ firstId: 'a', secondId: 'b' }] },
    );
    expect(result.battlesTogether).toBe(1);
    expect(result.friendsApart).toBe(0);
  });

  it('accepts a battle pair on different teams', () => {
    const result = findTeamSplitConstraintViolations(
      [
        ['a'],
        ['b'],
      ],
      { ...pairs, battlePairs: [{ firstId: 'a', secondId: 'b' }] },
    );
    expect(result.battlesTogether).toBe(0);
  });

  it('reports a friend pair placed on different teams', () => {
    const result = findTeamSplitConstraintViolations(
      [
        ['a'],
        ['b'],
      ],
      { ...pairs, friendInvitePairs: [{ firstId: 'a', secondId: 'b' }] },
    );
    expect(result.friendsApart).toBe(1);
    expect(result.battlesTogether).toBe(0);
  });

  it('accepts a friend pair together', () => {
    const result = findTeamSplitConstraintViolations(
      [
        ['a', 'b'],
        ['c'],
      ],
      { ...pairs, friendInvitePairs: [{ firstId: 'a', secondId: 'b' }] },
    );
    expect(result.friendsApart).toBe(0);
  });

  it('ignores pairs whose players are not in the layout', () => {
    const result = findTeamSplitConstraintViolations([['a'], ['c']], {
      battlePairs: [{ firstId: 'a', secondId: 'missing' }],
      friendInvitePairs: [{ firstId: 'a', secondId: 'missing' }],
    });
    expect(result).toEqual({ battlesTogether: 0, friendsApart: 0 });
  });

  it('handles an empty layout', () => {
    expect(findTeamSplitConstraintViolations([], pairs)).toEqual({
      battlesTogether: 0,
      friendsApart: 0,
    });
  });
});
