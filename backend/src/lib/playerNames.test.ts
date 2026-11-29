import { describe, expect, it } from 'vitest';
import { normalizePlayerName, playerNameScopeWhere } from './playerNames';

describe('normalizePlayerName', () => {
  it('trims surrounding whitespace', () => {
    expect(normalizePlayerName('  Minh  ')).toBe('Minh');
  });

  it('keeps inner spacing and Vietnamese accents', () => {
    expect(normalizePlayerName('  Tín Lê ')).toBe('Tín Lê');
  });
});

describe('playerNameScopeWhere', () => {
  it('scopes a roster name to players without an owner', () => {
    expect(playerNameScopeWhere('Minh', null)).toEqual({
      name: 'Minh',
      friendOwnerId: null,
    });
  });

  it('scopes a friend name to its owner', () => {
    expect(playerNameScopeWhere('Minh', 'user-1')).toEqual({
      name: 'Minh',
      friendOwnerId: 'user-1',
    });
  });

  it('excludes the edited player when checking a rename', () => {
    expect(playerNameScopeWhere('Minh', 'user-1', 'player-9')).toEqual({
      name: 'Minh',
      friendOwnerId: 'user-1',
      id: { not: 'player-9' },
    });
  });
});
