export interface AiSplitPayloadInput {
  playerIds: string[];
  teamCount: number;
  battlePairs: Array<{ firstId: string; secondId: string }>;
  /**
   * Tournament whose accepted challenges and friend invites the split must
   * honour. The API only enforces those pairs when it receives this id.
   */
  tournamentId?: string | null;
  taskId?: string;
}

export interface AiSplitPayload {
  playerIds: string[];
  teamCount: number;
  battlePairs: Array<{ firstId: string; secondId: string }>;
  tournamentId?: string;
}

/**
 * Build the body for `POST /tournaments/ai-split`.
 *
 * The tournament id is required for correctness, not just for saving: without
 * it the server never loads the accepted pairs, so a battle pair could be
 * placed together and a friend pair apart. Preview-only runs still send it.
 */
export const buildAiSplitPayload = ({
  playerIds,
  teamCount,
  battlePairs,
  tournamentId,
}: AiSplitPayloadInput): AiSplitPayload => ({
  playerIds,
  teamCount,
  battlePairs,
  ...(tournamentId ? { tournamentId } : {}),
});
