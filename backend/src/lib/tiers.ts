/**
 * Tier system.
 *
 * Tiers run from 1 (strongest) to 6.5 (weakest) in half steps, so a player can
 * sit between two whole tiers. A half tier belongs to the whole tier below it:
 * 1.5 is in group 1, 2.5 in group 2, and so on. Grouping keeps the existing
 * "Tier 1-2 / Tier 3-6" rules working unchanged while the exact value feeds the
 * balancing maths, which is what makes the split more precise.
 */

/** Every allowed tier value, strongest first. */
export const TIER_VALUES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5] as const;

export const MIN_TIER = 1;
export const MAX_TIER = 6.5;

/** A tier is valid when it is a half-step inside the supported range. */
export const isValidTier = (tier: unknown): tier is number =>
  typeof tier === 'number' &&
  Number.isFinite(tier) &&
  tier >= MIN_TIER &&
  tier <= MAX_TIER &&
  Number.isInteger(tier * 2);

/**
 * Whole tier a value belongs to. 1.5 -> 1, 2.5 -> 2, 6.5 -> 6.
 *
 * This is the single source of truth for every "Tier 1-2" style rule; adding a
 * new half tier never needs those rules to change.
 */
export const tierGroup = (tier: number): number => Math.floor(tier);

/** Tier 1-2 group (1, 1.5, 2, 2.5): the protected, strongest players. */
export const isLowTier = (tier: number): boolean => tierGroup(tier) <= 2;

/** Tier 1 group (1, 1.5): used to spread the very best players evenly. */
export const isTopTier = (tier: number): boolean => tierGroup(tier) === 1;

/** Compact label, e.g. 1.5 -> "T1.5". */
export const tierLabel = (tier: number): string => `T${tier}`;

/** Allowed tiers ascending, useful for selects and iteration. */
export const sortedTierValues = (): number[] => [...TIER_VALUES].sort((a, b) => a - b);
