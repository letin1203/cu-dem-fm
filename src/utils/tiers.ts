/**
 * Tier system shared by the UI.
 *
 * Tiers run 1..6.5 in half steps (1 is strongest). A half tier belongs to the
 * whole tier below it: 1.5 is in group 1, 2.5 in group 2. Every "Tier 1-2"
 * style rule must use `tierGroup` so a fractional tier is never overlooked.
 */

/** Every selectable tier, strongest first. */
export const TIER_VALUES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5] as const;

export const tierGroup = (tier: number): number => Math.floor(tier);

export const isLowTier = (tier: number): boolean => tierGroup(tier) <= 2;

export const isTopTier = (tier: number): boolean => tierGroup(tier) === 1;

/** Compact label, e.g. 1.5 -> "T1.5". */
export const tierLabel = (tier: number): string => `T${tier}`;

/** Whether two players may challenge or friend each other by tier rules. */
export const isSameTierRange = (first: number, second: number): boolean =>
  isLowTier(first) === isLowTier(second);
