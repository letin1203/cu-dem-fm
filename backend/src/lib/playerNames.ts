/**
 * Player names are only unique inside a scope: the main roster (players with no
 * owner) or one owner's friend list. These helpers keep the routes and the
 * partial unique indexes in sync.
 */
export const normalizePlayerName = (name: string): string => name.trim();

export const playerNameScopeWhere = (
  name: string,
  friendOwnerId: string | null,
  excludeId?: string,
): { name: string; friendOwnerId: string | null; id?: { not: string } } => ({
  name: normalizePlayerName(name),
  friendOwnerId,
  ...(excludeId ? { id: { not: excludeId } } : {}),
});
