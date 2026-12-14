import { describe, expect, it } from 'vitest';
import {
  buildBalancedTeams,
  generateBalancedTeams,
  type TeamGenerationPlayer,
} from './teamGeneration';
import { isValidTier, tierGroup } from '../lib/tiers';

const player = (
  id: string,
  tier: number,
  position = 'MID',
  positionSecond: string | null = null,
): TeamGenerationPlayer => ({
  id,
  name: `Player ${id}`,
  position,
  positionSecond,
  tier,
  avatar: null,
});

const totalTier = (players: TeamGenerationPlayer[]) =>
  players.reduce((sum, item) => sum + item.tier, 0);

const lowTierCount = (players: TeamGenerationPlayer[]) =>
  players.filter((item) => tierGroup(item.tier) <= 2).length;

describe('tier helpers', () => {
  it('accepts half steps and rejects everything else', () => {
    for (const tier of [1, 1.5, 2, 2.5, 6, 6.5]) expect(isValidTier(tier)).toBe(true);
    for (const tier of [0, 0.5, 1.25, 7, 6.75, Number.NaN]) expect(isValidTier(tier)).toBe(false);
  });

  it('puts a half tier in the whole tier below it', () => {
    expect(tierGroup(1.5)).toBe(1);
    expect(tierGroup(2.5)).toBe(2);
    expect(tierGroup(6.5)).toBe(6);
  });
});

describe('generateBalancedTeams with half tiers', () => {
  it('allocates every fractional player exactly once', () => {
    // An integer 1..6 loop would drop the .5 players entirely.
    const tiers = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5];
    const players = [
      ...Array.from({ length: 3 }, (_, index) => player(`gk${index}`, 3, 'GK')),
      ...Array.from({ length: 24 }, (_, index) => player(`p${index}`, tiers[index % tiers.length])),
    ];

    const teams = generateBalancedTeams(players, 3);
    const ids = teams.flatMap((team) => team.players.map((item) => item.id));

    expect(ids).toHaveLength(players.length);
    expect(new Set(ids).size).toBe(players.length);
  });

  it('keeps the Tier 1 group (1 and 1.5) evenly spread', () => {
    const players = [
      ...Array.from({ length: 3 }, (_, index) => player(`t1-${index}`, 1)),
      ...Array.from({ length: 3 }, (_, index) => player(`t15-${index}`, 1.5)),
      ...Array.from({ length: 18 }, (_, index) => player(`t${index}`, 3 + (index % 7) * 0.5)),
    ];

    const teams = generateBalancedTeams(players, 3);
    const counts = teams.map((team) => team.players.filter((item) => tierGroup(item.tier) === 1).length);

    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it('keeps the Tier 1-2 group spread within one player', () => {
    const players = [
      ...Array.from({ length: 2 }, (_, index) => player(`t1-${index}`, 1)),
      ...Array.from({ length: 3 }, (_, index) => player(`t15-${index}`, 1.5)),
      ...Array.from({ length: 4 }, (_, index) => player(`t2-${index}`, 2)),
      ...Array.from({ length: 3 }, (_, index) => player(`t25-${index}`, 2.5)),
      ...Array.from({ length: 18 }, (_, index) => player(`t${index}`, 3 + (index % 7) * 0.5)),
    ];

    const teams = generateBalancedTeams(players, 3);
    const counts = teams.map((team) => lowTierCount(team.players));

    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it('balances total tier across equal-size teams using fractional values', () => {
    const tiers = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5];
    const players = [
      ...Array.from({ length: 3 }, (_, index) => player(`gk${index}`, 3, 'GK')),
      ...Array.from({ length: 27 }, (_, index) => player(`p${index}`, tiers[index % tiers.length])),
    ];

    const result = buildBalancedTeams(players, 3);
    const totals = result.teams.map((team) => totalTier(team.players));

    // 30 players, 10 per team: the best possible spread is at most one tier
    // step (a swapped half tier) because totals are no longer integers.
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThanOrEqual(1.5);
  });

  it('sorts a team by tier with half tiers in the right place', () => {
    const players = [
      ...Array.from({ length: 2 }, (_, index) => player(`gk${index}`, 3, 'GK')),
      player('a', 1),
      player('b', 1.5),
      player('c', 2.5),
      player('d', 2),
    ];
    const teams = generateBalancedTeams(players, 2);
    const outfieldTiers = teams
      .flatMap((team) => team.players)
      .filter((item) => item.position !== 'GK')
      .map((item) => item.tier);

    expect(outfieldTiers).toHaveLength(4);
    for (const team of teams) {
      const tiers = team.players
        .filter((item) => item.position !== 'GK')
        .map((item) => item.tier);
      expect(tiers).toEqual([...tiers].sort((first, second) => first - second));
    }
  });
});


