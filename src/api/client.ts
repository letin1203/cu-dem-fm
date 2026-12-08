import axios from 'axios';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Single source of truth for the backend URL.
 *
 * Set `VITE_API_BASE_URL` in the environment (Vercel project settings or the
 * deploy workflow) — never hardcode a deployment host in the repo.
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

class ApiClient {
  private client: any;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000, // Increased timeout to 30 seconds for cold starts
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config: any) => {
        // Note: We can't directly import the store here due to circular dependency
        // So we'll get the token from localStorage
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error: any) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors and retries
    this.client.interceptors.response.use(
      (response: any) => response,
      async (error: any) => {
        const originalRequest = error.config;
        
        // Retry logic for timeout errors (cold start issues)
        if (error.code === 'ECONNABORTED' && error.message.includes('timeout') && !originalRequest._retry) {
          originalRequest._retry = true;
          originalRequest.timeout = 60000; // Very long timeout for retry (60s)
          
          // Add a small delay before retry
          await new Promise(resolve => setTimeout(resolve, 1000));
          return this.client(originalRequest);
        }
        
        // Also handle network errors that might indicate cold starts
        if ((error.code === 'NETWORK_ERROR' || error.code === 'ERR_NETWORK') && !originalRequest._retry) {
          originalRequest._retry = true;
          originalRequest.timeout = 60000;
          
          // Add a delay before retry
          await new Promise(resolve => setTimeout(resolve, 2000));
          return this.client(originalRequest);
        }
        
        if (error.response?.status === 401) {
          // Clear the whole session, not just the token: the auth store keeps
          // `current_user` and `isAuthenticated` in memory, so leaving it behind
          // leaves the UI "logged in" with a dead token.
          localStorage.removeItem('auth_token');
          localStorage.removeItem('current_user');
          // Redirect to login page
          if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Helper methods for role conversion
  private convertRoleToBackend(role: string): string {
    return role.toUpperCase();
  }

  private convertRoleToFrontend(role: string): string {
    return role.toLowerCase();
  }

  private prepareUserDataForBackend(userData: any) {
    if (userData.role) {
      return {
        ...userData,
        role: this.convertRoleToBackend(userData.role)
      };
    }
    return userData;
  }

  // Generic methods
  async get<T>(url: string, config?: any): Promise<ApiResponse<T>> {
    const response = await this.client.get(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: any, config?: any): Promise<ApiResponse<T>> {
    const response = await this.client.post(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: any): Promise<ApiResponse<T>> {
    const response = await this.client.put(url, data, config);
    return response.data;
  }

  async patch<T>(url: string, data?: any, config?: any): Promise<ApiResponse<T>> {
    const response = await this.client.patch(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: any): Promise<ApiResponse<T>> {
    const response = await this.client.delete(url, config);
    return response.data;
  }

  // Auth endpoints
  async login(credentials: { username: string; password: string }) {
    // Special handling for login with additional retry logic
    const maxRetries = 3;
    let retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        return await this.post('/auth/login', credentials);
      } catch (error: any) {
        retryCount++;
        
        if (retryCount >= maxRetries) {
          throw error;
        }
        
        // Check if it's a timeout or network error that might be due to cold start
        const isRetryableError = error.code === 'ECONNABORTED' || 
                                error.code === 'NETWORK_ERROR' || 
                                error.code === 'ERR_NETWORK' ||
                                (error.message && error.message.includes('timeout'));
        
        if (isRetryableError) {
          const delay = retryCount * 3000; // Increasing delay: 3s, 6s
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          // Non-retryable error, throw immediately
          throw error;
        }
      }
    }
  }

  async register(userData: { username: string; email: string; password: string }) {
    return this.post('/auth/register', userData);
  }

  async guestLogin() {
    return this.post('/auth/guest-login');
  }

  async forgotPassword(email: string) {
    return this.post('/auth/forgot-password', { email });
  }

  async resetPassword(token: string, password: string) {
    return this.post('/auth/reset-password', { token, password });
  }

  /** Automatic weekly registration preference for the caller's own player. */
  async getPlayerAutoRegistration(playerId: string) {
    return this.get<{ enabled: boolean; field5: boolean; field7: boolean }>(`/players/${playerId}/auto-registration`);
  }

  /** Every player who opted into automatic weekly registration (admin/mod). */
  async getAutoRegistrationPlayers(params?: { page?: number; limit?: number }) {
    return this.get<{ players: any[]; pagination: any }>('/players/auto-registration', { params });
  }

  async updatePlayerAutoRegistration(
    playerId: string,
    payload: { enabled: boolean; field5: boolean; field7: boolean },
  ) {
    return this.put<{ enabled: boolean; field5: boolean; field7: boolean }>(
      `/players/${playerId}/auto-registration`,
      payload,
    );
  }

  /** Register every opted-in player for a tournament (idempotent). */
  async runAutoRegistration(tournamentId: string) {
    return this.post<{
      registered: string[];
      skippedNegativeBalance: string[];
      skippedOther: string[];
      withdrawnNegativeBalance: string[];
    }>(`/tournaments/${tournamentId}/auto-register`);
  }

  async getPasswordResetRequests() {
    return this.get<Array<{ id: string; username: string; email: string; passwordResetLinkCreatedAt: string | Date | null; player?: { name: string } | null }>>('/auth/password-reset-requests');
  }

  async getPasswordResetLink(userId: string) {
    return this.post<{ link: string; passwordResetLinkCreatedAt: string | Date }>(`/auth/password-reset-requests/${userId}/link`);
  }

  async getCurrentUser() {
    return this.get('/auth/me');
  }

  async logout() {
    return this.post('/auth/logout');
  }

  // Version endpoint
  async getVersion() {
    return this.get('/version');
  }

  // Users endpoints
  async getUsers(params?: any) {
    return this.get('/users', { params });
  }

  async getUser(id: string) {
    return this.get(`/users/${id}`);
  }

  async updateUser(id: string, data: any) {
    return this.put(`/users/${id}`, this.prepareUserDataForBackend(data));
  }

  async deleteUser(id: string) {
    return this.delete(`/users/${id}`);
  }

  async updateUserStatus(id: string, isActive: boolean) {
    return this.patch(`/users/${id}/status`, { isActive });
  }

  async createBulkUserPlayer() {
    return this.post('/users/bulk-user-player');
  }

  // Players endpoints
  async getPlayers(params?: any) {
    return this.get('/players', { params });
  }

  async getPlayer(id: string) {
    return this.get(`/players/${id}`);
  }

  async getPlayerMoneyHistory(id: string, params?: { page?: number; limit?: number }) {
    return this.get(`/players/${id}/money-history`, { params });
  }

  async deductPlayerMoney(id: string, amount: number, reason: string) {
    return this.post(`/players/${id}/deduct-money`, { amount, reason });
  }

  async getPlayerTournamentHistory(id: string) {
    return this.get(`/players/${id}/tournament-history`);
  }

  async createMoneyTopUp(amount: number) {
    return this.post('/money-top-ups', { amount });
  }

  async getMyPendingMoneyTopUps() {
    return this.get('/money-top-ups/mine');
  }

  async getMyApprovedMoneyTopUpNotifications(since: string) {
    return this.get(`/money-top-ups/mine/approved-notifications?since=${encodeURIComponent(since)}`);
  }

  async createAdminMoneyTopUp(playerId: string, amount: number, reason: string) {
    return this.post('/money-top-ups/admin', { playerId, amount, reason });
  }

  async getPendingMoneyTopUps() {
    return this.get('/money-top-ups/pending');
  }

  async cancelMyMoneyTopUp(id: string) {
    return this.delete(`/money-top-ups/mine/${id}`);
  }

  async approveMoneyTopUp(id: string) {
    return this.put(`/money-top-ups/${id}/approve`);
  }

  async deleteMoneyTopUp(id: string) {
    return this.delete(`/money-top-ups/${id}`);
  }

  async createPlayer(data: any) {
    return this.post('/players', data);
  }

  async getMyFriends() {
    return this.get('/players/friends/mine');
  }

  async getFriends() {
    return this.get('/players/friends');
  }

  async createFriend(data: any) {
    return this.post('/players/friends', data);
  }

  async getInactivePlayers(page = 1, limit = 10) {
    return this.get<{ players: any[]; pagination: { page: number; limit: number; total: number; pages: number } }>('/players/inactive', { params: { page, limit } });
  }

  async activatePlayer(id: string) {
    return this.put(`/players/inactive/${id}/activate`);
  }

  async updateFriend(id: string, data: any) {
    return this.put(`/players/friends/${id}`, data);
  }

  async updatePlayer(id: string, data: any) {
    return this.put(`/players/${id}`, data);
  }

  async updateMyPlayerAvatar(id: string, avatar: string) {
    return this.put(`/players/${id}/avatar`, { avatar });
  }

  async uploadMyPlayerAvatar(id: string, image: string) {
    return this.post(`/players/${id}/avatar/upload`, { image });
  }

  async updateMyPlayerYearOfBirth(id: string, yearOfBirth: number) {
    return this.put(`/players/${id}/year-of-birth`, { yearOfBirth });
  }

  async deletePlayer(id: string) {
    return this.delete(`/players/${id}`);
  }

  async updatePlayerStats(id: string, stats: any) {
    return this.put(`/players/${id}/stats`, stats);
  }

  // Teams endpoints
  async getTeams(params?: any) {
    return this.get('/teams', { params });
  }

  async getTeam(id: string) {
    return this.get(`/teams/${id}`);
  }

  async createTeam(data: any) {
    return this.post('/teams', data);
  }

  async updateTeam(id: string, data: any) {
    return this.put(`/teams/${id}`, data);
  }

  async deleteTeam(id: string) {
    return this.delete(`/teams/${id}`);
  }

  async addPlayerToTeam(teamId: string, playerId: string) {
    return this.post(`/teams/${teamId}/players/${playerId}`);
  }

  async removePlayerFromTeam(teamId: string, playerId: string) {
    return this.delete(`/teams/${teamId}/players/${playerId}`);
  }

  // Tournaments endpoints
  async getTournaments(params?: any) {
    return this.get('/tournaments', { params });
  }

  async getTournament(id: string) {
    return this.get(`/tournaments/${id}`);
  }

  async registerFriendsForTournament(tournamentId: string, playerIds: string[], field5: boolean, field7: boolean) {
    return this.put(`/tournaments/${tournamentId}/friend-attendance`, { playerIds, field5, field7 });
  }

  async cancelFriendTournamentAttendance(tournamentId: string, playerId: string) {
    return this.put(`/tournaments/${tournamentId}/friend-attendance/${playerId}/cancel`, {});
  }

  async getTournamentMoneyHistory(id: string) {
    return this.get(`/tournaments/${id}/money-history`);
  }

  async getSwapCandidates(tournamentId: string) {
    return this.get(`/tournaments/${tournamentId}/swap-candidates`);
  }

  async createSwapRequest(tournamentId: string, playerId?: string) {
    return this.post(`/tournaments/${tournamentId}/swap-requests`, playerId ? { playerId } : {});
  }

  async cancelSwapRequest(tournamentId: string) {
    return this.delete(`/tournaments/${tournamentId}/swap-requests`);
  }

  async joinSwapWaitlist(tournamentId: string) {
    return this.post(`/tournaments/${tournamentId}/swap-waitlist`);
  }

  async cancelSwapWaitlist(tournamentId: string) {
    return this.delete(`/tournaments/${tournamentId}/swap-waitlist`);
  }

  async createTournamentChallenge(tournamentId: string, targetPlayerId: string) {
    return this.post(`/tournaments/${tournamentId}/challenges`, { targetPlayerId });
  }

  /**
   * One-sided "Ne cau thu" challenge: no consent from the target, the requester
   * pays a fixed 10.000 fee at settlement and the target is unaffected.
   */
  async createUnilateralTournamentChallenge(tournamentId: string, targetPlayerId: string) {
    return this.post(`/tournaments/${tournamentId}/challenges/unilateral`, { targetPlayerId });
  }

  async cancelTournamentChallenge(tournamentId: string) {
    return this.delete(`/tournaments/${tournamentId}/challenges`);
  }

  async acceptTournamentChallenge(tournamentId: string, challengeId: string) {
    return this.put(`/tournaments/${tournamentId}/challenges/${challengeId}/accept`, {});
  }

  async getTournamentDeadmatches(tournamentId: string, opponentTeamId: string) {
    return this.get(`/tournaments/${tournamentId}/deadmatches?opponentTeamId=${encodeURIComponent(opponentTeamId)}`);
  }

  async getTournamentDeadmatchHistory(tournamentId: string) {
    return this.get(`/tournaments/${tournamentId}/deadmatches/history`);
  }

  async joinTournamentDeadmatch(tournamentId: string, opponentTeamId: string) {
    return this.post(`/tournaments/${tournamentId}/deadmatches/${opponentTeamId}/join`, {});
  }

  async cancelTournamentDeadmatch(tournamentId: string, opponentTeamId: string) {
    return this.delete(`/tournaments/${tournamentId}/deadmatches/${opponentTeamId}`);
  }

  async getMySwapRequests(tournamentId: string) {
    return this.get(`/tournaments/${tournamentId}/swap-requests/mine`);
  }

  async acceptSwapRequest(tournamentId: string, requestId: string, field5: boolean, field7: boolean, playerId?: string) {
    return this.put(`/tournaments/${tournamentId}/swap-requests/${requestId}/accept`, { field5, field7, ...(playerId ? { playerId } : {}) });
  }

  async createTournament(data: any) {
    return this.post('/tournaments', data);
  }

  async updateTournament(id: string, data: any) {
    return this.put(`/tournaments/${id}`, data);
  }

  async setTournamentProtection(id: string, isProtected: boolean) {
    return this.put(`/tournaments/${id}/protection`, { isProtected });
  }

  async deleteTournament(id: string, reason: string) {
    return this.delete(`/tournaments/${id}`, { data: { reason } });
  }

  async addTeamToTournament(tournamentId: string, teamId: string) {
    return this.post(`/tournaments/${tournamentId}/teams/${teamId}`);
  }

  async removeTeamFromTournament(tournamentId: string, teamId: string) {
    return this.delete(`/tournaments/${tournamentId}/teams/${teamId}`);
  }

  // Tournament scores endpoints
  async updateTournamentScores(tournamentId: string, scores: Record<string, number>) {
    return this.put(`/tournaments/${tournamentId}/scores`, { scores });
  }

  async getFundHistory() {
    return this.get('/system-settings/fund-history');
  }

  async getAllPlayerMoneyHistory() {
    return this.get('/system-settings/fund-history/player-money-history');
  }

  async createFundContribution(amount: number, reason: string) {
    return this.post('/fund-contributions', { amount, reason });
  }

  async createFundExpense(amount: number, reason: string) {
    return this.post('/fund-contributions/expense', { amount, reason });
  }

  async getPendingFundContributions() {
    return this.get('/fund-contributions/pending');
  }

  async approveFundContribution(id: string) {
    return this.put(`/fund-contributions/${id}/approve`);
  }

  /** Cancel a pending fund contribution; the row is kept as a rejected audit entry. */
  async cancelFundContribution(id: string) {
    return this.delete(`/fund-contributions/${id}`);
  }

  // Matches endpoints
  async getMatches(params?: any) {
    return this.get('/matches', { params });
  }

  async getMatch(id: string) {
    return this.get(`/matches/${id}`);
  }

  async createMatch(data: any) {
    return this.post('/matches', data);
  }

  async updateMatch(id: string, data: any) {
    return this.put(`/matches/${id}`, data);
  }

  async deleteMatch(id: string) {
    return this.delete(`/matches/${id}`);
  }

  async addMatchEvent(matchId: string, event: any) {
    return this.post(`/matches/${matchId}/events`, event);
  }

  async deleteMatchEvent(matchId: string, eventId: string) {
    return this.delete(`/matches/${matchId}/events/${eventId}`);
  }

  // Stats endpoints
  async getDashboardStats() {
    return this.get('/stats/dashboard');
  }

  async getPlayerLeaderboard() {
    return this.get('/stats/leaderboard');
  }

  async getPlayerStats(params?: any) {
    return this.get('/stats/players', { params });
  }

  async getTeamStats() {
    return this.get('/stats/teams');
  }

  async getTournamentStats() {
    return this.get('/stats/tournaments');
  }

  async getMatchStats() {
    return this.get('/stats/matches');
  }

  // System Settings endpoints
  async getSystemSettings() {
    return this.get('/system-settings');
  }

  async updateSystemSettings(data: any) {
    return this.put('/system-settings', data);
  }

  // Additional Costs endpoints
  async getAdditionalCosts(tournamentId: string) {
    return this.get(`/additional-costs/tournament/${tournamentId}`);
  }

  async createAdditionalCost(data: any) {
    return this.post('/additional-costs', data);
  }

  async updateAdditionalCost(id: string, data: any) {
    return this.put(`/additional-costs/${id}`, data);
  }

  async deleteAdditionalCost(id: string) {
    return this.delete(`/additional-costs/${id}`);
  }

  // Method to wake up the backend (for cold start issues)
  async wakeUpBackend(): Promise<void> {
    try {
      // Try a simple request to wake up the backend
      await this.client.get('/auth/me', { timeout: 45000 });
    } catch (error) {
      // Ignore errors, this is just to wake up the backend
    }
  }
}

export const apiClient = new ApiClient();
