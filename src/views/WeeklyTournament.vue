<template>
  <div class="space-y-4 sm:space-y-6">
    <!-- Header -->
    <div
      class="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0"
    >
      <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Đá hằng tuần</h1>
      <button
        v-if="authStore.hasPermission('canEditTournaments')"
        @click="handleCreateNew"
        :disabled="loading"
        class="btn-primary w-full sm:w-auto"
        :class="{ 'opacity-50 cursor-not-allowed': loading }"
      >
        {{ loading ? "Đang tạo..." : "Tạo mới" }}
      </button>
    </div>

    <div
      v-if="showCreateTournamentModal"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
    >
      <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 class="text-lg font-semibold text-gray-900">
          Chọn ngày tạo giải đấu
        </h2>
        <p class="mt-2 text-sm text-gray-600">
          Chọn ngày cho giải đấu mới. Mặc định là thứ Hai gần nhất chưa có giải.
        </p>
        <div class="mt-5">
          <label for="new-tournament-date" class="form-label"
            >Ngày thi đấu</label
          >
          <input
            id="new-tournament-date"
            v-model="newTournamentDate"
            type="date"
            class="form-input"
            :min="minimumSelectableDate"
          />
        </div>
        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            class="btn-secondary"
            @click="closeCreateTournamentModal"
          >
            Hủy
          </button>
          <button
            type="button"
            class="btn-primary"
            :disabled="loading || !newTournamentDate"
            @click="createWeeklyTournamentFromSelectedDate"
          >
            {{ loading ? "Đang tạo..." : "Tạo giải đấu" }}
          </button>
        </div>
      </div>
    </div>

    <!-- Filter Tabs -->
    <div class="border-b border-gray-200">
      <nav class="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto">
        <button
          v-for="filter in filters"
          :key="filter"
          @click="handleFilterChange(filter)"
          :class="[
            'whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex-shrink-0',
            activeFilter === filter
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
          ]"
        >
          {{ filter }}
        </button>
      </nav>
    </div>

    <!-- Loading State -->
    <div v-if="tournamentsStore.loading" class="text-center py-8">
      <div
        class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"
      ></div>
      <p class="mt-2 text-gray-600">Đang tải giải đấu...</p>
    </div>

    <!-- Tournaments Content -->
    <div v-else>
      <!-- Ongoing Tournament Tab -->
      <div v-if="activeFilter === 'Đang diễn ra'">
        <div v-if="ongoingTournaments.length > 0" class="space-y-4 sm:space-y-6">
          <div
            v-for="ongoingTournament in ongoingTournaments"
            :key="ongoingTournament.id"
            class="card transition-colors duration-200"
            :class="getCardBackgroundClass(ongoingTournament.id)"
          >
          <div class="flex flex-col space-y-4">
            <!-- Tournament Info -->
            <div
              class="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-3 sm:space-y-0"
            >
              <div class="flex-1">
                <div
                  class="flex flex-col sm:flex-row sm:items-center sm:justify-between"
                >
                  <div class="flex items-center gap-2">
                    <h3 class="text-lg font-semibold text-gray-900">
                      {{
                        ongoingTournament.name.replace(
                          /^Giải hằng tuần\s*-\s*/i,
                          "",
                        )
                      }}
                    </h3>
                    <button
                      type="button"
                      class="inline-flex h-6 w-6 items-center justify-center rounded-full text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-800"
                      title="Luật chơi"
                      aria-label="Luật chơi"
                      @click="openTournamentCalculationInfoModal(ongoingTournament)"
                    >
                      <svg
                        class="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" stroke-width="2" />
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M12 10v6m0-9h.01"
                        />
                      </svg>
                    </button>
                    <button
                      v-if="authStore.hasRole('admin')"
                      type="button"
                      class="inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors"
                      :class="
                        ongoingTournament.isProtected
                          ? 'text-amber-700 hover:bg-amber-50'
                          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                      "
                      :disabled="tournamentProtectionSaving"
                      :title="
                        ongoingTournament.isProtected
                          ? 'Bỏ Protect giải đấu'
                          : 'Protect giải đấu'
                      "
                      :aria-label="
                        ongoingTournament.isProtected
                          ? 'Bỏ Protect giải đấu'
                          : 'Protect giải đấu'
                      "
                      @click="toggleTournamentProtection(ongoingTournament)"
                    >
                      <svg
                        class="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <rect
                          x="5"
                          y="10"
                          width="14"
                          height="10"
                          rx="2"
                          stroke-width="2"
                        />
                        <path
                          v-if="ongoingTournament.isProtected"
                          stroke-linecap="round"
                          stroke-width="2"
                          d="M8 10V7a4 4 0 0 1 8 0v3"
                        />
                        <path
                          v-else
                          stroke-linecap="round"
                          stroke-width="2"
                          d="M8 10V7a4 4 0 0 1 7.2-2.4"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
                <!-- Badge and Date/Time moved below title -->
                <div
                  class="flex flex-wrap items-center gap-2 mt-2 text-sm text-gray-600"
                >
                  <button
                    v-if="authStore.hasRole('admin')"
                    @click="openTournamentTimeModal(ongoingTournament)"
                    class="inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-semibold text-primary-800 transition-colors hover:bg-primary-200 sm:py-1 sm:text-xs"
                    title="Chỉnh sửa giờ thi đấu"
                  >
                    {{ formatTournamentTimeRange(ongoingTournament) }}
                  </button>
                  <span
                    v-else
                    class="inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-semibold text-primary-800 sm:py-1 sm:text-xs"
                    >{{ formatTournamentTimeRange(ongoingTournament) }}</span
                  >
                  <span
                    v-if="ongoingTournament.pitchType"
                    class="inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary-800 sm:py-1 sm:text-xs"
                    >{{
                      ongoingTournament.pitchType === "FIELD_5"
                        ? "Sân 5"
                        : "Sân 7"
                    }}</span
                  >
                  <button
                    v-if="
                      ongoingTournament.status !== 'ONGOING' &&
                      authStore.hasAnyRole(['admin', 'mod'])
                    "
                    type="button"
                    class="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-800 transition-colors hover:bg-rose-200 sm:py-1 sm:text-xs"
                    title="Chỉnh sửa thời gian chốt hủy"
                    @click="openCancellationDeadlineModal(ongoingTournament)"
                  >
                    {{ getCancellationDeadlineBadgeText(ongoingTournament) }}
                  </button>
                  <span
                    v-else-if="ongoingTournament.status !== 'ONGOING'"
                    class="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-800 sm:py-1 sm:text-xs"
                    >{{
                      getCancellationDeadlineBadgeText(ongoingTournament)
                    }}</span
                  >
                  <span
                    class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium sm:py-1 sm:text-xs"
                    :class="getStatusBadge(ongoingTournament.status)"
                  >
                    {{ ongoingTournament.status }}
                  </span>
                  <button
                    v-if="authStore.hasAnyRole(['admin', 'mod'])"
                    type="button"
                    class="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-orange-800 transition-colors hover:bg-orange-200 sm:py-1 sm:text-xs"
                    title="Chỉnh sửa số lượng cầu thủ tối đa"
                    @click="openMaxAttendanceModal(ongoingTournament)"
                  >
                    Max:
                    {{
                      ongoingTournament.maxAttendance
                        ? `${ongoingTournament.maxAttendance} cháu`
                        : "Không giới hạn"
                    }}
                  </button>
                  <span
                    v-else-if="ongoingTournament.maxAttendance"
                    class="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-orange-800 sm:py-1 sm:text-xs"
                    >Max: {{ ongoingTournament.maxAttendance }} cháu</span
                  >
                  <button
                    v-if="authStore.hasAnyRole(['admin', 'mod']) && !ongoingTournament.isProtected"
                    type="button"
                    :aria-pressed="Boolean(ongoingTournament.selfFunded)"
                    :disabled="selfFundedSaving"
                    @click="toggleSelfFunded(ongoingTournament)"
                    class="inline-flex items-center gap-2 rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:py-1 sm:text-xs"
                    :class="
                      ongoingTournament.selfFunded
                        ? 'bg-violet-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    "
                  >
                    <span
                      class="h-3 w-3 rounded-full"
                      :class="
                        ongoingTournament.selfFunded
                          ? 'bg-white'
                          : 'bg-gray-400'
                      "
                    ></span>
                    {{ ongoingTournament.selfFunded ? "Tự túc" : "Dùng quỹ" }}
                  </button>
                  <button
                    v-if="authStore.hasRole('admin') && !ongoingTournament.isProtected"
                    type="button"
                    :aria-pressed="Boolean(ongoingTournament.isTest)"
                    :disabled="testTournamentSaving"
                    @click="toggleTournamentTest(ongoingTournament)"
                    class="inline-flex items-center gap-2 rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:py-1 sm:text-xs"
                    :class="
                      ongoingTournament.isTest
                        ? 'bg-amber-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    "
                  >
                    <span
                      class="h-3 w-3 rounded-full"
                      :class="
                        ongoingTournament.isTest ? 'bg-white' : 'bg-gray-400'
                      "
                    ></span>
                    Test giải
                  </button>
                  <!-- Read-only self-funded label for staff who cannot toggle it. -->
                  <span
                    v-if="
                      !authStore.hasAnyRole(['admin', 'mod']) &&
                      ongoingTournament.selfFunded
                    "
                    class="inline-flex items-center rounded-full bg-violet-100 px-3 py-0.5 text-[10px] font-semibold uppercase text-violet-700 sm:py-1 sm:text-xs"
                    >🤝 Tự túc</span
                  >
                </div>
                <!-- Financial Information -->
                <div
                  v-if="systemStore.currentSettings"
                  class="flex flex-wrap items-center gap-4 mt-2 text-sm"
                >
                  <button
                    v-if="
                      authStore.hasAnyRole(['admin', 'mod']) &&
                      !ongoingTournament.selfFunded
                    "
                    @click="openSponsorMoneyModal(ongoingTournament)"
                    class="text-green-600 font-medium hover:underline"
                    title="Chỉnh sửa tiền tài trợ"
                  >
                    💰 Sponsor:
                    {{
                      formatMoney(getTournamentSponsorMoney(ongoingTournament))
                    }}
                  </button>
                  <span
                    v-else-if="!ongoingTournament.selfFunded"
                    class="text-green-600 font-medium"
                    >💰 Sponsor:
                    {{
                      formatMoney(getTournamentSponsorMoney(ongoingTournament))
                    }}</span
                  >
                  <button
                    v-if="authStore.hasAnyRole(['admin', 'mod'])"
                    @click="openStadiumCostModal(ongoingTournament)"
                    class="text-red-600 font-medium hover:underline"
                    title="Chỉnh sửa chi phí sân"
                  >
                    🏟️ Sân:
                    {{
                      formatMoney(getTournamentStadiumCost(ongoingTournament))
                    }}
                  </button>
                  <span v-else class="text-red-600 font-medium">
                    🏟️ Sân:
                    {{
                      formatMoney(getTournamentStadiumCost(ongoingTournament))
                    }}
                  </span>
                  <span
                    v-for="cost in getTournamentAdditionalCosts(
                      ongoingTournament.id,
                    )"
                    :key="cost.id"
                    class="text-orange-600 font-medium"
                  >
                    💸 {{ cost.description }}: {{ formatMoney(cost.amount) }}
                  </span>
                  <span
                    v-if="getTournamentFundContribution(ongoingTournament) > 0"
                    class="text-indigo-600 font-medium"
                  >
                    🏦 Trích quỹ:
                    {{
                      formatMoney(
                        getTournamentFundContribution(ongoingTournament),
                      )
                    }}
                  </span>
                  <span class="text-blue-600 font-medium">
                    📊 Tổng:
                    {{
                      formatMoney(calculateTournamentNet(ongoingTournament.id))
                    }}
                  </span>
                  <span
                    v-if="
                      getAttendanceStats(ongoingTournament.id)?.attendingCount
                    "
                    class="text-purple-600 font-medium"
                  >
                    👥 Est:
                    <template v-if="shouldShowMaxCostRange(ongoingTournament)">
                      {{ getCostEstimateInfo(ongoingTournament.id).divisor }}
                      cháu:
                      {{
                        formatMoney(
                          calculateDisplayEstimateCost(ongoingTournament.id),
                        )
                      }}
                      · {{ ongoingTournament.maxAttendance }} cháu:
                      {{
                        formatMoney(
                          calculateDisplayEstimateCostForCount(
                            ongoingTournament.id,
                            ongoingTournament.maxAttendance || 0,
                          ),
                        )
                      }}
                    </template>
                    <template v-else>{{
                      formatMoney(
                        calculateDisplayEstimateCost(ongoingTournament.id),
                      )
                    }}</template>
                  </span>
                  <span
                    v-if="getEstimateAdditionalCost(ongoingTournament.id) > 0"
                    class="text-xs text-purple-500"
                    >(đã tạm cộng
                    {{
                      formatMoney(
                        getEstimateAdditionalCost(ongoingTournament.id),
                      )
                    }}
                    chi phí phát sinh)</span
                  >
                </div>
              </div>
            </div>

            <!-- Attendance Progress Bar -->
            <div
              v-if="
                attendanceStats.has(ongoingTournament.id) &&
                !(
                  ongoingTournament.format === 'LEAGUE' &&
                  ongoingTournament.status === 'ONGOING'
                )
              "
              class="mt-4 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-gray-200"
            >
              <div class="flex justify-between items-center mb-3">
                <span class="text-sm font-semibold text-gray-800"
                  >Điểm danh cầu thủ</span
                >
                <span
                  class="text-sm font-medium text-gray-700 bg-white px-2 py-1 rounded-full"
                >
                  {{ getDisplayedAttendanceCount(ongoingTournament) }} /
                  {{
                    ongoingTournament.maxAttendance ||
                    getAttendanceStats(ongoingTournament.id)?.totalPlayers ||
                    0
                  }}
                </span>
              </div>
              <div
                class="w-full bg-gray-200 rounded-full h-4 mb-3 shadow-inner"
              >
                <div
                  class="h-4 rounded-full transition-all duration-700 ease-out shadow-sm relative overflow-hidden"
                  :class="
                    isDisplayedAttendanceFull(ongoingTournament)
                      ? 'bg-gradient-to-r from-red-600 via-orange-500 to-red-600 animate-pulse'
                      : 'bg-gradient-to-r from-green-500 to-green-600'
                  "
                  :style="{
                    width: `${getDisplayedAttendancePercentage(ongoingTournament)}%`,
                  }"
                >
                  <div
                    v-if="isDisplayedAttendanceFull(ongoingTournament)"
                    class="absolute inset-0 flex items-center justify-between px-1 text-[10px] leading-none"
                  >
                    <span
                      v-for="fire in getAttendanceFireCount(ongoingTournament)"
                      :key="fire"
                      >🔥</span
                    >
                  </div>
                  <div
                    v-else
                    class="absolute inset-0 bg-white/20 animate-pulse"
                  ></div>
                </div>
              </div>
              <div
                class="grid gap-2 text-xs"
                :class="
                  ongoingTournament.selfFunded ? 'grid-cols-1' : 'grid-cols-3'
                "
              >
                <button
                  @click="
                    openAttendanceModal(
                      ongoingTournament.id,
                      'attending',
                      ongoingTournament.pitchType || 'FIELD_5',
                    )
                  "
                  class="text-center p-2 bg-green-100 rounded-lg hover:bg-green-200 transition-colors cursor-pointer"
                >
                  <div class="font-semibold text-green-800">
                    <template v-if="ongoingTournament.pitchType"
                      >{{
                        ongoingTournament.pitchType === "FIELD_5"
                          ? "Sân 5"
                          : "Sân 7"
                      }}:
                      {{
                        getDisplayedAttendanceCount(ongoingTournament)
                      }}</template
                    >
                    <template v-else
                      ><span class="block sm:inline"
                        >Sân 5:
                        {{
                          getAttendanceStats(ongoingTournament.id)
                            ?.field5Count || 0
                        }}</span
                      ><span class="block sm:inline">
                        <span class="hidden sm:inline"> | </span>Sân 7:
                        {{
                          getAttendanceStats(ongoingTournament.id)
                            ?.field7Count || 0
                        }}</span
                      ></template
                    >
                  </div>
                  <div class="text-green-600">Tham gia</div>
                </button>
                <button
                  v-if="
                    !ongoingTournament.selfFunded &&
                    supportsWaterAndBet(ongoingTournament)
                  "
                  @click="openAttendanceModal(ongoingTournament.id, 'water')"
                  class="text-center p-2 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors cursor-pointer"
                >
                  <div class="font-semibold text-blue-800">
                    {{ getWaterCount(ongoingTournament.id) }}
                  </div>
                  <div class="text-blue-600">Uống nước</div>
                </button>
                <button
                  v-if="
                    !ongoingTournament.selfFunded &&
                    supportsWaterAndBet(ongoingTournament)
                  "
                  @click="openAttendanceModal(ongoingTournament.id, 'betting')"
                  class="text-center p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200 transition-colors cursor-pointer"
                >
                  <div class="font-semibold text-yellow-800">
                    {{ getBettingCount(ongoingTournament.id) }}
                  </div>
                  <div class="text-yellow-600">Ngôi sao hy vọng</div>
                </button>
              </div>
            </div>

            <!-- Tournament Teams Display -->
            <div
              v-if="getTournamentTeams(ongoingTournament).length > 0"
              class="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
            >
              <h4
                class="text-lg font-semibold text-gray-800 mb-3 flex items-center"
              >
                <svg
                  class="w-5 h-5 mr-2 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17 20h5v-2a3 3 0 00-5.196-2.196M5 20h5v-2a3 3 0 015.196-2.196M12 4v.01M12 4a7 7 0 018 7c0 2-1 3-1 3s-1 1-1 3v2H8v-2s-1-1-1-3c0-2 1-3 1-3a7 7 0 018-7z"
                  />
                </svg>
                Đội thi đấu ({{ getTournamentTeams(ongoingTournament).length }})
              </h4>

              <div
                class="grid gap-4"
                :class="
                  teamGridClass(getTournamentTeams(ongoingTournament).length)
                "
              >
                <div
                  v-for="team in getTournamentTeams(ongoingTournament)"
                  :key="team.id"
                  class="bg-white/80 backdrop-blur-sm rounded-lg p-4 border hover:shadow-md transition-shadow flex flex-col"
                  :class="getTeamCardClass(team.name)"
                >
                  <!-- Team Header -->
                  <div class="flex items-center mb-3">
                    <div
                      class="w-10 h-10 rounded-full flex items-center justify-center mr-3"
                      :class="getTeamNumberClass(team.name)"
                    >
                      <span class="text-white font-bold text-lg">{{
                        getTeamNumber(team.name)
                      }}</span>
                    </div>
                    <div class="flex-1">
                      <div class="flex items-center justify-between">
                        <h5 class="font-semibold text-gray-900">
                          {{ displayTeamName(team.name) }}
                          <span
                            class="text-sm font-medium"
                            :class="getTeamTextClass(team.name)"
                            >- {{ getTeamJerseyLabel(team.name) }}</span
                          >
                        </h5>
                        <button
                          v-if="canOpenDeadmatch(ongoingTournament, team)"
                          type="button"
                          class="ml-2 rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                          @click="openDeadmatchModal(ongoingTournament, team)"
                        >
                          ⚔️ Battle
                        </button>
                      </div>
                      <p class="text-sm text-gray-600">
                        {{ team.players?.length || 0 }} cầu thủ
                      </p>
                    </div>
                  </div>

                  <!-- Team Players -->
                  <div
                    v-if="team.players && team.players.length > 0"
                    class="space-y-2"
                  >
                    <div
                      v-for="player in team.players"
                      :key="player.id"
                      class="flex items-center justify-between p-2 bg-gray-50 rounded text-sm"
                      :class="{
                        'bg-green-100 ring-1 ring-green-300': isTeamGoalkeeper(
                          team.players,
                          player,
                        ),
                        'border-2 border-red-500': isCurrentUserPlayer(
                          player.id,
                        ),
                      }"
                    >
                      <div class="flex min-w-0 items-center">
                        <div
                          class="w-6 h-6 shrink-0 overflow-hidden bg-gray-300 rounded-full flex items-center justify-center mr-2 text-xs font-medium"
                        >
                          <img
                            v-if="player.avatar"
                            :src="player.avatar"
                            :alt="player.name"
                            class="h-full w-full object-cover"
                          />
                          <span v-else>{{
                            player.name.charAt(0).toUpperCase()
                          }}</span>
                        </div>
                        <div class="min-w-0">
                          <span class="truncate font-normal text-gray-900">{{
                            player.name
                          }}</span>
                          <span
                            v-if="
                              isPlayerBetting(ongoingTournament.id, player.id)
                            "
                            class="ml-1"
                            title="Ngôi sao hy vọng"
                            >⭐</span
                          >
                          <div
                            v-if="player.addedByUsername"
                            class="truncate text-[10px] leading-4 text-gray-500"
                          >
                            Được thêm bởi {{ player.addedByUsername }}
                          </div>
                          <div
                            v-if="player.friendOwnerName"
                            class="truncate text-[10px] leading-4 text-blue-600"
                          >
                            Bạn của {{ player.friendOwnerName }}
                          </div>
                        </div>
                          <span
                            v-if="
                              getAcceptedBattleOpponentName(
                                ongoingTournament.id,
                                player.id,
                              )
                            "
                            class="ml-1 inline-flex animate-pulse align-middle text-sm"
                            :title="
                              isUnilateralChallengePair(
                                ongoingTournament.id,
                                player.id,
                              )
                                ? `Bạn đã né ${getAcceptedBattleOpponentName(ongoingTournament.id, player.id)}`
                                : `Đang Battle với ${getAcceptedBattleOpponentName(ongoingTournament.id, player.id)}`
                            "
                            >{{
                              isUnilateralChallengePair(
                                ongoingTournament.id,
                                player.id,
                              )
                                ? "🏃"
                                : "⚔️"
                            }}
                            {{
                              getAcceptedBattlePairNumber(
                                ongoingTournament.id,
                                player.id,
                              )
                            }}</span
                          >
                        <span
                          v-if="
                            isPlayerWithWater(ongoingTournament.id, player.id)
                          "
                          class="ml-1"
                          title="Đã đăng ký uống nước"
                          >💧</span
                        >
                      </div>
                      <div class="flex items-center text-gray-600">
                        <span
                          class="text-xs mr-1 px-1.5 py-0.5 rounded"
                          :class="
                            isTeamGoalkeeper(team.players, player)
                              ? 'bg-green-100 text-green-700 font-semibold'
                              : ''
                          "
                          >{{ getPositionLabel(player.position)
                          }}<template v-if="player.positionSecond"
                            >-{{
                              getPositionLabel(player.positionSecond)
                            }}</template
                          ></span
                        >
                        <span
                          class="text-xs"
                          :class="isLowTier(player.tier) ? 'font-bold' : ''"
                          >T{{ player.tier }}</span
                        >
                      </div>
                    </div>
                  </div>

                  <div class="mt-auto">
                    <!-- Team Stats -->
                    <div
                      v-if="team.players && team.players.length > 0"
                      class="pt-3 border-t border-gray-200"
                    >
                      <div class="flex justify-between text-xs text-gray-600">
                        <span
                          class="rounded-md border-2 border-primary-400 bg-primary-50 px-2 py-1 font-bold text-primary-700"
                          >Tổng tier:
                          {{
                            team.players.reduce(
                              (sum: number, p: any) => sum + p.tier,
                              0,
                            )
                          }}</span
                        >
                        <span
                          class="rounded-md border-2 border-red-400 bg-red-50 px-2 py-1 font-bold text-red-700"
                          >Trung bình:
                          {{
                            (
                              team.players.reduce(
                                (sum: number, p: any) => sum + p.tier,
                                0,
                              ) / team.players.length
                            ).toFixed(2)
                          }}</span
                        >
                      </div>
                    </div>
                    <div
                      v-if="ongoingTournament.status === 'ONGOING' && ongoingTournament.format !== 'LEAGUE'"
                      class="mt-3 pt-3 border-t border-gray-200 text-right"
                    >
                      <span class="text-lg font-bold text-blue-600"
                        >⚽: {{ team.score || 0 }}</span
                      >
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <section
              v-if="
                ongoingTournament.format === 'LEAGUE' &&
                ongoingTournament.status === 'ONGOING'
              "
              class="mt-4 rounded-lg border border-primary-200 bg-primary-50/40 p-4"
            >
              <h4 class="mb-3 text-lg font-semibold text-primary-800">
                📅 Lịch thi đấu
              </h4>
              <p
                v-if="!ongoingTournament.matches?.length"
                class="text-sm text-gray-500"
              >
                Chưa có trận đấu nào.
              </p>
              <div v-else class="space-y-2">
                <article
                  v-for="match in ongoingTournament.matches"
                  :key="match.id"
                  :id="`league-match-${match.id}`"
                  class="overflow-hidden rounded-xl border border-primary-200 bg-white"
                >
                  <div
                    role="button"
                    tabindex="0"
                    class="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left"
                    @click="toggleLeagueMatch(match.id)"
                    @keydown.enter="toggleLeagueMatch(match.id)"
                    @keydown.space.prevent="toggleLeagueMatch(match.id)"
                  >
                    <span class="min-w-0 flex-1 truncate text-sm font-semibold"
                      >{{ displayTeamName(match.homeTeam.name) }}
                      <span class="mx-1 text-gray-400">-</span
                      ><span
                        class="inline-flex rounded-md border border-primary-400 bg-primary-100 px-2 py-0.5 font-bold text-primary-800"
                        >{{ leagueMatchTeamGoalCount(match.id, "HOME") }}
                        <span class="mx-1 text-primary-400">vs</span>
                        {{ leagueMatchTeamGoalCount(match.id, "AWAY") }}</span
                      ><span class="mx-1 text-gray-400">-</span>
                      {{ displayTeamName(match.awayTeam.name) }}</span
                    >
                    <button
                      v-if="authStore.hasRole('admin')"
                      type="button"
                      class="shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold"
                      :class="getLeagueMatchStatusBadge(match.status)"
                      @click.stop="openLeagueMatchStatusModal(match)"
                    >
                      {{ match.status }}
                    </button>
                    <span
                      v-else
                      class="shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold"
                      :class="getLeagueMatchStatusBadge(match.status)"
                      >{{ match.status }}</span
                    >
                    <span
                      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-primary-400 text-primary-700"
                      ><svg
                        class="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          v-if="expandedLeagueMatchIds.has(match.id)"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2.5"
                          d="m18 15-6-6-6 6"
                        />
                        <path
                          v-else
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2.5"
                          d="m6 9 6 6 6-6"
                        /></svg
                    ></span>
                  </div>
                  <div
                    v-if="expandedLeagueMatchIds.has(match.id)"
                    class="border-t border-primary-100 p-3 text-sm text-gray-600"
                  >
                    <div
                      v-if="leagueMatchLoadingIds.has(match.id)"
                      class="py-3 text-center text-xs text-gray-500"
                    >
                      Đang tải chi tiết trận đấu...
                    </div>
                    <template v-else>
                      <div>
                        Thời gian:
                        <button
                          v-if="authStore.hasRole('admin')"
                          type="button"
                          class="rounded-full bg-primary-100 px-2 py-1 text-xs font-semibold text-primary-800 hover:bg-primary-200"
                          @click="openLeagueMatchTimeModal(match)"
                        >
                          🕒 {{ formatLeagueMatchTime(match) }}</button
                        ><span
                          v-else
                          class="rounded-full bg-primary-100 px-2 py-1 text-xs font-semibold text-primary-800"
                          >🕒 {{ formatLeagueMatchTime(match) }}</span
                        >
                      </div>
                      <div
                        v-if="leagueMatchForms[match.id]"
                        class="mt-4 rounded-lg bg-gray-50 p-3"
                      >
                        <div class="league-match-team-grid grid grid-cols-2 gap-3">
                          <div
                            v-for="side in ['HOME', 'AWAY']"
                            :key="side"
                            class="relative rounded-lg border bg-white p-3 pb-10"
                          >
                            <div class="flex items-center justify-between">
                              <span
                                v-if="side === 'HOME'"
                                class="flex items-center gap-1 font-semibold text-gray-800"
                                >{{ displayTeamName(match.homeTeam.name) }}</span
                              ><span
                                v-else
                                class="text-xl font-bold text-green-700"
                                >{{
                                  leagueMatchTeamGoalCount(match.id, "AWAY")
                                }}</span
                              ><span
                                v-if="side === 'HOME'"
                                class="text-xl font-bold text-green-700"
                                >{{
                                  leagueMatchTeamGoalCount(match.id, "HOME")
                                }}</span
                              ><span
                                v-else
                                class="flex items-center gap-1 text-right font-semibold text-gray-800"
                                >{{
                                  displayTeamName(match.awayTeam.name)
                                }}</span
                              >
                            </div>
                            <div
                              v-if="
                                leagueMatchEventsByTeam(match.id, side, [
                                  'GOAL',
                                  'OWN_GOAL',
                                ]).length
                              "
                              class="mt-3"
                              :class="side === 'HOME' ? 'md:text-right' : ''"
                            >
                              <p
                                class="mb-1 text-xs font-semibold text-green-700"
                              >
                                ⚽
                              </p>
                              <div
                                v-for="event in leagueMatchEventsByTeam(
                                  match.id,
                                  side,
                                  ['GOAL', 'OWN_GOAL'],
                                )"
                                :key="event.id"
                                class="flex items-center gap-2 border-b py-1 text-xs"
                                :class="side === 'HOME' ? 'md:justify-end' : ''"
                              >
                                <button
                                  v-if="authStore.hasRole('admin')"
                                  class="text-red-600"
                                  title="Xóa"
                                  @click="
                                    deleteLeagueMatchEvent(match.id, event.id)
                                  "
                                >
                                  ×</button
                                ><span v-else class="text-green-600">⚽</span
                                ><span>{{ event.player?.name }}</span>
                              </div>
                            </div>
                            <div
                              v-if="
                                leagueMatchEventsByTeam(match.id, side, [
                                  'YELLOW_CARD',
                                ]).length
                              "
                              class="mt-3"
                              :class="side === 'HOME' ? 'md:text-right' : ''"
                            >
                              <p
                                class="mb-1 text-xs font-semibold text-amber-700"
                              >
                                🟨
                              </p>
                              <div
                                v-for="event in leagueMatchEventsByTeam(
                                  match.id,
                                  side,
                                  ['YELLOW_CARD'],
                                )"
                                :key="event.id"
                                class="flex items-center gap-2 border-b py-1 text-xs"
                                :class="side === 'HOME' ? 'md:justify-end' : ''"
                              >
                                <button
                                  v-if="authStore.hasRole('admin')"
                                  class="text-red-600"
                                  title="Xóa"
                                  @click="
                                    deleteLeagueMatchEvent(match.id, event.id)
                                  "
                                >
                                  ×</button
                                ><span v-else>🟨</span
                                ><span>{{ event.player?.name }}</span>
                              </div>
                            </div>
                            <div
                              v-if="
                                leagueMatchEventsByTeam(match.id, side, [
                                  'RED_CARD',
                                ]).length
                              "
                              class="mt-3"
                              :class="side === 'HOME' ? 'md:text-right' : ''"
                            >
                              <p
                                class="mb-1 text-xs font-semibold text-red-700"
                              >
                                🟥
                              </p>
                              <div
                                v-for="event in leagueMatchEventsByTeam(
                                  match.id,
                                  side,
                                  ['RED_CARD'],
                                )"
                                :key="event.id"
                                class="flex items-center gap-2 border-b py-1 text-xs"
                                :class="side === 'HOME' ? 'md:justify-end' : ''"
                              >
                                <button
                                  v-if="authStore.hasRole('admin')"
                                  class="text-red-600"
                                  title="Xóa"
                                  @click="
                                    deleteLeagueMatchEvent(match.id, event.id)
                                  "
                                >
                                  ×</button
                                ><span v-else>🟥</span
                                ><span>{{ event.player?.name }}</span>
                              </div>
                            </div>
                            <button
                              v-if="authStore.hasRole('admin')"
                              type="button"
                              class="absolute bottom-3 left-1/2 inline-flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-primary-400 text-sm text-primary-700 hover:bg-primary-50"
                              title="Cầu thủ team"
                              @click="openLeagueTeamPlayersModal(match, side)"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <p
                          class="mt-3 flex items-center gap-1 text-xs font-semibold text-gray-500"
                        >
                          <span
                            class="inline-flex h-4 w-4 items-center justify-center rounded-full border border-gray-400 text-[10px]"
                            >!</span
                          >Tỉ số được tính tự động từ bàn thắng cầu thủ
                        </p>
                      </div>
                    </template>
                  </div>
                </article>
              </div>
            </section>

            <section
              v-if="
                ongoingTournament.format === 'LEAGUE' &&
                ongoingTournament.status === 'ONGOING'
              "
              class="mt-4 rounded-lg border border-primary-200 bg-white p-4"
            >
              <h4 class="mb-3 text-lg font-semibold text-primary-800">
                🏆 Bảng xếp hạng
              </h4>
              <div class="overflow-x-auto">
                <table class="w-full min-w-[520px] text-sm">
                  <thead class="border-b text-left text-xs text-gray-500">
                    <tr>
                      <th class="px-2 py-2">#</th>
                      <th class="px-2 py-2">Team</th>
                      <th class="px-2 py-2 text-center font-bold">Điểm</th>
                      <th class="px-2 py-2 text-center">W</th>
                      <th class="px-2 py-2 text-center">D</th>
                      <th class="px-2 py-2 text-center">L</th>
                      <th class="px-2 py-2 text-center">M</th>
                      <th class="px-2 py-2 text-center">+/-</th>
                      <th class="px-2 py-2 text-center">Diff</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="(team, index) in leagueStandings(
                        ongoingTournament,
                      )"
                      :key="team.id"
                      class="border-b last:border-0"
                    >
                      <td class="px-2 py-2 font-semibold">{{ index + 1 }}</td>
                      <td class="px-2 py-2 font-medium">
                        {{ displayTeamName(team.name) }}
                      </td>
                      <td
                        class="px-2 py-2 text-center font-bold text-primary-700"
                      >
                        {{ team.stats.points || 0 }}
                      </td>
                      <td class="px-2 py-2 text-center">
                        {{ team.stats.wins || 0 }}
                      </td>
                      <td class="px-2 py-2 text-center">
                        {{ team.stats.draws || 0 }}
                      </td>
                      <td class="px-2 py-2 text-center">
                        {{ team.stats.losses || 0 }}
                      </td>
                      <td class="px-2 py-2 text-center">
                        {{ team.stats.gamesPlayed || 0 }}
                      </td>
                      <td class="px-2 py-2 text-center">
                        {{ team.stats.goalsFor || 0 }}/{{
                          team.stats.goalsAgainst || 0
                        }}
                      </td>
                      <td class="px-2 py-2 text-center">
                        {{
                          (team.stats.goalsFor || 0) -
                          (team.stats.goalsAgainst || 0)
                        }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <!-- Attendance Toggle Button -->
            <div
              v-if="
                (ongoingTournament.status === 'UPCOMING' &&
                  getTournamentTeams(ongoingTournament).length === 0 &&
                  getAttendanceButtonText(ongoingTournament.id) !==
                    'Không có cầu thủ') ||
                canUserToggleBet(ongoingTournament)
              "
              class="flex justify-center pt-2 border-t border-gray-200"
            >
              <div
                class="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-start sm:justify-center [&>button]:w-full sm:[&>button]:w-auto"
              >
                <div
                  v-if="
                    ongoingTournament.status === 'UPCOMING' &&
                    getTournamentTeams(ongoingTournament).length === 0 &&
                    getAttendanceButtonText(ongoingTournament.id) !==
                      'Không có cầu thủ'
                  "
                  class="flex flex-col items-center"
                  :class="
                    getUserAttendanceStatus(ongoingTournament.id) === 'ATTEND'
                      ? 'w-full sm:w-auto'
                      : 'w-auto self-center'
                  "
                >
                  <button
                    @click="toggleAttendance(ongoingTournament.id)"
                    :disabled="
                      attendanceLoading.has(ongoingTournament.id) ||
                      (getAttendanceButtonText(ongoingTournament.id) ===
                        'Đã tham gia' &&
                        isUserCancellationLocked(ongoingTournament) &&
                        !canAddAnotherField(ongoingTournament.id)) ||
                      (getAttendanceButtonText(ongoingTournament.id) ===
                        'Tham gia' &&
                        (isAttendanceLimitReached(ongoingTournament) ||
                          (cannotRegisterDueToDebt &&
                            !ongoingTournament.selfFunded)))
                    "
                    :title="
                      getAttendanceButtonText(ongoingTournament.id) ===
                        'Đã tham gia' &&
                      isUserCancellationLocked(ongoingTournament) &&
                      !canAddAnotherField(ongoingTournament.id)
                        ? 'Đã quá thời gian chốt hủy'
                        : getAttendanceButtonText(ongoingTournament.id) ===
                              'Tham gia' &&
                            isAttendanceLimitReached(ongoingTournament)
                          ? attendanceLimitMessage(ongoingTournament)
                          : cannotRegisterDueToDebt &&
                              !ongoingTournament.selfFunded
                            ? 'Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm'
                            : undefined
                    "
                    class="px-6 py-2 rounded-lg font-medium transition-colors duration-200"
                    :class="[
                      getUserAttendanceStatus(ongoingTournament.id) === 'ATTEND'
                        ? 'w-full sm:w-auto'
                        : 'w-auto',
                      attendanceLoading.has(ongoingTournament.id) ||
                      (getAttendanceButtonText(ongoingTournament.id) ===
                        'Đã tham gia' &&
                        isUserCancellationLocked(ongoingTournament) &&
                        !canAddAnotherField(ongoingTournament.id)) ||
                      (getAttendanceButtonText(ongoingTournament.id) ===
                        'Tham gia' &&
                        (isAttendanceLimitReached(ongoingTournament) ||
                          (cannotRegisterDueToDebt &&
                            !ongoingTournament.selfFunded)))
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:shadow-md',
                      getAttendanceButtonText(ongoingTournament.id) ===
                      'Tham gia'
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : getAttendanceButtonText(ongoingTournament.id) ===
                            'Đã tham gia'
                          ? 'bg-green-600 text-white hover:bg-green-700'
                          : 'bg-red-600 text-white hover:bg-red-700',
                    ]"
                  >
                    <div class="flex items-center justify-center space-x-1">
                      <span>{{
                        attendanceLoading.has(ongoingTournament.id)
                          ? "Đang tải..."
                          : `${getAttendanceButtonText(ongoingTournament.id)}${getAttendanceButtonText(ongoingTournament.id) === "Đã tham gia" ? " ✓" : ""}`
                      }}</span>
                    </div>
                  </button>
                  <div
                    v-if="
                      getAttendanceButtonText(ongoingTournament.id) ===
                        'Tham gia' &&
                      cannotRegisterDueToDebt &&
                      !ongoingTournament.selfFunded
                    "
                    class="mt-2 text-center text-xs font-medium text-red-600"
                  >
                    <p>
                      Bạn không thể tham gia vì số dư khả dụng:
                      <strong
                        >{{
                          effectiveRegistrationBalance.toLocaleString("vi-VN")
                        }}
                        ₫</strong
                      >.
                    </p>
                    <button
                      type="button"
                      class="mt-2 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                      @click="openCurrentUserDebtTopUp"
                    >
                      Thanh toán
                    </button>
                  </div>
                </div>
                <button
                  v-if="
                    canRequestSwap(ongoingTournament) ||
                    hasPendingSwapRequest(ongoingTournament.id)
                  "
                  type="button"
                  class="px-4 py-2 text-center rounded-lg font-medium text-white transition-colors"
                  :class="
                    hasPendingSwapRequest(ongoingTournament.id)
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  "
                  :disabled="swapRequestSavingId === ongoingTournament.id"
                  @click="
                    hasPendingSwapRequest(ongoingTournament.id)
                      ? cancelSwapRequest(ongoingTournament)
                      : requestSwap(ongoingTournament)
                  "
                >
                  {{
                    swapRequestSavingId === ongoingTournament.id
                      ? "Đang xử lý..."
                      : hasPendingSwapRequest(ongoingTournament.id)
                        ? "Hủy đăng ký swap"
                        : "Yêu cầu swap"
                  }}
                </button>
                <button
                  v-if="
                    ongoingTournament.status === 'UPCOMING' &&
                    getTournamentTeams(ongoingTournament).length === 0 &&
                    isCancellationDeadlinePassed(ongoingTournament) &&
                    isAttendanceLimitReached(ongoingTournament) &&
                    authStore.currentUser?.player &&
                    !cannotRegisterDueToDebt
                  "
                  type="button"
                  class="bg-blue-600 px-4 py-2 text-center rounded-lg font-medium text-white hover:bg-blue-700"
                  @click="openFriendSwap(ongoingTournament.id)"
                >
                  Swap dùm bạn
                </button>
                <template
                  v-if="
                    authStore.currentUser?.role !== 'guest' &&
                    !cannotRegisterDueToDebt &&
                    getUserAttendanceStatus(ongoingTournament.id) !== 'ATTEND'
                  "
                >
                   <button
                     v-for="request in getIncomingSwapRequests(
                       ongoingTournament.id,
                     )"
                     :key="request.id"
                     type="button"
                     class="px-4 py-2 text-center rounded-lg font-medium text-white transition-colors"
                     :class="
                       request.canAccept
                         ? 'bg-blue-600 hover:bg-blue-700'
                         : 'cursor-not-allowed bg-gray-400'
                     "
                     :disabled="!request.canAccept"
                     :title="
                       request.canAccept
                         ? `Swap với ${request.requester.name}`
                         : `Đang chờ ${request.requester.name} (người đăng ký trước) được swap`
                     "
                     @click="openSwapAcceptance(request)"
                   >
                     Swap với {{ request.requester.name
                     }}<span v-if="!request.canAccept" class="ml-1 text-xs">
                       (chờ lượt)</span
                     >
                   </button>
                </template>
                <button
                  v-if="getSwapWaitlistPosition(ongoingTournament.id)"
                  type="button"
                  class="bg-red-600 px-4 py-2 text-center rounded-lg font-medium text-white transition-colors hover:bg-red-700"
                  @click="cancelSwapWaitlist(ongoingTournament)"
                >
                  Hủy đăng ký hàng chờ
                </button>
                <button
                  v-else-if="
                    canJoinSwapWaitlist(ongoingTournament) &&
                    isAttendanceLimitReached(ongoingTournament) &&
                    !getIncomingSwapRequests(ongoingTournament.id).length
                  "
                  type="button"
                  class="bg-blue-600 px-4 py-2 text-center rounded-lg font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                  :disabled="isSwapWaitlistCooldownActive(ongoingTournament.id)"
                  @click="joinSwapWaitlist(ongoingTournament)"
                >
                  {{ swapWaitlistCooldownLabel(ongoingTournament.id) }}
                </button>
                <p
                  v-if="
                    isCancellationDeadlinePassed(ongoingTournament) &&
                    cannotRegisterDueToDebt
                  "
                  class="w-full text-center text-xs font-medium text-red-600"
                >
                  Bạn không thể swap hoặc swap dùm bạn vì số dư hiện tại cộng
                  tiền nạp chờ duyệt vẫn âm.
                </p>
                <p
                  v-if="
                    ongoingTournament.status === 'UPCOMING' &&
                    isAttendanceLimitReached(ongoingTournament)
                  "
                  class="w-full text-center text-xs font-medium text-orange-700"
                >
                  {{ attendanceLimitMessage(ongoingTournament) }}. Không thể
                  đăng ký thêm. Chỉ có thể swap.
                </p>

                <!-- Water Button -->
                <button
                  v-if="
                    !ongoingTournament.selfFunded &&
                    supportsWaterAndBet(ongoingTournament) &&
                    authStore.currentUser?.role !== 'guest'
                  "
                  @click="toggleWater(ongoingTournament.id)"
                  :disabled="
                    waterLoading.has(ongoingTournament.id) ||
                    getUserAttendanceStatus(ongoingTournament.id) !== 'ATTEND'
                  "
                  class="px-4 py-2 rounded-lg font-medium transition-colors duration-200"
                  :class="[
                    waterLoading.has(ongoingTournament.id) ||
                    getUserAttendanceStatus(ongoingTournament.id) !== 'ATTEND'
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:shadow-md',
                    getUserWaterStatus(ongoingTournament.id)
                      ? 'bg-primary-600 text-white hover:bg-primary-700'
                      : 'bg-gray-300 text-gray-700 hover:bg-gray-400',
                  ]"
                >
                  <div class="flex items-center justify-center space-x-1">
                    <span>{{
                      waterLoading.has(ongoingTournament.id)
                        ? "Đang tải..."
                        : getUserWaterStatus(ongoingTournament.id)
                          ? "Đăng ký uống nước ✓"
                          : "Đăng ký uống nước"
                    }}</span>
                  </div>
                </button>

                <!-- Bet Button: available before the scheduled start time -->
                <button
                  v-if="
                    !ongoingTournament.selfFunded &&
                    supportsWaterAndBet(ongoingTournament) &&
                    authStore.currentUser?.role !== 'guest' &&
                    canUserToggleBet(ongoingTournament)
                  "
                  @click="toggleBet(ongoingTournament.id)"
                  :disabled="
                    betLoading.has(ongoingTournament.id) ||
                    getUserAttendanceStatus(ongoingTournament.id) !== 'ATTEND'
                  "
                  class="px-4 py-2 text-center rounded-lg font-medium transition-colors duration-200"
                  :class="[
                    betLoading.has(ongoingTournament.id) ||
                    getUserAttendanceStatus(ongoingTournament.id) !== 'ATTEND'
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:shadow-md',
                    getUserBetStatus(ongoingTournament.id)
                      ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                      : 'bg-gray-300 text-gray-700 hover:bg-gray-400',
                  ]"
                >
                  {{
                    betLoading.has(ongoingTournament.id)
                      ? "Đang tải..."
                      : getUserBetStatus(ongoingTournament.id)
                        ? "Ngôi sao hy vọng đội mình thắng ✓"
                        : "Ngôi sao hy vọng đội mình thắng"
                  }}
                </button>
                <button
                  v-if="
                    ongoingTournament.status === 'UPCOMING' &&
                    getTournamentTeams(ongoingTournament).length === 0 &&
                    authStore.currentUser?.player
                  "
                  type="button"
                  :disabled="
                    isAttendanceLimitReached(ongoingTournament) ||
                    cannotRegisterDueToDebt
                  "
                  :title="
                    cannotRegisterDueToDebt
                      ? 'Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm'
                      : undefined
                  "
                  class="rounded-lg bg-blue-600 px-6 py-2 font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  @click="openFriendRegistration(ongoingTournament.id)"
                >
                  Đăng ký dùm bạn
                </button>
              </div>
            </div>

            <!-- Random Team Button (Admin/Mod only) -->
            <div
              class="flex flex-col items-center pt-2 border-t border-gray-200"
            >
              <div
                class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:[&>button]:w-auto [&>button]:w-full"
              >
                <button
                  v-if="
                    authStore.hasPermission('canEditTournaments') &&
                    getTournamentTeams(ongoingTournament).length === 0
                  "
                  @click="openTeamCountModal(ongoingTournament.id)"
                  :disabled="
                    !canGenerateTeams(ongoingTournament.id) ||
                    teamGenerationLoading
                  "
                  class="px-6 py-2 rounded-lg font-medium transition-colors duration-200"
                  :class="[
                    !canGenerateTeams(ongoingTournament.id) ||
                    teamGenerationLoading
                      ? 'opacity-50 cursor-not-allowed bg-gray-400 text-white'
                      : 'bg-purple-600 text-white hover:bg-purple-700 hover:shadow-md',
                  ]"
                >
                  {{
                    teamGenerationLoading
                      ? "Đang chia..."
                      : "Chia đội ngẫu nhiên"
                  }}
                </button>
                <button
                  v-if="
                    authStore.hasAnyRole(['admin', 'mod']) &&
                    ongoingTournament.status === 'UPCOMING' &&
                    getTournamentTeams(ongoingTournament).length === 0
                  "
                  @click="openAttendanceModal(ongoingTournament.id, 'pending')"
                  class="px-6 py-2 rounded-lg font-medium bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md transition-colors duration-200"
                >
                  Admin/Mod đăng ký dùm
                </button>
                <button
                  v-if="
                    authStore.hasPermission('canEditTournaments') &&
                    ongoingTournament.status === 'UPCOMING' &&
                    getTournamentTeams(ongoingTournament).length > 0
                  "
                  @click="openClearTeamsModal(ongoingTournament.id)"
                  class="px-6 py-2 rounded-lg font-medium bg-red-600 text-white hover:bg-red-700 hover:shadow-md transition-colors duration-200"
                >
                  Xóa đội
                </button>
                <button
                  v-if="
                    authStore.hasPermission('canEditTournaments') &&
                    ongoingTournament.status === 'UPCOMING' &&
                    getTournamentTeams(ongoingTournament).length > 0
                  "
                  @click="startTournament(ongoingTournament.id)"
                  class="px-6 py-2 rounded-lg font-medium bg-green-600 text-white hover:bg-green-700 hover:shadow-md transition-colors duration-200"
                >
                  Bắt đầu giải đấu
                </button>
                <button
                  v-if="
                    authStore.hasPermission('canEditTournaments') &&
                    ongoingTournament.status === 'ONGOING' &&
                    getTournamentTeams(ongoingTournament).length > 0 &&
                    ongoingTournament.format !== 'LEAGUE'
                  "
                  @click="openScoresModal(ongoingTournament.id)"
                  class="px-6 py-2 rounded-lg font-medium bg-primary-600 text-white hover:bg-primary-700 hover:shadow-md transition-colors duration-200"
                >
                  Điểm số
                </button>
                <button
                  v-if="
                    authStore.hasRole('admin') &&
                    ongoingTournament.status === 'ONGOING'
                  "
                  @click="endTournament(ongoingTournament.id)"
                  :disabled="
                    !canEndTournament(ongoingTournament.id) ||
                    endTournamentSaving
                  "
                  :class="[
                    'px-6 py-2 rounded-lg font-medium transition-colors duration-200',
                    canEndTournament(ongoingTournament.id) &&
                    !endTournamentSaving
                      ? 'bg-red-600 text-white hover:bg-red-700 hover:shadow-md'
                      : 'bg-gray-400 text-gray-200 cursor-not-allowed',
                  ]"
                >
                  {{
                    endTournamentSaving ? "Đang lưu..." : "Kết thúc giải đấu"
                  }}
                </button>
              </div>
              <div class="text-xs text-gray-500 mt-1 text-center">
                <span v-if="!canGenerateTeams(ongoingTournament.id)">
                  Cần tối thiểu 12 cầu thủ Sân 5 hoặc 16 cầu thủ Sân 7 để chia
                  đội
                </span>
                <span
                  v-if="
                    authStore.hasRole('admin') &&
                    ongoingTournament.status === 'ONGOING' &&
                    !canEndTournament(ongoingTournament.id)
                  "
                  class="text-orange-600"
                >
                  Không thể kết thúc giải đấu vì đang có
                  {{ getTournamentEndStatusMessage(ongoingTournament.id) }}
                </span>
              </div>
            </div>
            <div
              v-if="
                ongoingTournament.status === 'UPCOMING' &&
                getTournamentTeams(ongoingTournament).length === 0
              "
              class="mt-4 hidden rounded-lg border border-gray-200 bg-gray-50 p-4 lg:block"
            >
              <div class="mb-4">
                <div>
                  <div class="flex items-center gap-2">
                    <h4 class="text-lg font-semibold text-gray-800">
                      Cầu thủ tham gia
                    </h4>
                    <button
                      type="button"
                      class="rounded p-1 text-primary-600 hover:bg-primary-100"
                      :title="
                        teamPreviewSortByTier
                          ? 'Sắp xếp theo thời gian đăng ký'
                          : 'Sắp xếp theo Tier'
                      "
                      :aria-label="
                        teamPreviewSortByTier
                          ? 'Sắp xếp theo thời gian đăng ký'
                          : 'Sắp xếp theo Tier'
                      "
                      @click="teamPreviewSortByTier = !teamPreviewSortByTier"
                    >
                      <svg
                        class="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M3 6h18M6 12h12m-9 6h6M7 4l-2 2 2 2m10 8 2 2-2 2"
                        />
                      </svg>
                    </button>
                    <button
                      v-if="!hidesSideGames(ongoingTournament)"
                      type="button"
                      class="inline-flex h-4 w-4 items-center justify-center rounded text-xs leading-none text-red-600 hover:bg-red-100"
                      title="Xem các cặp thách đấu"
                      aria-label="Xem các cặp thách đấu"
                      @click="openChallengePairsModal(ongoingTournament.id)"
                    >
                      ⚔️
                    </button>
                    <button
                      v-if="!hidesFriendInvites(ongoingTournament)"
                      type="button"
                      class="inline-flex h-4 w-4 items-center justify-center rounded text-xs leading-none text-primary-600 hover:bg-primary-100"
                      title="Xem các cặp rủ bạn"
                      aria-label="Xem các cặp rủ bạn"
                      @click="openFriendInvitePairsModal(ongoingTournament.id)"
                    >
                      🤝
                    </button>
                    <button
                      v-if="authStore.hasAnyRole(['admin', 'mod'])"
                      type="button"
                      class="rounded p-1 text-primary-600 hover:bg-primary-100 disabled:opacity-50"
                      title="Làm mới danh sách cầu thủ"
                      :disabled="
                        refreshingAttendanceLists.has(ongoingTournament.id)
                      "
                      @click="refreshAttendanceList(ongoingTournament.id)"
                    >
                      <svg
                        class="h-4 w-4"
                        :class="{
                          'animate-spin': refreshingAttendanceLists.has(
                            ongoingTournament.id,
                          ),
                        }"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0A8.003 8.003 0 014.582 15m15.356 0H15"
                        />
                      </svg>
                    </button>
                  </div>
                  <span class="-mt-1 block text-xs font-medium text-orange-600"
                    >Chưa chia đội</span
                  >
                </div>
                <div
                  class="grid gap-4 mt-2"
                  :class="
                    ongoingTournament.pitchType ? 'grid-cols-1' : 'grid-cols-2'
                  "
                >
                  <div
                    v-for="field in [
                      { value: 'FIELD_5', label: 'Sân 5' },
                      { value: 'FIELD_7', label: 'Sân 7' },
                    ]"
                    v-show="
                      !ongoingTournament.pitchType ||
                      ongoingTournament.pitchType === field.value
                    "
                    :key="field.value"
                    class="rounded-lg border border-primary-200 bg-white/80 p-3"
                  >
                    <h5
                      class="mb-3 flex items-center justify-between border-b pb-2 font-semibold text-gray-900"
                    >
                      <span
                        >{{ field.label }} ({{
                          getFieldAttendanceCount(
                            ongoingTournament.id,
                            field.value as "FIELD_5" | "FIELD_7",
                          )
                        }})</span
                      ><button
                        type="button"
                        class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary-100 text-xs text-primary-700 hover:bg-primary-200"
                        :title="`Xem cầu thủ chỉ đăng ký ${field.label}`"
                        @click="
                          openAttendanceModal(
                            ongoingTournament.id,
                            'attending',
                            field.value as 'FIELD_5' | 'FIELD_7',
                            true,
                          )
                        "
                      >
                        !
                      </button>
                    </h5>
                    <div
                      v-if="
                        getTeamPreviewPlayers(
                          ongoingTournament.id,
                          field.value as 'FIELD_5' | 'FIELD_7',
                        ).length
                      "
                      class="gap-2"
                      :class="
                        ongoingTournament.pitchType
                          ? 'grid grid-cols-2'
                          : 'space-y-2'
                      "
                    >
                      <div
                        v-for="player in getTeamPreviewPlayers(
                          ongoingTournament.id,
                          field.value as 'FIELD_5' | 'FIELD_7',
                        )"
                        :key="player.id"
                        class="flex items-center justify-between rounded bg-gray-50 p-2 text-sm"
                        :class="{
                          'bg-yellow-100': isPlayerBetting(
                            ongoingTournament.id,
                            player.id,
                          ),
                          'border-2 border-red-500': isCurrentUserPlayer(
                            player.id,
                          ),
                        }"
                      >
                        <div class="flex min-w-0 items-center">
                          <button
                            v-if="
                              canShowChallengeIcon(
                                ongoingTournament.id,
                                field.value as 'FIELD_5' | 'FIELD_7',
                                player,
                              )
                            "
                            type="button"
                            class="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center text-sm leading-none"
                            :class="
                              isPendingOutgoingChallengeTarget(
                                ongoingTournament.id,
                                player,
                              )
                                ? 'inline-flex h-5 w-5 shrink-0 animate-pulse items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white'
                                : player.challenge?.status === 'PENDING'
                                  ? 'animate-pulse'
                                  : ''
                            "
                            :title="
                              isPendingOutgoingChallengeTarget(
                                ongoingTournament.id,
                                player,
                              )
                                ? 'Lời mời thách đấu đang chờ'
                                : 'Thách đấu'
                            "
                            @click="
                              openChallengeModal(ongoingTournament.id, player)
                            "
                          >
                            {{
                              isPendingOutgoingChallengeTarget(
                                ongoingTournament.id,
                                player,
                              )
                                ? "!"
                                : "⚔️"
                            }}
                          </button>
                          <button
                            v-if="isCurrentUsersFriend(player)"
                            type="button"
                            class="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-sm font-bold text-red-700 hover:bg-red-100"
                            title="Hủy tham gia cho bạn"
                            @click="
                              cancelFriendAttendanceByPlayer(
                                ongoingTournament.id,
                                player,
                              )
                            "
                          >
                            ✕
                          </button>
                          <button
                            v-if="
                              isCurrentUserPlayer(player.id) &&
                              !canShowChallengeIcon(
                                ongoingTournament.id,
                                field.value as 'FIELD_5' | 'FIELD_7',
                                player,
                              ) &&
                              canCancelOwnField(
                                ongoingTournament,
                                field.value as 'FIELD_5' | 'FIELD_7',
                              )
                            "
                            type="button"
                            class="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-sm font-bold text-red-700 hover:bg-red-100"
                            :disabled="
                              attendanceLoading.has(ongoingTournament.id)
                            "
                            :title="`Hủy ${field.label}`"
                            @click="
                              cancelOwnField(
                                ongoingTournament,
                                field.value as 'FIELD_5' | 'FIELD_7',
                              )
                            "
                          >
                            ✕
                          </button>
                          <div
                            class="mr-2 flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 text-xs font-medium"
                          >
                            <img
                              v-if="player.avatar"
                              :src="player.avatar"
                              :alt="player.name"
                              class="h-full w-full object-cover"
                            /><span v-else>{{
                              player.name.charAt(0).toUpperCase()
                            }}</span>
                          </div>
                          <div class="min-w-0">
                            <div
                              class="flex min-w-0 items-center whitespace-nowrap font-normal text-gray-900"
                            >
                              <span class="truncate">{{ player.name }}</span>
                              <button
                                v-if="
                                  canShowFriendInviteIcon(
                                    ongoingTournament.id,
                                    field.value as 'FIELD_5' | 'FIELD_7',
                                    player,
                                  )
                                "
                                type="button"
                                class="ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center text-sm leading-none"
                                :class="
                                  getFriendInvitePinMeta(
                                    ongoingTournament.id,
                                    player,
                                  ).className
                                "
                                :title="
                                  getFriendInvitePinMeta(
                                    ongoingTournament.id,
                                    player,
                                  ).title
                                "
                                @click="
                                  openFriendInviteModal(
                                    ongoingTournament.id,
                                    player,
                                  )
                                "
                              >
                                {{
                                  getFriendInvitePinMeta(
                                    ongoingTournament.id,
                                    player,
                                  ).glyph
                                }}
                              </button>
                              <button
                                v-if="
                                  !hidesSideGames(ongoingTournament) &&
                                  player.challenge?.status === 'ACCEPTED'
                                "
                                type="button"
                                class="ml-1 inline-flex animate-pulse align-middle text-sm"
                                :class="
                                  isCurrentUsersAcceptedChallenge(
                                    ongoingTournament.id,
                                    player,
                                  )
                                    ? 'cursor-pointer'
                                    : 'cursor-default'
                                "
                                :title="
                                  isUnilateralChallengePair(
                                    ongoingTournament.id,
                                    player.id,
                                  )
                                    ? `Bạn đã né ${getAcceptedBattleOpponentName(ongoingTournament.id, player.id) ?? 'cầu thủ này'}`
                                    : 'Đang thách đấu'
                                "
                                @click="
                                  isCurrentUsersAcceptedChallenge(
                                    ongoingTournament.id,
                                    player,
                                  ) &&
                                  openChallengeModal(
                                    ongoingTournament.id,
                                    player,
                                  )
                                "
                              >
                                {{
                                  isUnilateralChallengePair(
                                    ongoingTournament.id,
                                    player.id,
                                  )
                                    ? "🏃"
                                    : "⚔️"
                                }}
                              </button>
                            </div>
                            <div
                              v-if="player.swapPending"
                              class="truncate text-[10px] font-medium leading-4 text-amber-700"
                            >
                              Đang chờ swap
                            </div>
                            <div
                              v-if="player.swapWaitlistPosition"
                              class="truncate text-[10px] font-medium leading-4 text-violet-700"
                            >
                              Đang trong hàng chờ
                              {{ player.swapWaitlistPosition }}
                            </div>
                            <div
                              v-if="player.swappedWithName"
                              class="truncate text-[10px] font-medium leading-4 text-emerald-700"
                            >
                              Đã swap với {{ player.swappedWithName }}
                            </div>
                            <div
                              v-if="player.addedByUsername"
                              class="truncate text-[10px] leading-4 text-gray-500"
                            >
                              Được thêm bởi {{ player.addedByUsername }}
                            </div>
                            <div
                              v-if="player.friendOwnerName"
                              class="truncate text-[10px] leading-4 text-blue-600"
                            >
                              Bạn của {{ player.friendOwnerName }}
                            </div>
                          </div>
                          <span
                            v-if="
                              isPlayerWithWater(ongoingTournament.id, player.id)
                            "
                            class="ml-1"
                            >💧</span
                          >
                        </div>
                        <div
                          class="ml-2 flex shrink-0 items-center text-gray-600"
                        >
                          <span
                            class="mr-1 rounded px-1.5 py-0.5 text-xs"
                            :class="
                              isGoalkeeper(player.position)
                                ? 'bg-green-100 font-semibold text-green-700'
                                : ''
                            "
                            >{{ getPositionLabel(player.position)
                            }}<template v-if="player.positionSecond"
                              >-{{
                                getPositionLabel(player.positionSecond)
                              }}</template
                            ></span
                          ><span class="text-xs" :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''">T{{ player.tier }}</span>
                        </div>
                      </div>
                    </div>
                    <p v-else class="py-5 text-center text-sm text-gray-500">
                      Chưa có cầu thủ.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div
              v-if="
                ongoingTournament.status === 'UPCOMING' &&
                getTournamentTeams(ongoingTournament).length === 0
              "
              class="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4 lg:hidden"
            >
              <div class="mb-3">
                <div class="flex items-center gap-2">
                  <h4 class="font-semibold text-gray-800">Cầu thủ tham gia</h4>
                  <button
                    type="button"
                    class="rounded p-1 text-primary-600 hover:bg-primary-100"
                    :title="
                      teamPreviewSortByTier
                        ? 'Sắp xếp theo thời gian đăng ký'
                        : 'Sắp xếp theo Tier'
                    "
                    :aria-label="
                      teamPreviewSortByTier
                        ? 'Sắp xếp theo thời gian đăng ký'
                        : 'Sắp xếp theo Tier'
                    "
                    @click="teamPreviewSortByTier = !teamPreviewSortByTier"
                  >
                    <svg
                      class="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M3 6h18M6 12h12m-9 6h6M7 4l-2 2 2 2m10 8 2 2-2 2"
                      />
                    </svg>
                  </button>
                  <button
                    v-if="!hidesSideGames(ongoingTournament)"
                    type="button"
                    class="inline-flex h-4 w-4 items-center justify-center rounded text-xs leading-none text-red-600 hover:bg-red-100"
                    title="Xem các cặp thách đấu"
                    aria-label="Xem các cặp thách đấu"
                    @click="openChallengePairsModal(ongoingTournament.id)"
                  >
                    ⚔️
                  </button>
                  <button
                    v-if="!hidesFriendInvites(ongoingTournament)"
                    type="button"
                    class="inline-flex h-4 w-4 items-center justify-center rounded text-xs leading-none text-primary-600 hover:bg-primary-100"
                    title="Xem các cặp rủ bạn"
                    aria-label="Xem các cặp rủ bạn"
                    @click="openFriendInvitePairsModal(ongoingTournament.id)"
                  >
                    🤝
                  </button>
                  <button
                    v-if="authStore.hasAnyRole(['admin', 'mod'])"
                    type="button"
                    class="rounded p-1 text-primary-600 hover:bg-primary-100 disabled:opacity-50"
                    title="Làm mới danh sách cầu thủ"
                    :disabled="
                      refreshingAttendanceLists.has(ongoingTournament.id)
                    "
                    @click="refreshAttendanceList(ongoingTournament.id)"
                  >
                    <svg
                      class="h-4 w-4"
                      :class="{
                        'animate-spin': refreshingAttendanceLists.has(
                          ongoingTournament.id,
                        ),
                      }"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0A8.003 8.003 0 014.582 15m15.356 0H15"
                      />
                    </svg>
                  </button>
                </div>
                <span class="mt-1 block text-[10px] text-gray-500"
                  >Chưa chia đội</span
                >
              </div>
              <div
                v-if="ongoingTournament.pitchType"
                class="mb-3 flex items-center justify-between border-b border-primary-600 px-3 py-2 text-sm font-medium text-primary-600"
              >
                <span
                  >{{
                    ongoingTournament.pitchType === "FIELD_5"
                      ? "Sân 5"
                      : "Sân 7"
                  }}
                  ({{
                    getFieldAttendanceCount(
                      ongoingTournament.id,
                      ongoingTournament.pitchType,
                    )
                  }})</span
                ><button
                  type="button"
                  class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs text-primary-700"
                  :title="`Xem cầu thủ chỉ đăng ký ${ongoingTournament.pitchType === 'FIELD_5' ? 'Sân 5' : 'Sân 7'}`"
                  @click="
                    openAttendanceModal(
                      ongoingTournament.id,
                      'attending',
                      ongoingTournament.pitchType,
                      true,
                    )
                  "
                >
                  !
                </button>
              </div>
              <div v-else class="mb-3 flex border-b border-gray-200">
                <button
                  type="button"
                  class="flex-1 border-b-2 px-3 py-2 text-sm font-medium"
                  :class="
                    mobileTeamPreviewField === 'FIELD_5'
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-gray-500'
                  "
                  @click="mobileTeamPreviewField = 'FIELD_5'"
                >
                  Sân 5 ({{
                    getFieldAttendanceCount(ongoingTournament.id, "FIELD_5")
                  }})</button
                ><button
                  type="button"
                  class="mr-2 inline-flex h-5 w-5 shrink-0 items-center justify-center self-center rounded-full bg-primary-100 text-xs text-primary-700"
                  title="Xem cầu thủ chỉ đăng ký Sân 5"
                  @click="
                    openAttendanceModal(
                      ongoingTournament.id,
                      'attending',
                      'FIELD_5',
                      true,
                    )
                  "
                >
                  !</button
                ><button
                  type="button"
                  class="flex-1 border-b-2 px-3 py-2 text-sm font-medium"
                  :class="
                    mobileTeamPreviewField === 'FIELD_7'
                      ? 'border-primary-600 text-primary-600'
                      : 'border-transparent text-gray-500'
                  "
                  @click="mobileTeamPreviewField = 'FIELD_7'"
                >
                  Sân 7 ({{
                    getFieldAttendanceCount(ongoingTournament.id, "FIELD_7")
                  }})</button
                ><button
                  type="button"
                  class="inline-flex h-5 w-5 shrink-0 items-center justify-center self-center rounded-full bg-primary-100 text-xs text-primary-700"
                  title="Xem cầu thủ chỉ đăng ký Sân 7"
                  @click="
                    openAttendanceModal(
                      ongoingTournament.id,
                      'attending',
                      'FIELD_7',
                      true,
                    )
                  "
                >
                  !
                </button>
              </div>
              <div
                v-if="
                  getTeamPreviewPlayers(
                    ongoingTournament.id,
                    ongoingTournament.pitchType || mobileTeamPreviewField,
                  ).length
                "
                class="space-y-2"
              >
                <div
                  v-for="player in getTeamPreviewPlayers(
                    ongoingTournament.id,
                    ongoingTournament.pitchType || mobileTeamPreviewField,
                  )"
                  :key="player.id"
                  class="flex items-center justify-between rounded bg-white p-2 text-sm"
                  :class="{
                    'bg-yellow-100': isPlayerBetting(
                      ongoingTournament.id,
                      player.id,
                    ),
                    'border-2 border-red-500': isCurrentUserPlayer(player.id),
                  }"
                >
                  <div
                    class="flex min-w-0 items-center mobile-team-preview-player-content"
                  >
                    <button
                      v-if="
                        canShowChallengeIcon(
                          ongoingTournament.id,
                          (ongoingTournament.pitchType ||
                            mobileTeamPreviewField) as 'FIELD_5' | 'FIELD_7',
                          player,
                        )
                      "
                      type="button"
                      class="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center text-sm"
                      :class="
                        isPendingOutgoingChallengeTarget(
                          ongoingTournament.id,
                          player,
                        )
                          ? 'inline-flex h-5 w-5 shrink-0 animate-pulse items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white'
                          : player.challenge?.status === 'PENDING'
                            ? 'animate-pulse'
                            : ''
                      "
                      @click="openChallengeModal(ongoingTournament.id, player)"
                    >
                      {{
                        isPendingOutgoingChallengeTarget(
                          ongoingTournament.id,
                          player,
                        )
                          ? "!"
                          : "⚔️"
                      }}
                    </button>
                    <button
                      v-if="isCurrentUsersFriend(player)"
                      type="button"
                      class="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-sm font-bold text-red-700 hover:bg-red-100"
                      title="Hủy tham gia cho bạn"
                      @click="
                        cancelFriendAttendanceByPlayer(
                          ongoingTournament.id,
                          player,
                        )
                      "
                    >
                      ✕
                    </button>
                    <button
                      v-if="
                        isCurrentUserPlayer(player.id) &&
                        !canShowChallengeIcon(
                          ongoingTournament.id,
                          (ongoingTournament.pitchType ||
                            mobileTeamPreviewField) as 'FIELD_5' | 'FIELD_7',
                          player,
                        ) &&
                        canCancelOwnField(
                          ongoingTournament,
                          (ongoingTournament.pitchType ||
                            mobileTeamPreviewField) as 'FIELD_5' | 'FIELD_7',
                        )
                      "
                      type="button"
                      class="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-sm font-bold text-red-700 hover:bg-red-100"
                      :disabled="attendanceLoading.has(ongoingTournament.id)"
                      title="Hủy đăng ký sân"
                      @click="
                        cancelOwnField(
                          ongoingTournament,
                          (ongoingTournament.pitchType ||
                            mobileTeamPreviewField) as 'FIELD_5' | 'FIELD_7',
                        )
                      "
                    >
                      ✕
                    </button>
                    <div
                      class="mobile-team-preview-avatar mr-2 flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 text-xs font-medium"
                    >
                      <img
                        v-if="player.avatar"
                        :src="player.avatar"
                        :alt="player.name"
                        class="h-full w-full object-cover"
                      /><span v-else>{{
                        player.name.charAt(0).toUpperCase()
                      }}</span>
                    </div>
                    <div class="min-w-0">
                      <div
                        class="flex min-w-0 items-center whitespace-nowrap font-normal text-gray-900"
                      >
                        <span class="truncate">{{ player.name }}</span>
                        <button
                          v-if="
                            canShowFriendInviteIcon(
                              ongoingTournament.id,
                              (ongoingTournament.pitchType ||
                                mobileTeamPreviewField) as
                                'FIELD_5' | 'FIELD_7',
                              player,
                            )
                          "
                          type="button"
                          class="ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center text-sm leading-none"
                          :class="
                            getFriendInvitePinMeta(
                              ongoingTournament.id,
                              player,
                            ).className
                          "
                          :title="
                            getFriendInvitePinMeta(
                              ongoingTournament.id,
                              player,
                            ).title
                          "
                          @click="
                            openFriendInviteModal(ongoingTournament.id, player)
                          "
                        >
                          {{
                            getFriendInvitePinMeta(
                              ongoingTournament.id,
                              player,
                            ).glyph
                          }}
                        </button>
                        <button
                          v-if="
                            !hidesSideGames(ongoingTournament) &&
                            player.challenge?.status === 'ACCEPTED'
                          "
                          type="button"
                          class="ml-1 inline-flex animate-pulse align-middle text-sm"
                          :class="
                            isCurrentUsersAcceptedChallenge(
                              ongoingTournament.id,
                              player,
                            )
                              ? 'cursor-pointer'
                              : 'cursor-default'
                          "
                          :title="
                            isUnilateralChallengePair(
                              ongoingTournament.id,
                              player.id,
                            )
                              ? `Bạn đã né ${getAcceptedBattleOpponentName(ongoingTournament.id, player.id) ?? 'cầu thủ này'}`
                              : 'Đang thách đấu'
                          "
                          @click="
                            isCurrentUsersAcceptedChallenge(
                              ongoingTournament.id,
                              player,
                            ) &&
                            openChallengeModal(ongoingTournament.id, player)
                          "
                        >
                          {{
                            isUnilateralChallengePair(
                              ongoingTournament.id,
                              player.id,
                            )
                              ? "🏃"
                              : "⚔️"
                          }}
                        </button>
                      </div>
                      <div
                        v-if="player.swapPending"
                        class="truncate text-[10px] font-medium leading-4 text-amber-700"
                      >
                        Đang chờ swap
                      </div>
                      <div
                        v-if="player.swapWaitlistPosition"
                        class="truncate text-[10px] font-medium leading-4 text-violet-700"
                      >
                        Đang trong hàng chờ {{ player.swapWaitlistPosition }}
                      </div>
                      <div
                        v-if="player.swappedWithName"
                        class="truncate text-[10px] font-medium leading-4 text-emerald-700"
                      >
                        Đã swap với {{ player.swappedWithName }}
                      </div>
                      <div
                        v-if="player.addedByUsername"
                        class="truncate text-[10px] leading-4 text-gray-500"
                      >
                        Được thêm bởi {{ player.addedByUsername }}
                      </div>
                      <div
                        v-if="player.friendOwnerName"
                        class="truncate text-[10px] leading-4 text-blue-600"
                      >
                        Bạn của {{ player.friendOwnerName }}
                      </div>
                    </div>
                    <span
                      v-if="isPlayerWithWater(ongoingTournament.id, player.id)"
                      class="ml-1"
                      >💧</span
                    >
                  </div>
                  <div class="ml-2 flex shrink-0 items-center text-gray-600">
                    <span
                      class="mr-1 rounded px-1.5 py-0.5 text-xs"
                      :class="
                        isGoalkeeper(player.position)
                          ? 'bg-green-100 font-semibold text-green-700'
                          : ''
                      "
                      >{{ getPositionLabel(player.position) }}</span
                    ><span class="text-xs" :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''">T{{ player.tier }}</span>
                  </div>
                </div>
              </div>
              <p v-else class="py-5 text-center text-sm text-gray-500">
                Chưa có cầu thủ.
              </p>
            </div>
            <p
              v-if="ongoingTournament.selfFunded"
              class="mt-3 border-t border-violet-100 pt-3 text-center text-sm font-medium text-violet-700"
            >
              Giải này không ảnh hưởng đến Tiền Quỹ và không trừ tiền của user.
            </p>

            <div
              v-if="
                (authStore.hasRole('admin') &&
                  getTournamentTeams(ongoingTournament).length > 0) ||
                authStore.hasAnyRole(['admin', 'mod']) ||
                authStore.hasPermission('canDeleteTournaments')
              "
              class="flex flex-col items-stretch gap-3 pt-2 border-t border-gray-200 sm:flex-row sm:flex-wrap sm:justify-end sm:[&>button]:w-auto [&>button]:w-full"
            >
              <button
                v-if="
                  authStore.hasRole('admin') &&
                  !ongoingTournament.selfFunded &&
                  getTournamentTeams(ongoingTournament).length > 0
                "
                @click="openAdditionalCostModal(ongoingTournament)"
                class="btn-secondary"
              >
                Chi phí phát sinh
              </button>
              <button
                v-if="
                  authStore.hasAnyRole(['admin', 'mod']) &&
                  !ongoingTournament.selfFunded
                "
                @click="openFundContributionModal(ongoingTournament)"
                class="btn-secondary"
              >
                Trích quỹ
              </button>
              <button
                v-if="
                  authStore.hasAnyRole(['admin', 'mod']) &&
                  ongoingTournament.status === 'UPCOMING'
                "
                @click="openPitchTypeModal(ongoingTournament)"
                class="btn-secondary"
              >
                Chọn sân
              </button>
              <button
                v-if="
                  authStore.hasAnyRole(['admin', 'mod']) &&
                  ongoingTournament.status === 'UPCOMING'
                "
                @click="openMaxAttendanceModal(ongoingTournament)"
                class="btn-secondary"
              >
                Số lượng cầu thủ
              </button>
              <button
                v-if="
                  authStore.hasRole('admin') &&
                  ongoingTournament.status === 'UPCOMING' &&
                  getTournamentTeams(ongoingTournament).length === 0
                "
                @click="openTournamentFormatModal(ongoingTournament)"
                class="btn-secondary"
              >
                Thể thức
              </button>
              <button
                v-if="
                  authStore.hasRole('admin') && !ongoingTournament.isProtected
                "
                @click="deleteTournament(ongoingTournament.id)"
                class="px-4 py-2 rounded-lg font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                Xóa giải đấu
              </button>
            </div>
          </div>
          </div>
        </div>
        <div v-else class="text-center py-8">
          <p class="text-gray-600">Không có giải hằng tuần đang diễn ra</p>
          <p class="text-sm text-gray-500 mt-1">
            Giải tiếp theo: {{ formatNextMonday(nextMonday) }}
          </p>
        </div>

        <div class="card mt-4 sm:mt-6">
          <div class="flex items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-700"
            >
              ⚖️
            </div>
            <div>
              <h3 class="text-lg font-semibold text-gray-900">
                Logic chia team
              </h3>
              <p class="mt-1 text-sm text-gray-600">
                Hệ thống ưu tiên số lượng cầu thủ, vị trí thủ môn và sức mạnh
                team để tạo các team cân bằng nhất có thể.
              </p>
            </div>
          </div>
          <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div class="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h4 class="font-semibold text-gray-900">
                1. Điều kiện và số team
              </h4>
              <p class="mt-1 text-sm text-gray-600">
                Cần ít nhất 12 cầu thủ đăng ký Sân 5 hoặc 16 cầu thủ đăng ký Sân
                7. Admin/mod chọn 2, 3 hoặc 4 team; số cầu thủ giữa các team
                được phân bổ chênh lệch tối đa 1 người.
              </p>
            </div>
            <div class="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h4 class="font-semibold text-gray-900">2. Phân bổ thủ môn</h4>
              <p class="mt-1 text-sm text-gray-600">
                Thủ môn được xếp trước, ưu tiên mỗi team một GK. GK còn lại được
                đưa vào team có ít GK nhất để giữ cân bằng vị trí.
              </p>
            </div>
            <div class="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h4 class="font-semibold text-gray-900">
                3. Ưu tiên Tier 1 và Tier 2
              </h4>
              <p class="mt-1 text-sm text-gray-600">
                Tier 1 và Tier 2 được chia trước. Khi chia Tier 2, team có ít
                Tier 1 hơn được ưu tiên trước; sau đó mới cân bằng tổng slot
                Tier 1–2 và số lượng từng Tier. Nhóm này được khóa để không bị
                thay đổi ở các bước cân bằng sau.
              </p>
            </div>
            <div class="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h4 class="font-semibold text-gray-900">4. Cân bằng cuối cùng</h4>
              <p class="mt-1 text-sm text-gray-600">
                Các Tier 3–6 được xếp theo sức chứa và tổng Tier. Sau đó hệ
                thống đổi các cặp cầu thủ phù hợp giữa team mạnh nhất/yếu nhất
                để giảm chênh lệch Tier trung bình; GK chính và Tier 1/2 được
                giữ ổn định.
              </p>
            </div>
          </div>
          <p class="mt-4 text-xs text-gray-500">
            Trong cùng một Tier, thứ tự cầu thủ được xáo trộn để kết quả mỗi lần
            chia team không hoàn toàn giống nhau. Cặp Battle luôn được ưu tiên ở
            hai team khác nhau; cặp rủ bạn đã chấp nhận được xếp cùng team.
          </p>
        </div>
      </div>

      <!-- Old Tournaments Tab -->
      <div v-else-if="activeFilter === 'Giải đấu cũ'">
        <div class="mb-4 flex justify-end">
          <button
            type="button"
            class="btn-secondary"
            @click="openOldTournamentDateModal"
          >
            {{
              oldTournamentDateFilter
                ? `Ngày: ${formatOldTournamentFilterDate(oldTournamentDateFilter)}`
                : "Lọc theo ngày"
            }}
          </button>
        </div>
        <div class="space-y-3 sm:space-y-4">
          <div
            v-for="tournament in selectedOldTournament
              ? [selectedOldTournament]
              : []"
            :key="tournament.id"
            class="card transition-colors duration-200"
            :class="getCardBackgroundClass(tournament.id)"
          >
            <div class="flex flex-col space-y-4">
              <!-- Tournament Info -->
              <div
                class="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-3 sm:space-y-0"
              >
                <div class="flex-1">
                  <div
                    class="flex flex-col sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div class="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 class="text-lg font-semibold text-gray-900">
                        {{ tournament.name }}
                      </h3>
                      <span
                        class="inline-flex shrink-0 whitespace-nowrap rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700"
                        >{{
                          tournament.pitchType === "FIELD_5" ? "Sân 5" : "Sân 7"
                        }}</span
                      >
                    </div>
                    <!-- Action buttons moved to top right - hide money icon if no teams -->
                    <div class="flex items-center space-x-2 mt-2 sm:mt-0">
                      <button
                        v-if="
                          authStore.hasPermission('canDeleteTournaments') &&
                          tournament.status !== 'COMPLETED' &&
                          tournament.status !== 'DELETED' &&
                          !tournament.isProtected
                        "
                        @click="deleteTournament(tournament.id)"
                        class="text-red-600 hover:text-red-800"
                      >
                        <svg
                          class="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <!-- Badge and Date/Time moved below title -->
                  <div
                    class="flex flex-wrap items-center gap-2 mt-2 text-sm text-gray-600"
                  >
                    <template v-if="tournament.status === 'DELETED'">
                      <!-- A cancelled tournament shows one badge, then its reason. -->
                      <span
                        class="inline-flex shrink-0 items-center rounded-full bg-red-100 px-2 py-1 text-xs font-semibold uppercase text-red-800"
                        >CANCELED</span
                      >
                      <span
                        v-if="tournament.deletedReason"
                        class="min-w-0 text-xs font-medium text-red-600"
                        >Lý do: {{ tournament.deletedReason }}</span
                      >
                    </template>
                    <template v-else>
                      <span
                        class="inline-flex items-center rounded-full bg-primary-100 px-2 py-1 text-xs font-semibold text-primary-800"
                        >{{ formatTournamentTimeRange(tournament) }}</span
                      >
                      <span
                        class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                        :class="getStatusBadge(tournament.status)"
                      >
                        {{ tournament.status }}
                      </span>
                      <span
                        v-if="tournament.selfFunded"
                        class="inline-flex items-center rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold uppercase text-violet-700"
                        >🤝 Tự túc</span
                      >
                      <span
                        v-if="tournament.winner"
                        class="text-yellow-600 font-medium"
                      >
                        🏆 {{ displayTeamName(tournament.winner.name) }}
                      </span>
                    </template>
                  </div>
                  <!-- Financial Information or Postponed Status -->
                  <div
                    v-if="
                      getTournamentTeams(tournament).length > 0 &&
                      tournament.status !== 'DELETED'
                    "
                    class="mt-2"
                  >
                    <div
                      v-if="systemStore.currentSettings"
                      class="flex flex-wrap items-center gap-4 text-sm"
                    >
                      <span
                        v-if="!tournament.selfFunded"
                        class="text-green-600 font-medium"
                      >
                        💰 Sponsor:
                        {{ formatMoney(getTournamentSponsorMoney(tournament)) }}
                      </span>
                      <span class="text-red-600 font-medium">
                        🏟️ Sân:
                        {{ formatMoney(getTournamentStadiumCost(tournament)) }}
                      </span>
                      <span
                        v-for="cost in getTournamentAdditionalCosts(
                          tournament.id,
                        )"
                        :key="cost.id"
                        class="text-orange-600 font-medium"
                      >
                        💸 {{ cost.description }}:
                        {{ formatMoney(cost.amount) }}
                      </span>
                      <span
                        v-if="getTournamentFundContribution(tournament) > 0"
                        class="text-indigo-600 font-medium"
                      >
                        🏦 Trích quỹ:
                        {{
                          formatMoney(getTournamentFundContribution(tournament))
                        }}
                      </span>
                      <span class="text-blue-600 font-medium">
                        📊 Tổng:
                        {{ formatMoney(calculateTournamentNet(tournament.id)) }}
                      </span>
                      <span
                        v-if="getAttendanceStats(tournament.id)?.attendingCount"
                        class="text-purple-600 font-medium"
                      >
                        👥 Chi phí mỗi cháu:
                        {{ formatMoney(calculateCostPerPlayer(tournament.id)) }}
                      </span>
                    </div>
                  </div>
                  <div
                    v-else-if="tournament.status === 'DELETED'"
                    class="mt-2 text-sm font-medium text-red-600"
                  >
                    Giải đấu đã bị xóa và không được tính tiền.
                  </div>
                  <div v-else class="mt-2">
                    <div class="text-red-600 font-bold text-2xl">POSTPONED</div>
                  </div>
                </div>
              </div>

              <!-- Attendance Progress Bar -->
              <div
                v-if="attendanceStats.has(tournament.id)"
                class="mt-4 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-gray-200"
              >
                <div class="flex justify-between items-center mb-3">
                  <span class="text-sm font-semibold text-gray-800"
                    >Điểm danh cầu thủ</span
                  >
                  <span
                    class="text-sm font-medium text-gray-700 bg-white px-2 py-1 rounded-full"
                  >
                    {{ getHighestFieldAttendanceCount(tournament.id) }} /
                    {{ getAttendanceStats(tournament.id)?.totalPlayers || 0 }}
                  </span>
                </div>
                <div
                  class="w-full bg-gray-200 rounded-full h-4 mb-3 shadow-inner"
                >
                  <div
                    class="bg-gradient-to-r from-green-500 to-green-600 h-4 rounded-full transition-all duration-700 ease-out shadow-sm relative overflow-hidden"
                    :style="{
                      width: `${getAttendancePercentage(tournament.id)}%`,
                    }"
                  >
                    <div
                      class="absolute inset-0 bg-white/20 animate-pulse"
                    ></div>
                  </div>
                </div>
                <div
                  class="grid gap-2 text-xs"
                  :class="tournament.selfFunded ? 'grid-cols-1' : 'grid-cols-3'"
                >
                  <button
                    @click="openAttendanceModal(tournament.id, 'attending')"
                    class="text-center p-2 bg-green-100 rounded-lg hover:bg-green-200 transition-colors cursor-pointer"
                  >
                    <div class="font-semibold text-green-800">
                      {{ getHighestFieldAttendanceCount(tournament.id) }}
                    </div>
                    <div class="text-green-600">Tham gia</div>
                  </button>
                  <button
                    v-if="!tournament.selfFunded"
                    @click="openAttendanceModal(tournament.id, 'water')"
                    class="text-center p-2 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors cursor-pointer"
                  >
                    <div class="font-semibold text-blue-800">
                      {{ getWaterCount(tournament.id) }}
                    </div>
                    <div class="text-blue-600">Uống nước</div>
                  </button>
                  <button
                    v-if="!tournament.selfFunded"
                    @click="openAttendanceModal(tournament.id, 'betting')"
                    class="text-center p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200 transition-colors cursor-pointer"
                  >
                    <div class="font-semibold text-yellow-800">
                      {{ getBettingCount(tournament.id) }}
                    </div>
                    <div class="text-yellow-600">Ngôi sao hy vọng</div>
                  </button>
                </div>
              </div>

              <!-- Tournament Teams Display -->
              <div
                v-if="getTournamentTeams(tournament).length > 0"
                class="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                <h4
                  class="text-lg font-semibold text-gray-800 mb-3 flex items-center"
                >
                  <svg
                    class="w-5 h-5 mr-2 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M17 20h5v-2a3 3 0 00-5.196-2.196M5 20h5v-2a3 3 0 015.196-2.196M12 4v.01M12 4a7 7 0 018 7c0 2-1 3-1 3s-1 1-1 3v2H8v-2s-1-1-1-3c0-2 1-3 1-3a7 7 0 018-7z"
                    />
                  </svg>
                  Đội thi đấu ({{ getTournamentTeams(tournament).length }})
                  <button
                    type="button"
                    class="ml-2 rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                    @click="openDeadmatchHistoryModal(tournament)"
                  >
                    ⚔️ Battle
                  </button>
                  <button
                    type="button"
                    class="ml-2 rounded bg-primary-600 px-2 py-1 text-xs font-semibold text-white hover:bg-primary-700"
                    @click="openFriendInvitePairsModal(tournament.id)"
                  >
                    🤝 Rủ bạn
                  </button>
                </h4>

                <div
                  class="grid gap-4"
                  :class="teamGridClass(getTournamentTeams(tournament).length)"
                >
                  <div
                    v-for="team in getTournamentTeams(tournament)"
                    :key="team.id"
                    class="relative bg-white/80 backdrop-blur-sm rounded-lg p-4 border hover:shadow-md transition-shadow flex flex-col"
                    :class="getTeamCardClass(team.name)"
                  >
                    <span
                      v-if="isTournamentWinnerTeam(tournament, team)"
                      class="absolute right-3 top-3 text-xl"
                      title="Đội thắng"
                      aria-label="Đội thắng"
                      >🏆</span
                    >
                    <span
                      v-else-if="isTournamentLoserTeam(tournament, team)"
                      class="absolute right-3 top-3 text-xl"
                      title="Đội thua"
                      aria-label="Đội thua"
                      >💔</span
                    >
                    <!-- Team Header -->
                    <div class="flex items-center mb-3">
                      <div
                        class="w-10 h-10 rounded-full flex items-center justify-center mr-3"
                        :class="getTeamNumberClass(team.name)"
                      >
                        <span class="text-white font-bold text-lg">{{
                          getTeamNumber(team.name)
                        }}</span>
                      </div>
                      <div class="flex-1">
                        <div class="flex items-center">
                          <h5 class="font-semibold text-gray-900">
                            {{ displayTeamName(team.name) }}
                            <span
                              class="text-sm font-medium"
                              :class="getTeamTextClass(team.name)"
                              >- {{ getTeamJerseyLabel(team.name) }}</span
                            >
                          </h5>
                        </div>
                        <p class="text-sm text-gray-600">
                          {{ team.players?.length || 0 }} cầu thủ
                        </p>
                      </div>
                    </div>

                    <!-- Team Players -->
                    <div
                      v-if="team.players && team.players.length > 0"
                      class="space-y-2"
                    >
                      <div
                        v-for="player in team.players"
                        :key="player.id"
                        class="old-tournament-player-row grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded bg-gray-50 p-2 text-sm"
                        :class="{
                          'bg-green-100 ring-1 ring-green-300':
                            isTeamGoalkeeper(team.players, player),
                          'border-2 border-red-500': isCurrentUserPlayer(
                            player.id,
                          ),
                        }"
                      >
                        <div
                          class="flex min-w-0 justify-self-start items-center text-left"
                        >
                          <div
                            class="w-6 h-6 shrink-0 overflow-hidden bg-gray-300 rounded-full flex items-center justify-center mr-2 text-xs font-medium"
                          >
                            <img
                              v-if="player.avatar"
                              :src="player.avatar"
                              :alt="player.name"
                              class="h-full w-full object-cover"
                            />
                            <span v-else>{{
                              player.name.charAt(0).toUpperCase()
                            }}</span>
                          </div>
                          <div class="min-w-0 text-left">
                            <div class="flex min-w-0 items-center">
                              <button
                                type="button"
                                class="max-w-full truncate text-left font-normal text-gray-900 transition-colors hover:text-primary-700 hover:underline"
                                :title="`Xem biến động tiền của ${player.name}`"
                                @click="
                                  openTournamentPlayerMoneyHistory(
                                    tournament,
                                    player,
                                  )
                                "
                              >
                                {{ player.name }}
                              </button>
                              <span
                                v-if="isPlayerBetting(tournament.id, player.id)"
                                class="ml-1 shrink-0"
                                title="Ngôi sao hy vọng"
                                >⭐</span
                              >
                              <button
                                v-if="
                                  getAcceptedBattleOpponentName(
                                    tournament.id,
                                    player.id,
                                  )
                                "
                                type="button"
                                class="ml-1 inline-flex shrink-0 animate-pulse align-middle text-sm"
                                :title="
                                  isUnilateralChallengePair(
                                    tournament.id,
                                    player.id,
                                  )
                                    ? `Bạn đã né ${getAcceptedBattleOpponentName(tournament.id, player.id)}`
                                    : `Đã Battle với ${getAcceptedBattleOpponentName(tournament.id, player.id)}`
                                "
                                @click="
                                  openChallengeBattleDetailsModal(tournament)
                                "
                              >
                                {{
                                  isUnilateralChallengePair(
                                    tournament.id,
                                    player.id,
                                  )
                                    ? "🏃"
                                    : "⚔️"
                                }}
                                {{
                                  getAcceptedBattlePairNumber(
                                    tournament.id,
                                    player.id,
                                  )
                                }}
                              </button>
                              <span
                                v-if="
                                  isPlayerWithWater(tournament.id, player.id)
                                "
                                class="ml-1 shrink-0"
                                title="Đã đăng ký uống nước"
                                >💧</span
                              >
                            </div>
                            <div
                              v-if="player.addedByUsername"
                              class="truncate text-[10px] leading-4 text-gray-500"
                            >
                              Được thêm bởi {{ player.addedByUsername }}
                            </div>
                            <div
                              v-if="player.friendOwnerName"
                              class="truncate text-[10px] leading-4 text-blue-600"
                            >
                              Bạn của {{ player.friendOwnerName }}
                            </div>
                          </div>
                        </div>
                        <div
                          class="flex shrink-0 justify-self-end items-center text-gray-600"
                        >
                          <span
                            class="text-xs mr-1 px-1.5 py-0.5 rounded"
                            :class="
                              isTeamGoalkeeper(team.players, player)
                                ? 'bg-green-100 text-green-700 font-semibold'
                                : ''
                            "
                            >{{ getPositionLabel(player.position) }}</span
                          >
                          <span
                            class="text-xs"
                            :class="isLowTier(player.tier) ? 'font-bold' : ''"
                            >T{{ player.tier }}</span
                          >
                        </div>
                      </div>
                    </div>

                    <div class="mt-auto">
                      <!-- Team Stats -->
                      <div
                        v-if="team.players && team.players.length > 0"
                        class="pt-3 border-t border-gray-200"
                      >
                        <div class="flex justify-between text-xs text-gray-600">
                          <span
                            class="rounded-md border-2 border-primary-400 bg-primary-50 px-2 py-1 font-bold text-primary-700"
                            >Tổng tier:
                            {{
                              team.players.reduce(
                                (sum: number, p: any) => sum + p.tier,
                                0,
                              )
                            }}</span
                          >
                          <span
                            class="rounded-md border-2 border-red-400 bg-red-50 px-2 py-1 font-bold text-red-700"
                            >Trung bình:
                            {{
                              (
                                team.players.reduce(
                                  (sum: number, p: any) => sum + p.tier,
                                  0,
                                ) / team.players.length
                              ).toFixed(2)
                            }}</span
                          >
                        </div>
                      </div>
                      <div
                        v-if="tournament.status === 'COMPLETED' && tournament.format !== 'LEAGUE'"
                        class="mt-3 pt-3 border-t border-gray-200 text-right"
                      >
                        <span class="text-lg font-bold text-blue-600"
                          >⚽: {{ team.score || 0 }}</span
                        >
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="flex justify-end gap-3 pt-2 border-t border-gray-200">
                <button
                  v-if="
                    !tournament.selfFunded && tournament.status !== 'DELETED'
                  "
                  @click="openTournamentMoneyHistory(tournament)"
                  class="btn-secondary"
                >
                  Xem biến động tiền
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="filteredOldTournaments.length > 0"
          class="mt-6 flex items-center justify-center gap-3"
        >
          <button
            type="button"
            class="btn-secondary"
            :disabled="oldTournamentIndex === 0"
            @click="navigateOldTournament(-1)"
          >
            Trước
          </button>
          <span class="text-sm text-gray-600"
            >{{ oldTournamentIndex + 1 }} /
            {{ filteredOldTournaments.length }}</span
          >
          <button
            type="button"
            class="btn-secondary"
            :disabled="oldTournamentIndex >= filteredOldTournaments.length - 1"
            @click="navigateOldTournament(1)"
          >
            Sau
          </button>
        </div>

        <!-- No tournaments message -->
        <div
          v-if="
            filteredOldTournaments.length === 0 && !tournamentsStore.loading
          "
          class="text-center py-8"
        >
          <p class="text-gray-600">
            Không có giải hằng tuần hoàn thành trong ngày đã chọn
          </p>
        </div>
      </div>
    </div>
  </div>

  <div
    v-if="showOldTournamentDateModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <h3 class="text-lg font-semibold text-gray-900">
          Lọc giải đấu theo ngày
        </h3>
        <button
          type="button"
          class="text-2xl leading-none text-gray-400 hover:text-gray-700"
          @click="showOldTournamentDateModal = false"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <div class="mb-4 flex items-center justify-between">
          <button
            type="button"
            class="rounded p-2 text-lg hover:bg-gray-100"
            aria-label="Tháng trước"
            @click="changeOldTournamentCalendarMonth(-1)"
          >
            ‹
          </button>
          <div class="text-center">
            <p class="font-semibold capitalize text-gray-900">
              {{ oldTournamentCalendarLabel }}
            </p>
            <p
              v-if="oldTournamentCalendarLoading"
              class="text-xs text-gray-500"
            >
              Đang tải lịch giải...
            </p>
          </div>
          <button
            type="button"
            class="rounded p-2 text-lg hover:bg-gray-100"
            aria-label="Tháng sau"
            @click="changeOldTournamentCalendarMonth(1)"
          >
            ›
          </button>
        </div>
        <div
          class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500"
        >
          <span
            v-for="weekday in oldTournamentWeekdays"
            :key="weekday"
            class="py-1"
            >{{ weekday }}</span
          >
        </div>
        <div class="mt-1 grid grid-cols-7 gap-1">
          <div
            v-for="(day, index) in oldTournamentCalendarDays"
            :key="day ? toLocalDateKey(day) : `empty-${index}`"
            class="aspect-square"
          >
            <button
              v-if="day"
              type="button"
              class="h-full w-full rounded-md text-sm transition-colors"
              :class="[
                oldTournamentDateDraft === toLocalDateKey(day)
                  ? 'bg-primary-600 font-bold text-white'
                  : 'hover:bg-primary-50',
                completedTournamentDates.has(toLocalDateKey(day)) &&
                oldTournamentDateDraft !== toLocalDateKey(day)
                  ? 'font-bold text-primary-700'
                  : 'text-gray-700',
              ]"
              :title="
                completedTournamentDates.has(toLocalDateKey(day))
                  ? 'Có giải đấu đã hoàn thành'
                  : undefined
              "
              @click="oldTournamentDateDraft = toLocalDateKey(day)"
            >
              {{ day.getDate() }}
            </button>
          </div>
        </div>
        <p class="mt-3 text-xs text-gray-500">
          <strong class="text-primary-700">Ngày in đậm</strong> có giải đấu đã
          hoàn thành.
        </p>
      </div>
      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          class="btn-secondary"
          @click="clearOldTournamentDateFilter"
        >
          Xóa lọc
        </button>
        <button
          type="button"
          class="btn-primary"
          @click="applyOldTournamentDateFilter"
        >
          Áp dụng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showTournamentCalculationInfoModal && calculationInfoTournament"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tournament-calculation-title"
    >
      <div class="flex items-center justify-between border-b p-5">
        <div>
          <h3
            id="tournament-calculation-title"
            class="text-lg font-semibold text-gray-900"
          >
            Luật chơi
          </h3>
          <p class="text-sm text-gray-500">{{ calculationInfoTournament.name }}</p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          aria-label="Đóng"
          @click="showTournamentCalculationInfoModal = false"
        >
          ×
        </button>
      </div>
      <div class="overflow-y-auto p-5 space-y-5 text-sm text-gray-700">
        <section>
          <h4 class="font-semibold text-gray-900">1. Đăng ký tham gia</h4>
          <ul class="mt-2 space-y-1 leading-6">
            <li>
              • Chọn <strong>Tham gia</strong> khi giải đang mở đăng ký; hệ
              thống sẽ lưu thời điểm đăng ký.
            </li>
            <li v-if="!calculationInfoTournament.selfFunded">
              • Cầu thủ có số dư âm vẫn có thể tự đăng ký nếu số dư cộng tiền
              nạp đang chờ duyệt không âm.
            </li>
            <li>• Admin/mod chia đội lúc <strong>17:00</strong>.</li>
            <li>
              • User chỉ được hủy tham gia trước
              <strong
                >Chốt hủy:
                {{
                  formatCancellationDeadline(
                    calculationInfoTournament.cancellationDeadline ||
                      getDefaultCancellationDeadline(
                        calculationInfoTournament.startDate,
                      ),
                  )
                }}</strong
              >. Sau thời điểm này, user không được hủy đăng ký.
            </li>
            <li>
              • Tại thời điểm chốt hủy: đủ tối thiểu 12 cầu thủ Sân 5 hoặc 16
              cầu thủ Sân 7 sẽ book sân 1 giờ 30 phút; đủ 16 cầu thủ Sân 5 hoặc
              20 cầu thủ Sân 7 sẽ book sân 2 giờ.
            </li>
            <li>
              • Sau khi đã chia đội, không thể hủy tham gia. Admin/mod có thể
              đăng ký giúp trước khi chia đội.
            </li>
          </ul>
        </section>
        <section
          v-if="calculationInfoTournament.selfFunded"
          class="rounded-lg border border-violet-200 bg-violet-50 p-4"
        >
          <h4 class="font-semibold text-violet-900">2. Giải tự túc</h4>
          <ul class="mt-2 space-y-1 leading-6 text-violet-900">
            <li>
              • Giải tự túc không dùng tiền tài trợ, không có chi phí phát sinh
              và không trích quỹ.
            </li>
            <li>
              • Cầu thủ không bị trừ tiền, không có thưởng/phạt Ngôi sao hy vọng
              và không tính chi phí nước.
            </li>
            <li>• Kết quả giải không ảnh hưởng đến Tiền Quỹ.</li>
          </ul>
        </section>
        <section v-if="!calculationInfoTournament.selfFunded">
          <h4 class="font-semibold text-gray-900">
            2. Ngôi sao hy vọng đội mình thắng
          </h4>
          <ul class="mt-2 space-y-1 leading-6">
            <li>
              • Chỉ cầu thủ đã tham gia mới có thể chọn Ngôi sao hy vọng trước
              giờ bắt đầu giải đấu.
            </li>
            <li>
              • Khi đã chọn, nút hiển thị dấu ✓ và dòng cầu thủ trong danh sách
              đội sẽ hiển thị biểu tượng ⭐ bên cạnh tên.
            </li>
            <li>
              • Ngôi sao hy vọng thắng: +20.000 ₫; Ngôi sao hy vọng thua: -10.000 ₫.
            </li>
          </ul>
        </section>
        <section v-if="!calculationInfoTournament.selfFunded">
          <h4 class="font-semibold text-gray-900">3. Uống nước</h4>
          <ul class="mt-2 space-y-1 leading-6">
            <li>
              • Cầu thủ đã tham gia có thể bật hoặc tắt lựa chọn
              <strong>Nước</strong> trước giờ thi đấu.
            </li>
            <li>
              • Lựa chọn đã bật hiển thị dấu ✓ ở nút Nước và icon 💧 cạnh tên
              cầu thủ trong danh sách đội.
            </li>
            <li>
              • Chi phí nước là -10.000 ₫; cầu thủ thuộc đội thắng được miễn phí
              nước.
            </li>
          </ul>
        </section>
        <section v-if="!calculationInfoTournament.selfFunded">
          <h4 class="font-semibold text-gray-900">4. Chi phí cơ bản</h4>
          <div class="mt-2 space-y-1 rounded-lg bg-gray-50 p-3">
            <div class="flex justify-between gap-3">
              <span>Chi phí sân</span
              ><strong>{{
                formatMoney(getTournamentStadiumCost(calculationInfoTournament))
              }}</strong>
            </div>
            <div class="flex justify-between gap-3">
              <span>Chi phí phát sinh</span
              ><strong>{{
                formatMoney(
                  getTournamentAdditionalCostsTotal(calculationInfoTournament.id),
                )
              }}</strong>
            </div>
            <div
              v-if="getEstimateAdditionalCost(calculationInfoTournament.id) > 0"
              class="flex justify-between gap-3 text-purple-700"
            >
              <span>Tạm tính chi phí phát sinh</span
              ><strong
                >+{{
                  formatMoney(getEstimateAdditionalCost(calculationInfoTournament.id))
                }}</strong
              >
            </div>
            <div class="flex justify-between gap-3 text-green-700">
              <span>Trừ tiền tài trợ</span
              ><strong
                >-{{
                  formatMoney(getTournamentSponsorMoney(calculationInfoTournament))
                }}</strong
              >
            </div>
            <div
              v-if="getTournamentFundContribution(calculationInfoTournament) > 0"
              class="flex justify-between gap-3 text-indigo-700"
            >
              <span>Trừ phần trích quỹ</span
              ><strong
                >-{{
                  formatMoney(getTournamentFundContribution(calculationInfoTournament))
                }}</strong
              >
            </div>
            <div
              class="flex justify-between gap-3 border-t pt-2 font-semibold text-gray-900"
            >
              <span>Tổng cần chia tạm tính</span
              ><span>{{
                formatMoney(calculateDisplayEstimateNet(calculationInfoTournament.id))
              }}</span>
            </div>
          </div>
        </section>
        <section v-if="!calculationInfoTournament.selfFunded">
          <h4 class="font-semibold text-gray-900">5. Số tiền mỗi cầu thủ</h4>
          <p class="mt-1 leading-6">
            Tổng cần chia được chia cho số cầu thủ tham gia và làm tròn lên bội
            số 5.000 ₫.
          </p>
          <p
            v-if="getCostEstimateInfo(calculationInfoTournament.id).registered"
            class="mt-2 rounded-lg bg-primary-50 p-3 font-medium text-primary-800"
          >
            Tạm tính {{ getCostEstimateInfo(calculationInfoTournament.id).divisor }} cầu
            thủ:
            {{
              formatMoney(calculateDisplayEstimateCost(calculationInfoTournament.id))
            }}/người.
          </p>
          <p class="mt-2">
            Thủ môn (GK) được giảm 50% chi phí cơ bản, trừ khi admin/mod hủy ưu
            đãi này lúc kết thúc giải.
          </p>
        </section>
        <section v-if="!calculationInfoTournament.selfFunded">
          <h4 class="font-semibold text-gray-900">
            6. Điều chỉnh khi kết thúc giải
          </h4>
          <ul class="mt-2 space-y-1 leading-6">
            <li>
              • Ngôi sao hy vọng thắng: +20.000 ₫; Ngôi sao hy vọng thua: -10.000 ₫.
            </li>
            <li>• Cầu thủ đội thua: -10.000 ₫.</li>
            <li>• Người chọn nước: -10.000 ₫; đội thắng được miễn phí nước.</li>
            <li>
              • Cầu thủ đã điểm danh nhưng không lên sân bị phạt
              {{
                formatMoney(systemStore.currentSettings?.noShowPenalty ?? 0)
              }}. Nếu vì lý do bất khả kháng, cần nói trước trong group.
            </li>
            <li>
              • Giải chỉ có thể kết thúc khi xác định được đúng một đội thắng và
              đúng một đội thua; không thể có hai đội thắng hoặc hai đội thua.
            </li>
            <li>
              • Nếu hai đội đồng điểm sau trận, hai đội phải đá Penalty 3 quả để
              phân định thắng thua.
            </li>
            <li>
              • Nếu vẫn hòa sau 3 quả Penalty, hai đội oẳn tù tì để phân định
              thắng thua.
            </li>
          </ul>
        </section>
      </div>
      <div class="flex justify-end border-t p-4">
        <button
          type="button"
          class="btn-primary"
          @click="showTournamentCalculationInfoModal = false"
        >
          Đóng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showTournamentMoneyHistoryModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl"
    >
      <div class="flex items-center justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">
            Biến động tiền cầu thủ
          </h3>
          <p class="text-sm text-gray-500">
            {{
              selectedMoneyHistoryPlayer?.name ||
              selectedMoneyHistoryTournament?.name
            }}
          </p>
          <p v-if="selectedMoneyHistoryPlayer" class="text-xs text-gray-500">
            {{ selectedMoneyHistoryTournament?.name }}
          </p>
        </div>
        <button
          @click="showTournamentMoneyHistoryModal = false"
          class="text-2xl text-gray-400 hover:text-gray-700"
        >
          ×
        </button>
      </div>
      <div class="overflow-y-auto p-5">
        <div
          v-if="tournamentMoneyHistoryLoading"
          class="py-8 text-center text-gray-500"
        >
          Đang tải...
        </div>
        <div
          v-else-if="!tournamentMoneyHistory.length"
          class="py-8 text-center text-gray-500"
        >
          Chưa có lịch sử biến động tiền.
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="item in tournamentMoneyHistory"
            :key="item.id"
            class="rounded-lg border p-4"
            :class="
              isCurrentUserPlayer(item.player.id)
                ? 'border-red-500 bg-red-50'
                : 'border-gray-200'
            "
          >
            <div class="flex justify-between gap-3">
              <div class="min-w-0">
                <p class="font-normal text-gray-900">{{ item.player.name }}</p>
                <p class="text-xs text-gray-500">{{ item.description }}</p>
              </div>
              <span
                class="shrink-0 whitespace-nowrap font-semibold"
                :class="item.amount >= 0 ? 'text-green-600' : 'text-red-600'"
                >{{ item.amount >= 0 ? "+" : ""
                }}{{ item.amount.toLocaleString("vi-VN") }} ₫</span
              >
            </div>
            <div
              v-if="item.details?.length"
              class="mt-3 space-y-1 border-t pt-3 text-xs"
            >
              <div
                v-for="detail in item.details"
                :key="`${detail.description}-${detail.amount}`"
                class="flex justify-between gap-3 text-gray-600"
              >
                <span class="min-w-0">{{ detail.description }}</span
                ><span class="shrink-0 whitespace-nowrap text-gray-900"
                  >{{ detail.amount >= 0 ? "+" : ""
                  }}{{ detail.amount.toLocaleString("vi-VN") }} ₫</span
                >
              </div>
            </div>
            <div
              class="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-gray-500"
            >
              <span
                >Trước:
                <strong
                  >{{ item.balanceBefore.toLocaleString("vi-VN") }} ₫</strong
                ></span
              >
              <div class="flex items-center gap-2">
                <span
                  >Sau:
                  <strong
                    :class="
                      item.balanceAfter < 0 ? 'text-red-600' : 'text-gray-900'
                    "
                    >{{ item.balanceAfter.toLocaleString("vi-VN") }} ₫</strong
                  ></span
                ><button
                  v-if="
                    isCurrentUserPlayer(item.player.id) &&
                    (item.player.money ?? 0) < 0
                  "
                  type="button"
                  class="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700"
                  @click="openTournamentDebtTopUp(item)"
                >
                  Thanh toán
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="flex justify-end border-t p-4">
        <button
          @click="showTournamentMoneyHistoryModal = false"
          class="btn-primary"
        >
          Đóng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showTournamentDebtTopUpModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-gray-900/50 p-4"
  >
    <div
      class="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
    >
      <h2 class="text-lg font-semibold text-gray-900">Nạp tiền</h2>
      <p class="mb-4 mt-1 text-sm text-gray-500">
        Quét mã MoMo để nạp quỹ, sau đó chọn số tiền đã nạp. Yêu cầu sẽ chờ quản
        trị viên duyệt.
      </p>
      <img
        src="/quy-momo.jpg"
        alt="Mã QR MoMo nạp quỹ"
        class="mx-auto mb-5 w-full max-w-xs rounded-lg border border-gray-200"
      />
      <div class="grid grid-cols-2 gap-3">
        <button
          v-for="amount in tournamentDebtTopUpAmounts"
          :key="amount"
          type="button"
          class="rounded-lg border px-4 py-3 font-medium transition-colors"
          :class="
            selectedTournamentDebtTopUpAmount === amount
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
          "
          @click="selectedTournamentDebtTopUpAmount = amount"
        >
          {{ amount.toLocaleString("vi-VN") }} ₫
        </button>
      </div>
      <label for="tournament-top-up" class="form-label mt-5 block"
        >Hoặc nhập số tiền khác</label
      >
      <div class="mt-1 flex items-center gap-2">
        <button
          type="button"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 hover:bg-gray-200"
          @click="
            selectedTournamentDebtTopUpAmount = Math.max(
              0,
              selectedTournamentDebtTopUpAmount - 100000,
            )
          "
        >
          −
        </button>
        <div class="relative flex-1">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            >₫</span
          ><input
            id="tournament-top-up"
            v-model.number="selectedTournamentDebtTopUpAmount"
            type="number"
            min="0"
            class="form-input pl-8"
            placeholder="Nhập số tiền"
          />
        </div>
        <button
          type="button"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 hover:bg-primary-200"
          @click="selectedTournamentDebtTopUpAmount += 100000"
        >
          +
        </button>
      </div>
      <p class="mt-2 text-center text-xs text-gray-500">
        Đang nhập: {{ formatMoney(selectedTournamentDebtTopUpAmount) }}
      </p>
      <div class="mt-6 flex justify-end gap-3">
        <button
          type="button"
          class="btn-secondary"
          @click="showTournamentDebtTopUpModal = false"
        >
          Hủy</button
        ><button
          type="button"
          class="btn-primary"
          :disabled="tournamentDebtTopUpSubmitting"
          @click="submitTournamentDebtTopUp"
        >
          {{ tournamentDebtTopUpSubmitting ? "Đang gửi..." : "Xác nhận" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showFieldRegistrationModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
    >
      <h3 class="text-lg font-semibold text-gray-900">
        {{
          pendingSwapRequest
            ? `Xác nhận swap với ${pendingSwapRequest.requester.name}`
            : fieldRegistrationAddOnly
              ? "Thêm sân đăng ký"
              : "Chọn sân đăng ký"
        }}
      </h3>
      <p class="mt-1 text-sm text-gray-600">
        {{
          pendingSwapRequest
            ? "Chọn sân trước khi xác nhận thay thế cầu thủ."
            : fieldRegistrationAddOnly
              ? "Bạn chỉ có thể thêm sân chưa đăng ký sau thời gian chốt hủy."
              : fieldRegistrationPitchType === "FIELD_5"
                ? "Admin/Mod đã chọn Sân 5 cho giải đấu này."
                : fieldRegistrationPitchType === "FIELD_7"
                  ? "Admin/Mod đã chọn Sân 7 cho giải đấu này."
                  : "Bạn có thể đăng ký một hoặc cả hai sân."
        }}
      </p>
      <div
        class="mt-5 grid gap-3"
        :class="fieldRegistrationPitchType ? 'grid-cols-1' : 'grid-cols-2'"
      >
        <button
          v-if="fieldRegistrationPitchType !== 'FIELD_7'"
          type="button"
          :disabled="
            fieldRegistrationPitchType === 'FIELD_5' ||
            (fieldRegistrationAddOnly && fieldRegistrationExistingField5)
          "
          class="rounded-lg border-2 px-4 py-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          :class="
            registrationField5
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:border-primary-400'
          "
          @click="registrationField5 = !registrationField5"
        >
          Sân 5 {{ registrationField5 ? "✓" : "" }}
        </button>
        <button
          v-if="fieldRegistrationPitchType !== 'FIELD_5'"
          type="button"
          :disabled="
            fieldRegistrationPitchType === 'FIELD_7' ||
            (fieldRegistrationAddOnly && fieldRegistrationExistingField7)
          "
          class="rounded-lg border-2 px-4 py-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          :class="
            registrationField7
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:border-primary-400'
          "
          @click="registrationField7 = !registrationField7"
        >
          Sân 7 {{ registrationField7 ? "✓" : "" }}
        </button>
      </div>
      <p class="mt-3 text-center text-sm font-medium text-primary-700">
        Bạn đang chọn:
        {{
          registrationField5 && registrationField7
            ? "Sân 5 và Sân 7"
            : registrationField5
              ? "Sân 5"
              : registrationField7
                ? "Sân 7"
                : "chưa chọn sân"
        }}
      </p>
      <p
        v-if="!registrationField5 && !registrationField7"
        class="mt-3 text-sm text-red-600"
      >
        Vui lòng chọn ít nhất một sân.
      </p>
      <p
        v-if="
          isRegisteringWithPendingTopUp &&
          !pendingSwapRequest &&
          !fieldRegistrationAddOnly
        "
        class="mt-4 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-800"
      >
        Vui lòng kiểm tra chắc chắn bạn đã góp quỹ qua MoMo, nếu chưa góp thì
        khi BQT “hủy” tiền đang chờ duyệt, hệ thống sẽ xóa bạn khỏi danh sách
        đăng ký.
      </p>
      <div class="mt-6 flex justify-end gap-3">
        <button
          type="button"
          class="btn-secondary"
          @click="closeFieldRegistrationModal"
        >
          Hủy</button
        ><button
          type="button"
          class="btn-primary"
          :disabled="!canConfirmFieldRegistration"
          @click="confirmFieldRegistration"
        >
          {{ pendingSwapRequest ? "Xác nhận swap" : "Xác nhận" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showSwapModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl"
    >
      <div class="flex items-center justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Đăng ký hàng chờ</h3>
          <p class="mt-1 text-sm text-gray-500">
            Bạn sẽ vào hàng chờ thứ
            {{ getSwapWaitlistPosition(swapTournament?.id || "") }}.
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          @click="closeSwapModal"
        >
          ×
        </button>
      </div>
      <div class="min-h-0 overflow-y-auto p-5">
        <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Bạn sẽ vào hàng chờ thứ
          {{ getSwapWaitlistPosition(swapTournament?.id || "") }}, nếu đủ người
          hủy sẽ tự động vào danh sách.
        </p>
      </div>
      <div class="flex justify-end border-t p-4">
        <button type="button" class="btn-secondary" @click="closeSwapModal">
          Đóng
        </button>
      </div>
    </div>
  </div>

  <!-- Attendance Details Modal -->
  <div
    v-if="showAttendanceModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div
      class="bg-white rounded-lg shadow-xl max-w-5xl w-full mx-4 max-h-[85vh] overflow-hidden"
      @click.stop
    >
      <!-- Modal Header -->
      <div
        class="flex items-center justify-between p-6 border-b border-gray-200"
      >
        <h3 class="text-lg font-semibold text-gray-900">
          {{ attendanceModalTitle }}
        </h3>
        <button
          @click="closeAttendanceModal"
          class="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <!-- Modal Content -->
      <div class="p-6 overflow-y-auto max-h-[65vh]">
        <div class="mb-4">
          <label class="form-label">Tìm theo tên cầu thủ</label>
          <input
            v-model="attendancePlayerNameFilter"
            type="text"
            class="form-input mt-1"
            placeholder="Nhập tên cầu thủ..."
          />
        </div>
        <div class="mb-4">
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
            :class="
              attendanceSortByTier
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            "
            :aria-pressed="attendanceSortByTier"
            @click="attendanceSortByTier = !attendanceSortByTier"
          >
            Sắp xếp theo Tier {{ attendanceSortByTier ? "✓" : "" }}
          </button>
        </div>
        <div v-if="attendanceModalType === 'attending'" class="mb-4 flex gap-2">
          <button
            type="button"
            class="rounded-lg px-4 py-2 text-sm font-medium"
            :class="
              attendanceFieldTab === 'FIELD_7'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700'
            "
            @click="attendanceFieldTab = 'FIELD_7'"
          >
            Sân 7
          </button>
          <button
            type="button"
            class="rounded-lg px-4 py-2 text-sm font-medium"
            :class="
              attendanceFieldTab === 'FIELD_5'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700'
            "
            @click="attendanceFieldTab = 'FIELD_5'"
          >
            Sân 5
          </button>
        </div>
        <div v-if="attendanceModalType === 'pending'" class="mb-4">
          <p class="form-label">Lọc theo Tier</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
              :class="
                attendancePlayerTierFilter === null
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              "
              @click="attendancePlayerTierFilter = null"
            >
              Tất cả
            </button>
            <button
              v-for="tier in tierFilterOptions"
              :key="tier"
              type="button"
              class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
              :class="
                attendancePlayerTierFilter === tier
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              "
              @click="attendancePlayerTierFilter = tier"
            >
              Tier {{ tier }}
            </button>
          </div>
        </div>
        <div
          v-if="
            attendanceModalType === 'pending' &&
            authStore.hasAnyRole(['admin', 'mod']) &&
            !attendanceModalLoading &&
            getFilteredModalData().length
          "
          class="mb-4 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900"
        >
          <button
            type="button"
            class="flex items-center gap-2 font-medium hover:text-blue-700"
            :aria-pressed="areAllPendingPlayersSelected"
            @click="toggleAllPendingPlayers"
          >
            <span
              class="flex h-5 w-5 items-center justify-center rounded border transition-colors"
              :class="
                areAllPendingPlayersSelected
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-blue-300 bg-white'
              "
              >{{ areAllPendingPlayersSelected ? "✓" : "" }}</span
            >
            Chọn tất cả ({{ getFilteredModalData().length }})
          </button>
          <span>{{ selectedPendingPlayerIds.size }} đã chọn</span>
        </div>
        <!-- Loading State -->
        <div v-if="attendanceModalLoading" class="text-center py-8">
          <div
            class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"
          ></div>
          <p class="text-gray-600 mt-2">Đang tải cầu thủ...</p>
        </div>

        <!-- No Data State -->
        <div
          v-else-if="getFilteredModalData().length === 0"
          class="text-center py-8"
        >
          <p class="text-gray-600">
            Không có cầu thủ
            {{
              attendanceModalType === "pending"
                ? "chưa phản hồi"
                : attendanceModalType === "attending"
                  ? "tham gia"
                  : attendanceModalType === "not-attending"
                    ? "không tham gia"
                    : attendanceModalType === "water"
                      ? "uống nước"
                      : "chọn Ngôi sao hy vọng"
            }}
            giải đấu này.
          </p>
        </div>

        <!-- Player List -->
        <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div
            v-for="attendance in getFilteredModalData()"
            :key="attendance.id"
            class="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <!-- Player Avatar -->
            <div
              class="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center mr-4"
            >
              <img
                v-if="attendance.player.avatar"
                :src="attendance.player.avatar"
                :alt="attendance.player.name"
                class="w-12 h-12 rounded-full object-cover"
              />
              <span v-else class="text-gray-600 font-medium text-lg">
                {{ attendance.player.name.charAt(0).toUpperCase() }}
              </span>
            </div>

            <!-- Player Info -->
            <div class="flex-1">
              <!-- Player Name Row with Water Toggle Button -->
              <div class="flex items-center justify-between">
                <h4 class="font-semibold text-gray-900">
                  <!--
                    The name opens the shared player profile, matching the old
                    tournament list. It is a button so it is keyboard-reachable.
                  -->
                  <button
                    type="button"
                    class="text-left text-gray-900 underline-offset-2 hover:text-primary-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded"
                    :title="`Xem hồ sơ ${attendance.player.name}`"
                    @click="openAttendancePlayerProfile(attendance.player.id)"
                  >
                    {{ attendance.player.name }}
                  </button>
                </h4>

                <!-- Water Toggle Button (Admin/Mod only) - Shows same as water status -->
                <div
                  v-if="
                    attendanceModalType === 'attending' &&
                    authStore.hasAnyRole(['admin', 'mod'])
                  "
                  class="flex items-center"
                >
                  <button
                    v-if="!isSelfFundedTournament(attendanceModalTournamentId)"
                    @click="togglePlayerWater(attendance)"
                    :disabled="playerWaterLoading.has(attendance.player.id)"
                    class="text-xs px-2 py-1 rounded-full transition-colors"
                    :class="
                      attendance.withWater
                        ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    "
                    :title="
                      attendance.withWater
                        ? 'Nhấn để bỏ chọn nước'
                        : 'Nhấn để chọn nước'
                    "
                  >
                    <div
                      v-if="playerWaterLoading.has(attendance.player.id)"
                      class="flex items-center"
                    >
                      <div
                        class="animate-spin rounded-full h-3 w-3 border-b border-current mr-1"
                      ></div>
                      <span>Đang tải...</span>
                    </div>
                    <span v-else aria-hidden="true">{{
                      attendance.withWater ? "💧" : "🚫"
                    }}</span>
                  </button>
                  <button
                    v-if="
                      getTournamentById(attendance.tournamentId)?.status !==
                      'COMPLETED'
                    "
                    @click="cancelPlayerAttendance(attendance)"
                    :disabled="
                      playerAttendanceLoading.has(attendance.player.id)
                    "
                    :title="`Hủy ${attendanceFieldTab === 'FIELD_5' ? 'Sân 5' : 'Sân 7'}`"
                    class="ml-2 inline-flex h-7 w-7 items-center justify-center rounded text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <span
                      v-if="playerAttendanceLoading.has(attendance.player.id)"
                      class="animate-spin"
                      >◌</span
                    >
                    <span v-else aria-hidden="true">✕</span>
                  </button>
                  <button
                    v-if="hasTournamentStarted(attendance.tournamentId)"
                    @click="togglePlayerNotOnField(attendance)"
                    :disabled="
                      playerAttendanceLoading.has(attendance.player.id)
                    "
                    class="ml-2 rounded px-2 py-1 text-xs font-medium transition-colors disabled:opacity-50"
                    :class="
                      attendance.notOnField
                        ? 'bg-orange-600 text-white hover:bg-orange-700'
                        : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                    "
                    :title="
                      attendance.notOnField
                        ? 'Nhấn để xác nhận cầu thủ lên sân'
                        : 'Đánh dấu cầu thủ không lên sân'
                    "
                  >
                    {{
                      attendance.notOnField
                        ? "Không lên sân ✓"
                        : "Không lên sân"
                    }}
                  </button>
                </div>
              </div>

              <!-- Player Details Row -->
              <div class="mt-1 flex items-center justify-between gap-3">
                <span class="text-sm text-gray-600"
                  >{{ attendance.player.position
                  }}<template v-if="attendance.player.positionSecond"
                    >-{{ attendance.player.positionSecond }}</template
                  >
                  - Tier {{ attendance.player.tier
                  }}<template
                    v-if="
                      attendanceModalType === 'attending' && attendance.addedBy
                    "
                  >
                    - thêm bởi {{ attendance.addedBy.username }}</template
                  ></span
                >
                <span
                  v-if="
                    attendanceModalType === 'attending' &&
                    attendance.registeredAt
                  "
                  class="shrink-0 text-xs text-gray-500"
                  >{{ formatRegistrationTime(attendance.registeredAt) }}</span
                >
              </div>
              <p
                v-if="attendance.notOnField"
                class="mt-1 text-xs font-medium text-orange-700"
              >
                Không lên sân
              </p>
            </div>
            <button
              v-if="
                attendanceModalType === 'pending' &&
                authStore.hasAnyRole(['admin', 'mod'])
              "
              type="button"
              class="ml-3 flex h-7 w-7 shrink-0 items-center justify-center self-center rounded-full border text-sm font-bold transition-colors"
              :class="
                selectedPendingPlayerIds.has(attendance.player.id)
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-gray-300 bg-white text-transparent hover:border-blue-400'
              "
              :aria-label="`Chọn ${attendance.player.name}`"
              :aria-pressed="selectedPendingPlayerIds.has(attendance.player.id)"
              @click="togglePendingPlayer(attendance.player.id)"
            >
              ✓
            </button>
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div
        class="flex items-center justify-between border-t border-gray-200 bg-gray-50 p-6"
        :class="attendanceModalType === 'pending' ? 'flex-col' : ''"
      >
        <p
          v-if="attendanceModalType !== 'pending'"
          class="text-sm text-gray-600"
        >
          {{ getFilteredModalData().length }} cầu thủ
          {{
            attendanceModalType === "attending"
              ? "tham gia"
              : attendanceModalType === "not-attending"
                ? "không tham gia"
                : attendanceModalType === "water"
                  ? "uống nước"
                  : "chọn Ngôi sao hy vọng"
          }}
        </p>
        <div
          class="flex items-center gap-3"
          :class="
            attendanceModalType === 'pending'
              ? 'w-full flex-col sm:w-auto sm:flex-row'
              : ''
          "
        >
          <button
            v-if="
              attendanceModalType === 'pending' &&
              authStore.hasAnyRole(['admin', 'mod'])
            "
            @click="registerSelectedPlayers"
            :disabled="
              selectedPendingPlayerIds.size === 0 || batchAttendanceSaving
            "
            class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            :class="attendanceModalType === 'pending' ? 'w-full sm:w-auto' : ''"
          >
            {{
              batchAttendanceSaving
                ? "Đang đăng ký..."
                : `Đăng ký (${selectedPendingPlayerIds.size})`
            }}
          </button>
          <button
            @click="closeAttendanceModal"
            :disabled="batchAttendanceSaving"
            class="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
            :class="attendanceModalType === 'pending' ? 'w-full sm:w-auto' : ''"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  </div>

  <!--
    Player profile opened from the attendance list.
    Same panel as the "Hồ sơ cầu thủ của tôi" page and the Players list, so the
    content stays consistent everywhere.
  -->
  <div
    v-if="showPlayerProfileModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
      <div class="flex items-center justify-between border-b p-5">
        <div>
          <h2 class="text-lg font-semibold text-gray-900">Hồ sơ cầu thủ</h2>
          <p class="mt-1 text-sm text-gray-500">
            Thông tin, lịch sử tiền và các giải đấu đã tham gia.
          </p>
        </div>
        <button
          type="button"
          class="text-2xl leading-none text-gray-400 hover:text-gray-700"
          aria-label="Đóng hồ sơ cầu thủ"
          @click="closePlayerProfileModal"
        >
          ×
        </button>
      </div>
      <div class="min-h-0 overflow-y-auto p-5">
        <PlayerProfilePanel
          v-if="selectedProfilePlayerId"
          :player-id="selectedProfilePlayerId"
        />
      </div>
      <div class="flex justify-end border-t p-4">
        <button type="button" class="btn-primary" @click="closePlayerProfileModal">
          Đóng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showStadiumCostModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <form
      class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
      @submit.prevent="saveStadiumCost"
    >
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">
            Chỉnh sửa chi phí sân
          </h3>
          <p class="text-sm text-gray-500">{{ stadiumCostTournament?.name }}</p>
        </div>
        <button
          type="button"
          @click="closeStadiumCostModal"
          class="text-2xl text-gray-400 hover:text-gray-700"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <label class="form-label">Chọn chi phí sân</label>
        <div class="mt-3 grid grid-cols-2 gap-3">
          <button
            v-for="amount in stadiumCostOptions"
            :key="amount"
            type="button"
            @click="stadiumCostForm = amount"
            class="rounded-lg border px-4 py-3 font-medium transition-colors"
            :class="
              stadiumCostForm === amount
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            "
          >
            {{ amount.toLocaleString("vi-VN") }} ₫
          </button>
        </div>
        <label for="stadium-cost" class="form-label mt-5 block"
          >Hoặc nhập chi phí sân khác</label
        >
        <div class="mt-1 flex items-center gap-2">
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 transition-colors hover:bg-gray-200"
            title="Giảm 100.000 ₫"
            @click="
              stadiumCostForm = Math.max(0, (stadiumCostForm || 0) - 100000)
            "
          >
            −
          </button>
          <div class="relative flex-1">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              >₫</span
            ><input
              id="stadium-cost"
              v-model.number="stadiumCostForm"
              type="number"
              min="0"
              required
              class="form-input pl-8"
              placeholder="Nhập chi phí sân"
            />
          </div>
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 transition-colors hover:bg-primary-200"
            title="Tăng 100.000 ₫"
            @click="stadiumCostForm = (stadiumCostForm || 0) + 100000"
          >
            +
          </button>
        </div>
      </div>
      <p class="mt-2 text-center text-xs text-gray-500">
        Đang nhập: {{ formatMoney(stadiumCostForm) }}
      </p>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          @click="closeStadiumCostModal"
          class="btn-secondary"
        >
          Hủy</button
        ><button
          type="submit"
          :disabled="stadiumCostSaving"
          class="btn-primary disabled:opacity-50"
        >
          {{ stadiumCostSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </form>
  </div>

  <div
    v-if="showSponsorMoneyModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">
            Chỉnh sửa tiền tài trợ
          </h3>
          <p class="text-sm text-gray-500">
            {{ sponsorMoneyTournament?.name }}
          </p>
        </div>
        <button
          type="button"
          @click="closeSponsorMoneyModal"
          class="text-2xl text-gray-400 hover:text-gray-700"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="amount in sponsorMoneyOptions"
            :key="amount"
            type="button"
            @click="selectedSponsorMoney = amount"
            class="rounded-lg border-2 px-4 py-4 font-semibold transition-colors"
            :class="
              selectedSponsorMoney === amount
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:border-primary-400'
            "
          >
            {{ amount.toLocaleString("vi-VN") }} ₫
          </button>
        </div>
        <label for="sponsor-money" class="form-label mt-5 block"
          >Hoặc nhập số tiền khác</label
        >
        <div class="mt-1 flex items-center gap-2">
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 transition-colors hover:bg-gray-200"
            title="Giảm 100.000 ₫"
            @click="
              selectedSponsorMoney = Math.max(0, selectedSponsorMoney - 100000)
            "
          >
            −
          </button>
          <div class="relative flex-1">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              >₫</span
            ><input
              id="sponsor-money"
              v-model.number="selectedSponsorMoney"
              type="number"
              min="0"
              class="form-input pl-8"
              placeholder="Nhập tiền tài trợ"
            />
          </div>
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 transition-colors hover:bg-primary-200"
            title="Tăng 100.000 ₫"
            @click="selectedSponsorMoney += 100000"
          >
            +
          </button>
        </div>
      </div>
      <p class="mt-2 text-center text-xs text-gray-500">
        Đang nhập: {{ formatMoney(selectedSponsorMoney) }}
      </p>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          class="btn-secondary"
          @click="closeSponsorMoneyModal"
        >
          Hủy</button
        ><button
          type="button"
          class="btn-primary"
          :disabled="sponsorMoneySaving"
          @click="saveSponsorMoney"
        >
          {{ sponsorMoneySaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showTournamentTimeModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">
            Chỉnh sửa giờ thi đấu
          </h3>
          <p class="text-sm text-gray-500">{{ timeTournament?.name }}</p>
        </div>
        <button
          type="button"
          @click="closeTournamentTimeModal"
          class="text-2xl text-gray-400 hover:text-gray-700"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <p class="form-label mb-3">Chọn giờ bắt đầu</p>
        <div class="grid grid-cols-3 gap-3">
          <button
            v-for="time in tournamentTimeOptions"
            :key="time"
            type="button"
            @click="selectedTournamentTime = time"
            class="rounded-lg border px-3 py-3 font-medium transition-colors"
            :class="
              selectedTournamentTime === time
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            "
          >
            {{ time }}
          </button>
        </div>
        <label for="tournament-time" class="form-label mt-5 block"
          >Hoặc chọn giờ khác</label
        >
        <div class="mt-1 flex items-center gap-2">
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 hover:bg-gray-200"
            title="Giảm 30 phút"
            @click="adjustTournamentTime(-30)"
          >
            −</button
          ><input
            id="tournament-time"
            v-model="selectedTournamentTime"
            type="time"
            step="1800"
            class="form-input flex-1 text-center"
          /><button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 hover:bg-primary-200"
            title="Tăng 30 phút"
            @click="adjustTournamentTime(30)"
          >
            +
          </button>
        </div>
        <p class="form-label mb-3 mt-5">Thời gian thi đấu</p>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="option in tournamentDurationOptions"
            :key="option.value"
            type="button"
            class="rounded-lg border px-3 py-3 font-medium transition-colors"
            :class="
              selectedTournamentDuration === option.value
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            "
            @click="selectedTournamentDuration = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          @click="closeTournamentTimeModal"
          class="btn-secondary"
        >
          Hủy</button
        ><button
          type="button"
          @click="saveTournamentTime"
          :disabled="tournamentTimeSaving"
          class="btn-primary disabled:opacity-50"
        >
          {{ tournamentTimeSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showLeagueTeamPlayersModal && leagueTeamPlayersModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">
            Cầu thủ {{ leagueTeamPlayersModal?.teamName }}
          </h3>
          <p class="text-sm text-gray-500">
            ⚽ Bàn thắng · 🟨 Thẻ vàng · 🟥 Thẻ đỏ
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          @click="closeLeagueTeamPlayersModal"
        >
          ×
        </button>
      </div>
      <div
        v-if="
          leagueMatchLoadingIds.has(leagueTeamPlayersModal?.match?.id || '')
        "
        class="py-8 text-center text-sm text-gray-500"
      >
        Đang tải cầu thủ...
      </div>
      <div v-else class="space-y-2 py-4">
        <div
          v-for="player in leagueModalTeamPlayers"
          :key="player.id"
          class="flex items-center justify-between rounded-lg border bg-gray-50 p-3"
        >
          <span class="min-w-0 truncate font-medium text-gray-900">{{
            player.name
          }}</span>
          <div class="ml-3 flex shrink-0 items-center gap-2">
            <span
              v-if="
                leaguePlayerGoalCount(
                  leagueTeamPlayersModal.match.id,
                  player.id,
                )
              "
              class="text-sm font-bold text-green-700"
              >{{
                leaguePlayerGoalCount(
                  leagueTeamPlayersModal.match.id,
                  player.id,
                )
              }}</span
            ><button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-lg hover:bg-green-200"
              title="Thêm bàn thắng"
              @click="
                addLeaguePlayerGoal(
                  leagueTeamPlayersModal.match,
                  player,
                  leagueTeamPlayersModal.side,
                )
              "
            >
              ⚽</button
            ><button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-full text-lg"
              :class="
                isLeaguePlayerCardActive(
                  leagueTeamPlayersModal.match.id,
                  player.id,
                  'YELLOW_CARD',
                )
                  ? 'bg-yellow-400 ring-2 ring-yellow-600'
                  : 'bg-yellow-100 hover:bg-yellow-200'
              "
              title="Thẻ vàng"
              @click="
                toggleLeaguePlayerCard(
                  leagueTeamPlayersModal.match,
                  player,
                  leagueTeamPlayersModal.side,
                  'YELLOW_CARD',
                )
              "
            >
              🟨</button
            ><button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-full text-lg"
              :class="
                isLeaguePlayerCardActive(
                  leagueTeamPlayersModal.match.id,
                  player.id,
                  'RED_CARD',
                )
                  ? 'bg-red-500 ring-2 ring-red-700'
                  : 'bg-red-100 hover:bg-red-200'
              "
              title="Thẻ đỏ"
              @click="
                toggleLeaguePlayerCard(
                  leagueTeamPlayersModal.match,
                  player,
                  leagueTeamPlayersModal.side,
                  'RED_CARD',
                )
              "
            >
              🟥
            </button>
          </div>
        </div>
      </div>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          class="btn-secondary"
          @click="closeLeagueTeamPlayersModal"
        >
          Đóng</button
        ><button
          type="button"
          class="btn-primary disabled:opacity-50"
          :disabled="!hasLeaguePlayerActionChanges || leaguePlayerActionsSaving"
          @click="saveLeaguePlayerActions"
        >
          {{ leaguePlayerActionsSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showLeagueMatchStatusModal"
    class="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
  >
    <div class="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <h3 class="text-lg font-semibold text-gray-900">Trạng thái trận đấu</h3>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          @click="closeLeagueMatchStatusModal"
        >
          ×
        </button>
      </div>
      <div class="grid grid-cols-3 gap-3 py-5">
        <button
          v-for="status in leagueMatchStatusOptions"
          :key="status"
          type="button"
          class="rounded-lg border px-2 py-3 text-xs font-semibold transition-colors"
          :class="
            selectedLeagueMatchStatus === status
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
          "
          @click="selectedLeagueMatchStatus = status"
        >
          {{ status }}
        </button>
      </div>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          class="btn-secondary"
          @click="closeLeagueMatchStatusModal"
        >
          Hủy</button
        ><button
          type="button"
          class="btn-primary disabled:opacity-50"
          :disabled="leagueMatchStatusSaving"
          @click="saveLeagueMatchStatus"
        >
          {{ leagueMatchStatusSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showLeagueMatchTimeModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">
            Chỉnh sửa giờ thi đấu
          </h3>
          <p class="text-sm text-gray-500">
            {{
              leagueMatchTimeMatch
                ? `${displayTeamName(leagueMatchTimeMatch.homeTeam.name)} vs ${displayTeamName(leagueMatchTimeMatch.awayTeam.name)}`
                : ""
            }}
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          @click="closeLeagueMatchTimeModal"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <p class="form-label mb-3">Chọn giờ bắt đầu</p>
        <div class="grid grid-cols-3 gap-3">
          <button
            v-for="time in tournamentTimeOptions"
            :key="time"
            type="button"
            class="rounded-lg border px-3 py-3 font-medium transition-colors"
            :class="
              selectedLeagueMatchTime === time
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            "
            @click="selectedLeagueMatchTime = time"
          >
            {{ time }}
          </button>
        </div>
        <label class="form-label mt-5 block">Hoặc chọn giờ khác</label>
        <div class="mt-1 flex items-center gap-2">
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 hover:bg-gray-200"
            @click="adjustLeagueMatchTime(-10)"
          >
            −</button
          ><input
            v-model="selectedLeagueMatchTime"
            type="time"
            step="600"
            class="form-input flex-1 text-center"
          /><button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 hover:bg-primary-200"
            @click="adjustLeagueMatchTime(10)"
          >
            +
          </button>
        </div>
        <p class="form-label mb-3 mt-5">Thời gian thi đấu</p>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="option in leagueMatchDurationOptions"
            :key="option.value"
            type="button"
            class="rounded-lg border px-3 py-3 font-medium transition-colors"
            :class="
              selectedLeagueMatchDuration === option.value
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            "
            @click="selectedLeagueMatchDuration = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          class="btn-secondary"
          @click="closeLeagueMatchTimeModal"
        >
          Hủy</button
        ><button
          type="button"
          class="btn-primary disabled:opacity-50"
          :disabled="leagueMatchTimeSaving"
          @click="saveLeagueMatchTime"
        >
          {{ leagueMatchTimeSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showCancellationDeadlineModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Chốt hủy tham gia</h3>
          <p class="text-sm text-gray-500">
            {{ cancellationDeadlineTournament?.name }}
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          @click="closeCancellationDeadlineModal"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <label for="cancellation-deadline" class="form-label block"
          >Chọn ngày giờ chốt hủy</label
        ><input
          id="cancellation-deadline"
          v-model="selectedCancellationDeadline"
          type="datetime-local"
          class="form-input mt-1"
          :min="cancellationDeadlineMin"
          :max="cancellationDeadlineMax"
        />
        <p class="mt-2 text-xs text-gray-500">
          Chỉ có thể chọn từ thời điểm hiện tại đến trước giờ diễn ra giải đấu.
        </p>
      </div>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          class="btn-secondary"
          :disabled="cancellationDeadlineSaving"
          @click="closeCancellationDeadlineModal"
        >
          Hủy</button
        ><button
          type="button"
          class="btn-primary"
          :disabled="
            cancellationDeadlineSaving || !selectedCancellationDeadline
          "
          @click="saveCancellationDeadline"
        >
          {{ cancellationDeadlineSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showFundContributionModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <form
      class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
      @submit.prevent="saveFundContribution"
    >
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Trích quỹ</h3>
          <p class="text-sm text-gray-500">
            {{ fundContributionTournament?.name }}
          </p>
        </div>
        <button
          type="button"
          @click="closeFundContributionModal"
          class="text-2xl text-gray-400 hover:text-gray-700"
        >
          ×
        </button>
      </div>
      <div class="py-5">
        <p class="form-label mb-3">Chọn số tiền trích quỹ</p>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="amount in fundContributionOptions"
            :key="amount"
            type="button"
            @click="fundContributionForm = amount"
            class="rounded-lg border px-4 py-3 font-medium transition-colors"
            :class="
              fundContributionForm === amount
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
            "
          >
            {{ amount.toLocaleString("vi-VN") }} ₫
          </button>
        </div>
        <label for="fund-contribution" class="form-label mt-5 block"
          >Hoặc nhập số tiền khác</label
        >
        <div class="mt-1 flex items-center gap-2">
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 transition-colors hover:bg-gray-200"
            title="Giảm 100.000 ₫"
            @click="
              fundContributionForm = Math.max(
                0,
                (fundContributionForm || 0) - 100000,
              )
            "
          >
            −
          </button>
          <div class="relative flex-1">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              >₫</span
            ><input
              id="fund-contribution"
              v-model.number="fundContributionForm"
              type="number"
              min="0"
              required
              class="form-input pl-8"
              placeholder="Nhập số tiền trích quỹ"
            />
          </div>
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 transition-colors hover:bg-primary-200"
            title="Tăng 100.000 ₫"
            @click="fundContributionForm = (fundContributionForm || 0) + 100000"
          >
            +
          </button>
        </div>
      </div>
      <div class="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          @click="closeFundContributionModal"
          class="btn-secondary"
        >
          Hủy</button
        ><button
          type="submit"
          :disabled="fundContributionSaving"
          class="btn-primary disabled:opacity-50"
        >
          {{ fundContributionSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </form>
  </div>

  <div
    v-if="showPitchTypeModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <h3 class="text-lg font-semibold">Chọn sân</h3>
      <p class="mt-2 text-sm text-primary-700">
        Đang chọn:
        <strong>{{
          selectedPitchType === "FIELD_5" ? "Sân 5" : "Sân 7"
        }}</strong>
      </p>
      <div class="mt-5 grid grid-cols-2 gap-3">
        <button
          v-for="field in [
            { value: 'FIELD_5', label: 'Sân 5' },
            { value: 'FIELD_7', label: 'Sân 7' },
          ]"
          :key="field.value"
          class="rounded-lg border-2 px-4 py-4 font-semibold"
          :class="
            selectedPitchType === field.value
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200'
          "
          @click="selectedPitchType = field.value as 'FIELD_5' | 'FIELD_7'"
        >
          {{ field.label }}
        </button>
      </div>
      <div class="mt-6 flex justify-end gap-3">
        <button class="btn-secondary" @click="showPitchTypeModal = false">
          Hủy</button
        ><button class="btn-primary" @click="savePitchType">Lưu</button>
      </div>
    </div>
  </div>

  <div
    v-if="showMaxAttendanceModal"
    class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-center justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Số lượng cầu thủ</h3>
          <p class="text-sm text-gray-500">
            {{ maxAttendanceTournament?.name }}
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400"
          @click="closeMaxAttendanceModal"
        >
          ×
        </button>
      </div>
      <p class="mt-4 text-sm text-gray-600">
        Chọn số lượng tối đa có thể điểm danh. Không chọn là không giới hạn.
      </p>
      <div class="mt-4 grid grid-cols-2 gap-3">
        <button
          v-for="amount in maxAttendanceOptions"
          :key="amount"
          type="button"
          @click="
            selectedMaxAttendance =
              selectedMaxAttendance === amount ? null : amount
          "
          class="rounded-lg border-2 px-4 py-4 font-semibold"
          :class="
            selectedMaxAttendance === amount
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:border-primary-400'
          "
        >
          {{ amount }}{{ selectedMaxAttendance === amount ? " ✓" : "" }}
        </button>
      </div>
      <label for="max-attendance" class="form-label mt-5 block"
        >Hoặc nhập số lượng khác</label
      >
      <div class="mt-1 flex items-center gap-2">
        <button
          type="button"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-semibold text-gray-700 hover:bg-gray-200"
          @click="
            selectedMaxAttendance = Math.max(
              1,
              (selectedMaxAttendance || 1) - 1,
            )
          "
        >
          −</button
        ><input
          id="max-attendance"
          v-model.number="selectedMaxAttendance"
          type="number"
          min="1"
          step="1"
          class="form-input flex-1 text-center"
          placeholder="Nhập số lượng"
        /><button
          type="button"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-semibold text-primary-700 hover:bg-primary-200"
          @click="selectedMaxAttendance = (selectedMaxAttendance || 0) + 1"
        >
          +
        </button>
      </div>
      <button
        v-if="selectedMaxAttendance !== null"
        type="button"
        class="mt-3 text-sm font-medium text-primary-600 hover:underline"
        @click="selectedMaxAttendance = null"
      >
        Bỏ giới hạn
      </button>
      <div class="mt-6 flex justify-end gap-3 border-t pt-4">
        <button class="btn-secondary" @click="closeMaxAttendanceModal">
          Hủy</button
        ><button
          class="btn-primary"
          :disabled="maxAttendanceSaving"
          @click="saveMaxAttendance"
        >
          {{ maxAttendanceSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <!-- Additional Cost Modal -->
  <div
    v-if="showAdditionalCostModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-gray-600 bg-opacity-50 p-4"
  >
    <div class="bg-white rounded-lg p-6 w-full max-w-md">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-semibold">Chi phí phát sinh</h2>
        <button
          @click="closeAdditionalCostModal"
          class="text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>
      </div>

      <!-- Add/Edit Cost Form -->
      <form
        v-if="selectedTournamentForCosts?.status !== 'COMPLETED'"
        @submit.prevent="saveAdditionalCost"
        class="space-y-4 mb-6"
      >
        <div>
          <label class="form-label">Mô tả</label>
          <input
            v-model="additionalCostForm.description"
            type="text"
            required
            minlength="3"
            maxlength="100"
            class="form-input"
            :class="{
              'border-red-500':
                additionalCostForm.description.length > 0 &&
                additionalCostForm.description.length < 3,
            }"
            placeholder="Enter cost description (min 3 characters)"
          />
          <p
            v-if="
              additionalCostForm.description.length > 0 &&
              additionalCostForm.description.length < 3
            "
            class="text-red-500 text-xs mt-1"
          >
            Mô tả phải có ít nhất 3 ký tự
          </p>
        </div>

        <div>
          <label class="form-label">Số tiền</label>
          <input
            v-model.number="additionalCostForm.amount"
            type="number"
            required
            min="0.01"
            max="999999"
            step="0.01"
            class="form-input"
            :class="{
              'border-red-500':
                additionalCostForm.amount !== null &&
                (additionalCostForm.amount <= 0 ||
                  isNaN(additionalCostForm.amount)),
            }"
            placeholder="Enter amount (must be greater than 0)"
          />
          <p
            v-if="
              additionalCostForm.amount !== null &&
              (additionalCostForm.amount <= 0 ||
                isNaN(additionalCostForm.amount))
            "
            class="text-red-500 text-xs mt-1"
          >
            Số tiền phải là số hợp lệ lớn hơn 0
          </p>
        </div>

        <button
          type="submit"
          :disabled="additionalCostLoading || !isFormValid"
          class="btn-primary w-full"
          :class="{
            'opacity-50 cursor-not-allowed':
              additionalCostLoading || !isFormValid,
          }"
        >
          {{
            additionalCostLoading
              ? editingCostId
                ? "Đang cập nhật..."
                : "Đang thêm..."
              : editingCostId
                ? "Cập nhật chi phí"
                : "Thêm chi phí"
          }}
        </button>
        <button
          v-if="editingCostId"
          type="button"
          @click="cancelEdit"
          class="btn-secondary w-full mt-2"
        >
          Hủy chỉnh sửa
        </button>
      </form>

      <!-- Additional Costs List -->
      <div>
        <h3 class="font-medium text-gray-900 mb-3">
          Chi phí phát sinh hiện tại
        </h3>
        <div
          v-if="currentAdditionalCosts.length === 0"
          class="text-gray-500 text-sm"
        >
          Chưa có chi phí phát sinh
        </div>
        <div v-else class="space-y-2">
          <div
            v-for="cost in currentAdditionalCosts"
            :key="cost.id"
            class="flex justify-between items-center p-3 bg-gray-50 rounded"
          >
            <div>
              <div class="font-medium">{{ cost.description }}</div>
              <div class="text-sm text-gray-500">
                {{ cost.amount.toLocaleString("vi-VN") }} ₫
              </div>
            </div>
            <div
              v-if="selectedTournamentForCosts?.status !== 'COMPLETED'"
              class="flex space-x-2"
            >
              <button
                @click="editAdditionalCost(cost)"
                class="text-blue-600 hover:text-blue-800 text-sm"
                title="Edit Cost"
              >
                Edit
              </button>
              <button
                @click="deleteAdditionalCost(cost.id)"
                class="text-red-600 hover:text-red-800 text-sm"
                title="Xóa chi phí"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>

        <!-- Total -->
        <div
          v-if="currentAdditionalCosts.length > 0"
          class="mt-4 pt-4 border-t"
        >
          <div class="flex justify-between font-semibold">
            <span>Tổng chi phí phát sinh:</span>
            <span>{{ totalAdditionalCosts.toLocaleString("vi-VN") }} ₫</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Tournament Score Modal -->
  <div
    v-if="showScoresModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div
      class="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      @click.stop
    >
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Điểm số giải đấu</h3>

      <!-- Team scores -->
      <div
        v-if="
          scoresTournamentId &&
          getTournamentTeams(
            weeklyTournaments.find((t) => t.id === scoresTournamentId) ||
              ({} as Tournament),
          ).length > 0
        "
        class="mb-6"
      >
        <p class="hidden sm:block text-gray-600 mb-4">
          Cập nhật điểm số của các đội trong giải đấu đang diễn ra.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="team in getTournamentTeams(
              weeklyTournaments.find((t) => t.id === scoresTournamentId) ||
                ({} as Tournament),
            )"
            :key="team.id"
            class="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow"
            :class="getTeamCardClass(team.name)"
          >
            <!-- Team Header -->
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center">
                <div
                  class="w-10 h-10 rounded-full flex items-center justify-center mr-3"
                  :class="getTeamNumberClass(team.name)"
                >
                  <span class="text-white font-bold text-lg">{{
                    getTeamNumber(team.name)
                  }}</span>
                </div>
                <div>
                  <h5 class="font-semibold text-gray-900">
                    {{ displayTeamName(team.name) }}
                    <span
                      class="text-sm font-medium"
                      :class="getTeamTextClass(team.name)"
                      >- {{ getTeamJerseyLabel(team.name) }}</span
                    >
                  </h5>
                  <p class="text-sm text-gray-600">
                    {{ team.players?.length || 0 }} cầu thủ
                  </p>
                </div>
              </div>
              <span class="text-lg font-bold text-blue-600 flex items-center">
                ⚽: {{ getTeamScore(team.id) }}
              </span>
            </div>

            <!-- Score Controls -->
            <div
              class="flex items-center justify-center space-x-4 mt-4 p-3 bg-gray-50 rounded-lg"
            >
              <button
                @click="decreaseScore(team.id)"
                class="w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                :disabled="getTeamScore(team.id) <= 0"
              >
                <svg
                  class="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M20 12H4"
                  />
                </svg>
              </button>

              <div class="text-center">
                <div class="text-3xl font-bold text-gray-900">
                  {{ getTeamScore(team.id) }}
                </div>
              </div>

              <button
                @click="increaseScore(team.id)"
                class="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center hover:bg-green-600 transition-colors"
              >
                <svg
                  class="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- No teams message -->
      <div v-else class="mb-6">
        <p class="text-gray-600">Không tìm thấy đội nào trong giải đấu này.</p>
      </div>

      <div class="flex justify-end space-x-3">
        <button
          @click="
            showScoresModal = false;
            scoresTournamentId = null;
          "
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          Đóng
        </button>
        <button
          @click="saveScores"
          class="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
        >
          Lưu điểm số
        </button>
      </div>
    </div>
  </div>

  <!-- End Tournament Modal -->
  <div
    v-if="showEndTournamentModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div
      class="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      @click.stop
    >
      <h3 class="text-lg font-semibold text-gray-900 mb-4">
        Kết thúc giải đấu
      </h3>

      <!-- Tournament teams showing auto-selected winner and loser -->
      <div
        v-if="
          endTournamentId &&
          getTournamentTeams(
            weeklyTournaments.find((t) => t.id === endTournamentId) ||
              ({} as Tournament),
          ).length > 0
        "
        class="mb-6"
      >
        <p class="text-gray-600 mb-4">
          Giải đấu sẽ được kết thúc với kết quả sau, dựa trên điểm số của các
          đội:
        </p>

        <div class="space-y-4 mb-6">
          <!-- Winner Team -->
          <div
            v-if="selectedWinningTeam"
            class="bg-green-50 border border-green-200 rounded-lg p-4"
          >
            <div class="flex items-center justify-between">
              <div class="flex-1">
                <h4 class="font-semibold text-green-800">
                  🏆 Đội thắng: {{ displayTeamName(selectedWinningTeam.name) }}
                </h4>
              </div>
              <div class="text-right">
                <span class="text-lg font-bold text-green-700"
                  >{{ getTournamentById(endTournamentId)?.format === 'LEAGUE' ? 'Điểm:' : '⚽:' }} {{ getTournamentById(endTournamentId)?.format === 'LEAGUE' ? (selectedWinningTeam.stats?.points || 0) : (selectedWinningTeam.score || 0) }}</span
                >
              </div>
            </div>
          </div>

          <!-- Loser Team -->
          <div
            v-if="selectedLosingTeam"
            class="bg-red-50 border border-red-200 rounded-lg p-4"
          >
            <div class="flex items-center justify-between">
              <div class="flex-1">
                <h4 class="font-semibold text-red-800">
                  😔 Đội thua: {{ displayTeamName(selectedLosingTeam.name) }}
                </h4>
              </div>
              <div class="text-right">
                <span class="text-lg font-bold text-red-700"
                  >{{ getTournamentById(endTournamentId)?.format === 'LEAGUE' ? 'Điểm:' : '⚽:' }} {{ getTournamentById(endTournamentId)?.format === 'LEAGUE' ? (selectedLosingTeam.stats?.points || 0) : (selectedLosingTeam.score || 0) }}</span
                >
              </div>
            </div>
          </div>
        </div>

        <div v-if="getTournamentById(endTournamentId)?.format === 'LEAGUE'" class="mb-6 rounded-lg border border-primary-200 bg-white p-4">
          <h5 class="mb-3 font-semibold text-primary-800">🏆 Bảng xếp hạng</h5>
          <div class="overflow-x-auto"><table class="w-full min-w-[420px] text-xs"><thead class="border-b text-left text-gray-500"><tr><th class="p-2">#</th><th class="p-2">Team</th><th class="p-2 text-center">Điểm</th><th class="p-2 text-center">W</th><th class="p-2 text-center">D</th><th class="p-2 text-center">L</th><th class="p-2 text-center">M</th><th class="p-2 text-center">+/-</th><th class="p-2 text-center">Diff</th></tr></thead><tbody><tr v-for="(team, index) in leagueStandings(getTournamentById(endTournamentId)!)" :key="team.id" class="border-b last:border-0"><td class="p-2">{{ index + 1 }}</td><td class="p-2 font-medium">{{ displayTeamName(team.name) }}</td><td class="p-2 text-center font-bold text-primary-700">{{ team.stats.points }}</td><td class="p-2 text-center">{{ team.stats.wins }}</td><td class="p-2 text-center">{{ team.stats.draws }}</td><td class="p-2 text-center">{{ team.stats.losses }}</td><td class="p-2 text-center">{{ team.stats.gamesPlayed }}</td><td class="p-2 text-center">{{ team.stats.goalsFor }}/{{ team.stats.goalsAgainst }}</td><td class="p-2 text-center">{{ team.stats.goalsFor - team.stats.goalsAgainst }}</td></tr></tbody></table></div>
        </div>

        <!-- Money Calculation Info -->
        <div
          class="bg-primary-50 border border-primary-200 rounded-lg p-4 mb-4"
        >
          <h5 class="font-semibold text-primary-800 mb-2">
            💰 Cách tính tiền:
          </h5>
          <ul class="text-xs text-primary-700 space-y-1">
            <li v-if="getTournamentById(endTournamentId)?.selfFunded">
              • Giải tự túc: không có biến động tiền cầu thủ.
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded">
              • Chi phí giải đấu mỗi cầu thủ: -{{
                calculateCostPerPlayer(endTournamentId).toLocaleString("vi-VN")
              }}
              ₫
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded">
              • GK được giảm 50% chi phí giải đấu
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded && getTournamentById(endTournamentId)?.format !== 'LEAGUE'">
              • Ngôi sao hy vọng thắng: +20.000 ₫
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded && getTournamentById(endTournamentId)?.format !== 'LEAGUE'">
              • Ngôi sao hy vọng thua: -10.000 ₫
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded">
              • Cầu thủ đội thua: -10.000 ₫
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded && getTournamentById(endTournamentId)?.format !== 'LEAGUE'">
              • Battle: cầu thủ của đội điểm cao hơn +10.000 ₫, cầu thủ của đội
              điểm thấp hơn -10.000 ₫
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded && getTournamentById(endTournamentId)?.format !== 'LEAGUE'">
              • Chi phí nước: -10.000 ₫
            </li>
            <li v-if="!getTournamentById(endTournamentId)?.selfFunded && getTournamentById(endTournamentId)?.format !== 'LEAGUE'">
              • Đội thắng được miễn phí nước
            </li>
            <li
              v-if="
                !getTournamentById(endTournamentId)?.selfFunded &&
                (systemStore.currentSettings?.noShowPenalty ?? 0) > 0
              "
            >
              • Không lên sân: -{{
                (
                  systemStore.currentSettings?.noShowPenalty ?? 0
                ).toLocaleString("vi-VN")
              }}
              ₫
            </li>
          </ul>
        </div>

        <!-- Preview Change Block -->
        <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
          <h5 class="font-semibold text-gray-800 mb-2">
            🔎 Xem trước biến động tiền
          </h5>
          <div
            v-for="team in getTournamentTeams(
              weeklyTournaments.find((t) => t.id === endTournamentId) ||
                ({} as Tournament),
            )"
            :key="team.id"
            class="mb-4"
          >
            <div
              class="font-semibold mb-2"
              :class="getTeamTextClass(team.name)"
            >
              {{ displayTeamName(team.name) }} -
              {{ getTeamJerseyLabel(team.name) }}
            </div>
            <div
              v-for="player in team.players.filter(
                (p: any) =>
                  endTournamentId &&
                  getAttendanceStatus(endTournamentId, p.id) === 'ATTEND',
              )"
              :key="player.id"
              class="bg-white rounded-lg p-3 mb-2 border border-gray-100"
            >
              <!-- Player Header -->
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center">
                  <div
                    class="w-6 h-6 shrink-0 overflow-hidden bg-gray-300 rounded-full flex items-center justify-center mr-2 text-xs font-medium"
                  >
                    <img
                      v-if="player.avatar"
                      :src="player.avatar"
                      :alt="player.name"
                      class="h-full w-full object-cover"
                    />
                    <span v-else>{{
                      player.name.charAt(0).toUpperCase()
                    }}</span>
                  </div>
                  <span class="font-medium text-gray-900">{{
                    player.name
                  }}</span>
                  <span class="ml-2 text-xs text-gray-500">{{
                    player.position
                  }}</span>
                  <span class="ml-2 text-xs text-gray-500"
                    >T{{ player.tier }}</span
                  >
                  <button
                    v-if="isGoalkeeper(player.position)"
                    @click="toggleGkTournamentDiscount(player.id)"
                    class="ml-2 text-xs px-2 py-1 rounded"
                    :class="
                      isGkTournamentDiscountCancelled(player.id)
                        ? 'bg-gray-200 text-gray-700'
                        : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                    "
                  >
                    {{
                      isGkTournamentDiscountCancelled(player.id)
                        ? "Áp dụng giảm 50%"
                        : "Hủy giảm 50%"
                    }}
                  </button>
                </div>
              </div>

              <!-- Detailed Changes -->
              <div v-if="endTournamentId" class="ml-8 space-y-1">
                <div
                  v-for="change in getDetailedMoneyChange(
                    endTournamentId,
                    team,
                    player,
                  ).changes"
                  :key="change.type"
                  class="flex justify-between items-center gap-3 text-xs"
                >
                  <span class="min-w-0 text-gray-600"
                    >{{ change.description }}:</span
                  >
                  <span
                    class="shrink-0 whitespace-nowrap font-medium text-gray-900"
                  >
                    {{ change.amount >= 0 ? "+" : ""
                    }}{{ change.amount.toLocaleString("vi-VN") }} ₫
                  </span>
                </div>
                <div class="flex justify-between items-center gap-3 text-xs">
                  <span>Tổng thay đổi: </span>
                  <span
                    class="shrink-0 whitespace-nowrap"
                    :class="
                      endTournamentId &&
                      getDetailedMoneyChange(endTournamentId, team, player)
                        .total >= 0
                        ? 'text-green-600'
                        : 'text-red-600'
                    "
                    >{{
                      endTournamentId &&
                      getDetailedMoneyChange(endTournamentId, team, player)
                        .total >= 0
                        ? "+"
                        : ""
                    }}{{
                      endTournamentId
                        ? getDetailedMoneyChange(
                            endTournamentId,
                            team,
                            player,
                          ).total.toLocaleString("vi-VN")
                        : "0"
                    }}
                    ₫</span
                  >
                </div>
                <div class="flex justify-between items-center gap-3 text-xs">
                  <span>Hiện tại: </span>
                  <span class="shrink-0 whitespace-nowrap"
                    >{{ (player.money || 0).toLocaleString("vi-VN") }} ₫</span
                  >
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- No teams message -->
      <div v-else class="mb-6">
        <p class="text-gray-600">
          Are you sure you want to end this tournament? This will mark it as
          COMPLETED and cannot be undone.
        </p>
      </div>

      <div class="flex justify-end space-x-3">
        <button
          @click="
            showEndTournamentModal = false;
            selectedWinningTeam = null;
            selectedLosingTeam = null;
          "
          :disabled="endTournamentSaving"
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          Hủy
        </button>
        <button
          @click="confirmEndTournament"
          :disabled="endTournamentSaving"
          class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ endTournamentSaving ? "Đang lưu..." : "Kết thúc giải đấu" }}
        </button>
      </div>
    </div>
  </div>

  <!-- Delete Tournament Confirmation Modal -->
  <div
    v-if="showDeleteTournamentModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div class="bg-white rounded-lg p-6 max-w-lg w-full" @click.stop>
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Xóa giải đấu</h3>
      <div class="text-gray-600 mb-6">
        <p class="mb-3">
          Xác nhận xóa <strong>"{{ deleteTournamentData?.name }}"</strong>?
        </p>
        <div class="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          Giải đấu sẽ được chuyển sang trạng thái <strong>DELETED</strong>, vẫn
          hiển thị ở Giải đấu cũ và không được tính tiền.
        </div>
        <label
          class="mt-4 block text-sm font-medium text-gray-700"
          for="delete-tournament-reason"
          >Lý do <span class="text-red-600">*</span></label
        >
        <textarea
          id="delete-tournament-reason"
          v-model="deleteTournamentReason"
          rows="3"
          class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
          placeholder="Nhập lý do xóa giải đấu"
        />
      </div>
      <div class="flex flex-wrap justify-end gap-3">
        <button
          @click="closeDeleteTournamentModal"
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          Hủy
        </button>
        <button
          v-if="authStore.currentUser?.role === 'admin'"
          @click="confirmPermanentDeleteTournament"
          :disabled="permanentDeleteSaving"
          class="px-4 py-2 rounded bg-red-800 text-white transition-colors hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ permanentDeleteSaving ? "Đang xóa..." : "Xóa vĩnh viễn" }}
        </button>
        <button
          @click="confirmDeleteTournament"
          :disabled="!deleteTournamentReason.trim()"
          class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          Xóa giải đấu
        </button>
      </div>
    </div>
  </div>

  <!-- Team Count Selection Modal -->
  <div
    v-if="showTeamCountModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div class="bg-white rounded-lg p-6 max-w-md w-full">
      <h3 class="text-lg font-semibold text-gray-900 mb-2">
        Chọn số lượng đội
      </h3>
      <p class="text-sm text-gray-600 mb-5">
        Chọn một số lượng đội để hệ thống chia cầu thủ cân bằng.
      </p>
      <div class="grid grid-cols-3 gap-3">
        <button
          v-for="count in teamCountOptions"
          :key="count"
          type="button"
          @click="selectedTeamCount = count"
          class="rounded-lg border-2 px-3 py-3 font-semibold transition-colors"
          :class="
            selectedTeamCount === count
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:border-primary-400'
          "
        >
          {{ count }} đội
        </button>
      </div>
      <p class="mt-5 text-sm font-medium text-gray-700">Chọn sân</p>
      <div class="mt-2 grid grid-cols-2 gap-3">
        <button
          v-for="field in [
            { value: 'FIELD_5', label: 'Sân 5' },
            { value: 'FIELD_7', label: 'Sân 7' },
          ]"
          :key="field.value"
          type="button"
          @click="selectedTeamField = field.value as 'FIELD_5' | 'FIELD_7'"
          class="rounded-lg border-2 px-3 py-3 font-semibold transition-colors"
          :class="
            selectedTeamField === field.value
              ? 'border-primary-600 bg-primary-600 text-white'
              : 'border-gray-200 text-gray-700 hover:border-primary-400'
          "
        >
          {{ field.label }}
        </button>
      </div>
      <p v-if="teamCountModalTournamentId" class="mt-3 text-sm text-gray-600">
        Sân {{ selectedTeamField === "FIELD_5" ? "5" : "7" }} hiện có
        {{
          getFieldAttendanceCount(teamCountModalTournamentId, selectedTeamField)
        }}
        cầu thủ; cần tối thiểu
        {{ getMinimumPlayersForField(selectedTeamField) }} cầu thủ.
      </p>
      <div class="flex justify-end gap-3 mt-6">
        <button
          type="button"
          class="btn-secondary"
          @click="closeTeamCountModal"
        >
          Hủy
        </button>
        <button
          v-if="authStore.currentUser?.role === 'admin'"
          type="button"
          class="btn-secondary"
          :disabled="
            teamGenerationLoading ||
            !canGenerateTeams(
              teamCountModalTournamentId || '',
              selectedTeamField,
            )
          "
          @click="openAiTeamSplit(false)"
        >
          🕷 AI test chia đội
        </button>
        <button
          type="button"
          class="btn-primary"
          :disabled="
            teamGenerationLoading ||
            !canGenerateTeams(
              teamCountModalTournamentId || '',
              selectedTeamField,
            )
          "
          @click="openAiTeamSplit(true)"
        >
          🕷 {{ teamGenerationLoading ? "Đang chia..." : "AI chia đội" }}
        </button>
      </div>
    </div>
  </div>

  <!--
    Shared "AI chia team" modal. The same component is used by this page and by
    the Test chia team page; `apply-tournament-id` switches it between the real
    split (with "Áp dụng") and a read-only test.
  -->
  <AiTeamSplitModal
    v-if="showAiTeamSplitModal"
    :player-ids="aiTeamSplitPlayerIds"
    :battle-pairs="aiTeamSplitBattlePairs"
    :tournament-id="aiTeamSplitTournamentId"
    :initial-team-count="selectedTeamCount"
    :apply-tournament-id="aiTeamSplitApplyTournamentId"
    :apply-field="aiTeamSplitApplyField"
    @applied="handleAiTeamsApplied"
    @close="showAiTeamSplitModal = false"
  />

  <!-- Team Split Progress Modal -->
  <TeamSplitProgressModal
    ref="liveTeamSplitModalRef"
    v-if="showLiveTeamSplitModal"
    :model-value="true"
    :team-count="liveTeamSplitTeams.length"
    :stage="liveTeamSplitStage"
    :title="liveTeamSplitTitle"
    :description="liveTeamSplitDescription"
    :is-assigning-goalkeeper="liveTeamSplitTitle === 'Đang phân chia GK'"
    :desktop-ai-words="liveDesktopAiWords"
    :mobile-ai-words="liveMobileAiWords"
    :ai-sequence="liveAiSequence"
    max-width-class="max-w-7xl"
  >
    <template #groups>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
        <div
          v-for="group in liveSplitProgressGroups"
          :key="group.label"
          :ref="
            (element) =>
              setLiveTierGroupRef(group.label, element as HTMLElement | null)
          "
          class="rounded-lg border p-3"
          :class="[
            liveTeamSplitStage >= group.step
              ? 'border-primary-300 bg-primary-50'
              : 'border-gray-200 bg-gray-50 opacity-60',
            group.span === 2 ? 'sm:col-span-2' : '',
          ]"
        >
          <p class="mb-3 text-center text-sm font-semibold text-gray-800">
            {{ group.label }}
          </p>
          <TransitionGroup
            name="live-split-chip"
            tag="div"
            class="flex flex-wrap justify-center gap-2"
            ><div
              v-for="player in group.players"
              :key="player.id"
              class="w-16 text-center"
            >
              <img
                v-if="player.avatar"
                :src="player.avatar"
                class="mx-auto h-9 w-9 rounded-full object-cover"
              /><span
                v-else
                class="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-gray-200 text-xs"
                >{{ player.name?.[0] }}</span
              ><span class="mt-1 block truncate text-[10px] font-medium">{{
                player.name
              }}</span>
            </div></TransitionGroup
          >
        </div>
      </div>
    </template>
    <template #teams>
      <div class="grid gap-3" :class="teamGridClass(liveTeamSplitTeams.length)">
        <div
          v-for="(team, index) in liveTeamSplitTeams"
          :key="index"
          :ref="
            (element) => setLiveTeamRef(index, element as HTMLElement | null)
          "
          class="flex min-h-32 flex-col rounded-lg border bg-white p-3"
          :class="getLiveTeamBorderClass(index)"
        >
          <div class="mb-3 flex items-center gap-2">
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white"
              :class="getLiveTeamNumberClass(index)"
              >{{ index + 1 }}</span
            >
            <div>
              <p class="text-sm font-semibold">
                Team {{ index + 1 }}
                <span class="font-medium" :class="getLiveTeamTextClass(index)"
                  >- {{ getTeamShirtLabel(index) }}</span
                >
              </p>
              <p class="text-xs text-gray-500">{{ team.length }} cầu thủ</p>
            </div>
          </div>
          <TransitionGroup name="live-team-chip" tag="div" class="space-y-1"
            ><div
              v-for="player in team"
              :key="player.id"
              class="flex items-center justify-between rounded p-1.5 text-xs"
              :class="
                isGoalkeeper(player.position)
                  ? 'border border-green-300 bg-green-100'
                  : 'bg-gray-50'
              "
            >
              <div class="flex min-w-0 items-center">
                <img
                  v-if="player.avatar"
                  :src="player.avatar"
                  class="mr-1.5 h-6 w-6 rounded-full object-cover"
                /><span
                  v-else
                  class="mr-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-gray-200"
                  >{{ player.name?.[0] }}</span
                ><span class="truncate">{{ player.name }}</span
                ><span v-if="player.challenge" class="ml-1 text-red-600"
                  >⚔️</span
                ><span v-if="player.hasBet" class="ml-1">⭐</span>
              </div>
              <span class="text-gray-600"
                >{{ getPositionLabel(player.position) }} ·
                <span :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''"
                  >T{{ player.tier }}</span
                ></span
              >
            </div></TransitionGroup
          >
          <p v-if="!team.length" class="py-7 text-center text-xs text-gray-400">
            Đang chờ
          </p>
          <div
            v-if="team.length"
            class="mt-auto flex justify-between border-t pt-2 text-[10px]"
          >
            <span
              class="rounded border border-primary-300 bg-primary-50 px-1.5 py-0.5 font-bold text-primary-700"
              >Tổng tier:
              {{ team.reduce((sum, player) => sum + player.tier, 0) }}</span
            ><span
              class="rounded border border-red-300 bg-red-50 px-1.5 py-0.5 font-bold text-red-700"
              >TB:
              {{
                (
                  team.reduce((sum, player) => sum + player.tier, 0) /
                  team.length
                ).toFixed(2)
              }}</span
            >
          </div>
        </div>
      </div>
    </template>
    <template v-if="liveTeamSplitDone" #footer
      ><div class="flex justify-end">
        <button
          type="button"
          class="btn-primary"
          @click="closeLiveTeamSplitModal"
        >
          Xem kết quả
        </button>
      </div></template
    >
  </TeamSplitProgressModal>

  <div
    v-if="showLivePreviewResultModal"
    class="fixed inset-0 z-[86] flex items-center justify-center bg-black/50 p-4"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
    >
      <div class="flex items-start justify-between border-b p-5">
        <div>
          <h2 class="text-lg font-semibold text-primary-700">
            Kết quả chia team
          </h2>
          <p class="mt-1 text-sm text-gray-500">
            Kết quả test — chưa lưu vào giải đấu.
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400"
          @click="showLivePreviewResultModal = false"
        >
          ×
        </button>
      </div>
      <div class="min-h-0 overflow-y-auto p-5">
        <div
          class="grid gap-3"
          :class="teamGridClass(liveTeamSplitTeams.length)"
        >
          <div
            v-for="(team, index) in liveTeamSplitTeams"
            :key="index"
            class="flex min-h-32 flex-col rounded-lg border bg-white p-3"
            :class="getLiveTeamBorderClass(index)"
          >
            <div class="mb-3 flex items-center gap-2">
              <span
                class="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white"
                :class="getLiveTeamNumberClass(index)"
                >{{ index + 1 }}</span
              >
              <div>
                <p class="text-sm font-semibold">
                  Team {{ index + 1 }}
                  <span class="font-medium" :class="getLiveTeamTextClass(index)"
                    >- {{ getTeamShirtLabel(index) }}</span
                  >
                </p>
                <p class="text-xs text-gray-500">{{ team.length }} cầu thủ</p>
              </div>
            </div>
            <div class="space-y-1">
              <div
                v-for="player in team"
                :key="player.id"
                class="flex items-center justify-between rounded bg-gray-50 p-1.5 text-xs"
                :class="
                  isGoalkeeper(player.position)
                    ? 'border border-green-300 bg-green-100'
                    : 'bg-gray-50'
                "
              >
                <span class="flex min-w-0 items-center"
                  ><img
                    v-if="player.avatar"
                    :src="player.avatar"
                    class="mr-1.5 h-6 w-6 rounded-full object-cover"
                  /><span class="truncate">{{ player.name }}</span></span
                ><span class="text-gray-600"
                  >{{ getPositionLabel(player.position) }} ·
                  <span
                    :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''"
                    >T{{ player.tier }}</span
                  ></span
                >
              </div>
            </div>
            <div class="mt-auto flex justify-between border-t pt-2 text-[10px]">
              <span
                class="rounded border border-primary-300 bg-primary-50 px-1.5 py-0.5 font-bold text-primary-700"
                >Tổng tier:
                {{ team.reduce((sum, player) => sum + player.tier, 0) }}</span
              ><span
                class="rounded border border-red-300 bg-red-50 px-1.5 py-0.5 font-bold text-red-700"
                >TB:
                {{
                  (
                    team.reduce((sum, player) => sum + player.tier, 0) /
                    team.length
                  ).toFixed(2)
                }}</span
              >
            </div>
          </div>
        </div>
      </div>
      <div class="flex justify-end border-t p-4">
        <button
          type="button"
          class="btn-primary"
          @click="showLivePreviewResultModal = false"
        >
          Đóng
        </button>
      </div>
    </div>
  </div>

  <!-- Clear Teams Confirmation Modal -->
  <div
    v-if="showClearTeamsModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div class="bg-white rounded-lg p-6 max-w-lg w-full" @click.stop>
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Xóa đội</h3>
      <div class="text-gray-600 mb-6">
        <p class="mb-2">Bạn có chắc muốn xóa tất cả đội của giải đấu này?</p>
        <p class="text-red-600 font-medium text-sm">
          Thao tác này không thể hoàn tác. Toàn bộ phân công cầu thủ vào đội sẽ
          bị xóa.
        </p>
      </div>
      <div class="flex justify-end space-x-3">
        <button
          @click="showClearTeamsModal = false"
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          Hủy
        </button>
        <button
          @click="confirmClearTeams"
          class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
        >
          Xóa đội
        </button>
      </div>
    </div>
  </div>

  <!-- Delete Additional Cost Confirmation Modal -->
  <div
    v-if="showDeleteCostModal"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black bg-opacity-50 p-4"
  >
    <div class="bg-white rounded-lg p-6 max-w-md w-full" @click.stop>
      <h3 class="text-lg font-semibold text-gray-900 mb-4">
        Xóa chi phí phát sinh
      </h3>
      <p class="text-gray-600 mb-6">
        Are you sure you want to delete this additional cost? This action cannot
        be undone.
      </p>
      <div class="flex justify-end space-x-3">
        <button
          @click="showDeleteCostModal = false"
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          Hủy
        </button>
        <button
          @click="confirmDeleteCost"
          class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
        >
          Xóa chi phí
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showTournamentFormatModal"
    class="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
      <div class="flex items-start justify-between border-b pb-4">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Thể thức giải đấu</h3>
          <p class="mt-1 text-sm text-gray-500">
            {{ tournamentFormatTournament?.name }}
          </p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400"
          @click="closeTournamentFormatModal"
        >
          ×
        </button>
      </div>
      <div class="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          class="rounded-lg border-2 p-4 text-left"
          :class="
            selectedTournamentFormat === 'SCORE'
              ? 'border-primary-600 bg-primary-50 text-primary-800'
              : 'border-gray-200'
          "
          @click="selectedTournamentFormat = 'SCORE'"
        >
          <strong class="block">Score</strong
          ><span class="mt-1 block text-xs"
            >Chấm điểm các team như thể thức hiện tại.</span
          >
        </button>
        <button
          type="button"
          class="rounded-lg border-2 p-4 text-left"
          :class="
            selectedTournamentFormat === 'LEAGUE'
              ? 'border-primary-600 bg-primary-50 text-primary-800'
              : 'border-gray-200'
          "
          @click="selectedTournamentFormat = 'LEAGUE'"
        >
          <strong class="block">League</strong
          ><span class="mt-1 block text-xs"
            >Sau khi chia team, tạo lịch lượt đi và lượt về giữa các team.</span
          >
        </button>
      </div>
      <p
        v-if="selectedTournamentFormat === 'LEAGUE'"
        class="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800"
      >
        Mỗi trận có thể ghi nhận cầu thủ ghi bàn. Thắng 3 điểm, hòa 1 điểm, thua
        0 điểm.
      </p>
      <div class="mt-6 flex justify-end gap-3 border-t pt-4">
        <button class="btn-secondary" @click="closeTournamentFormatModal">
          Hủy</button
        ><button
          class="btn-primary"
          :disabled="tournamentFormatSaving"
          @click="saveTournamentFormat"
        >
          {{ tournamentFormatSaving ? "Đang lưu..." : "Lưu" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showFriendSwapModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
    >
      <h3 class="text-lg font-semibold">Swap dùm bạn</h3>
      <p class="mt-1 text-sm text-gray-600">
        Chọn một bạn, sau đó chọn cầu thủ đang chờ swap.
      </p>
      <div v-if="friendsLoading" class="py-8 text-center text-gray-500">
        Đang tải...
      </div>
      <template v-else>
        <p class="mt-5 text-sm font-semibold">Bạn của bạn</p>
        <div v-if="friends.length" class="mt-2 space-y-2">
          <button
            v-for="friend in friends"
            :key="friend.id"
            type="button"
            class="w-full rounded-lg border-2 px-4 py-3 text-left font-medium"
            :class="
              friendSelectedIds[0] === friend.id
                ? 'border-primary-600 bg-primary-50 text-primary-800'
                : 'border-gray-200'
            "
            @click="friendSelectedIds = [friend.id]"
          >
            {{ friend.name }} · {{ friend.position }} - Tier {{ friend.tier }}
          </button>
        </div>
        <p v-else class="mt-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
          Bạn chưa có cầu thủ bạn bè nào.
        </p>
        <button
          v-if="friends.length < 2"
          type="button"
          class="mt-3 w-full rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-700 hover:bg-blue-100"
          @click="showCreateFriendModal = true"
        >
          + Tạo bạn mới
        </button>
        <p class="mt-5 text-sm font-semibold">Cầu thủ đang chờ swap</p>
        <div class="mt-2 space-y-2">
          <button
            v-for="request in getIncomingSwapRequests(friendTournamentId || '')"
            :key="request.id"
            type="button"
            class="w-full rounded-lg border-2 px-4 py-3 text-left font-medium"
            :class="
              friendSwapRequest?.id === request.id
                ? 'border-orange-500 bg-orange-50 text-orange-800'
                : 'border-gray-200'
            "
            @click="friendSwapRequest = request"
          >
            {{ request.requester.name }} · {{ request.requester.position }} -
            Tier {{ request.requester.tier }}
          </button>
          <p
            v-if="!getIncomingSwapRequests(friendTournamentId || '').length"
            class="rounded-lg bg-gray-50 p-3 text-sm text-gray-600"
          >
            Không có cầu thủ nào đang chờ swap.
          </p>
        </div>
      </template>
      <div class="mt-6 flex justify-end gap-3">
        <button class="btn-secondary" @click="showFriendSwapModal = false">
          Hủy</button
        ><button
          class="btn-primary"
          :disabled="
            friendsLoading ||
            friendRegistrationSaving ||
            !friendSelectedIds.length ||
            !friendSwapRequest
          "
          @click="acceptSwapForFriend"
        >
          Xác nhận swap
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showFriendRegistrationModal"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
    >
      <div class="flex items-center gap-1">
        <h3 class="text-lg font-semibold">Chọn sân đăng ký</h3>
        <button
          type="button"
          class="inline-flex h-6 w-6 items-center justify-center rounded-full text-primary-600 transition-colors hover:bg-primary-50"
          title="Hướng dẫn đăng ký dùm bạn"
          aria-label="Hướng dẫn đăng ký dùm bạn"
          @click="showFriendRegistrationGuideModal = true"
        >
          <svg
            class="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" stroke-width="2" />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 10v6m0-9h.01"
            />
          </svg>
        </button>
      </div>
      <p class="mt-1 text-sm text-gray-600">Chọn bạn và sân muốn đăng ký.</p>
      <div v-if="friendsLoading" class="py-8 text-center text-gray-500">
        Đang tải...
      </div>
      <template v-else>
        <div v-if="friends.length" class="mt-5 space-y-3">
          <div
            v-for="friend in friends"
            :key="friend.id"
            role="button"
            tabindex="0"
            @click="toggleFriend(friend.id)"
            @keydown.enter="toggleFriend(friend.id)"
            class="flex w-full cursor-pointer items-center justify-between rounded-lg border-2 px-4 py-3 text-left font-medium transition-colors"
            :class="
              friendSelectedIds.includes(friend.id)
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-gray-200 text-gray-700'
            "
          >
            <span
              >{{ friend.name }}
              <span class="text-sm font-normal text-gray-500"
                >{{ friend.position }} - Tier {{ friend.tier }}</span
              ></span
            ><span class="flex items-center gap-3"
              ><span>{{
                friendSelectedIds.includes(friend.id) ? "✓" : ""
              }}</span
              ><button
                type="button"
                class="rounded p-1 text-gray-500 hover:bg-white hover:text-primary-600"
                title="Chỉnh sửa bạn"
                @click.stop="openEditFriend(friend)"
              >
                <svg
                  class="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="m16.86 3.49 3.65 3.65M4 20l3.6-.8L19.7 7.1a2.58 2.58 0 0 0-3.65-3.65L3.95 15.55 4 20Z"
                  />
                </svg></button
            ></span>
          </div>
        </div>
        <p v-else class="mt-5 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
          Bạn chưa có cầu thủ bạn bè nào.
        </p>
        <button
          v-if="friends.length < 2"
          type="button"
          class="mt-4 w-full rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-700 hover:bg-blue-100"
          @click="showCreateFriendModal = true"
        >
          + Tạo bạn mới
        </button>
        <div class="mt-5">
          <p class="form-label">Chọn sân</p>
          <div
            class="grid gap-3"
            :class="friendRegistrationPitchType ? 'grid-cols-1' : 'grid-cols-2'"
          >
            <button
              v-if="friendRegistrationPitchType !== 'FIELD_7'"
              type="button"
              :disabled="friendRegistrationPitchType === 'FIELD_5'"
              @click="friendField5 = !friendField5"
              class="rounded-lg border-2 px-4 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              :class="
                friendField5
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-gray-200'
              "
            >
              Sân 5{{ friendField5 ? " ✓" : "" }}</button
            ><button
              v-if="friendRegistrationPitchType !== 'FIELD_5'"
              type="button"
              :disabled="friendRegistrationPitchType === 'FIELD_7'"
              @click="friendField7 = !friendField7"
              class="rounded-lg border-2 px-4 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              :class="
                friendField7
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-gray-200'
              "
            >
              Sân 7{{ friendField7 ? " ✓" : "" }}
            </button>
          </div>
          <p
            v-if="friendRegistrationPitchType"
            class="mt-2 text-center text-xs text-gray-500"
          >
            Admin/Mod đã chọn
            {{ friendRegistrationPitchType === "FIELD_5" ? "Sân 5" : "Sân 7" }}.
          </p>
          <p class="mt-3 text-center text-sm font-medium text-primary-700">
            Bạn đang chọn:
            {{
              friendField5 && friendField7
                ? "Sân 5 và Sân 7"
                : friendField5
                  ? "Sân 5"
                  : friendField7
                    ? "Sân 7"
                    : "chưa chọn sân"
            }}
          </p>
        </div>
      </template>
      <div class="mt-6 flex justify-end gap-3 border-t pt-4">
        <button
          class="btn-secondary"
          @click="showFriendRegistrationModal = false"
        >
          Hủy</button
        ><button
          class="btn-primary"
          :disabled="
            friendRegistrationSaving ||
            !friendSelectedIds.length ||
            (!friendSwapMode && !friendField5 && !friendField7)
          "
          @click="
            friendSwapRequest
              ? acceptSwapForFriend()
              : friendSwapMode
                ? requestFriendSwap()
                : registerFriends()
          "
        >
          {{
            friendRegistrationSaving
              ? "Đang xử lý..."
              : friendSwapRequest
                ? "Xác nhận swap"
                : friendSwapMode
                  ? "Gửi yêu cầu swap"
                  : "Đăng ký"
          }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showChallengeModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-xl bg-white shadow-xl">
      <div class="border-b p-5">
        <h3 class="text-lg font-semibold text-primary-700">
          {{
            challengeUnilateral
              ? "🏃 Né cầu thủ"
              : challengeReceived
                ? "⚔️ Thách đấu"
                : "⚔️ Thách đấu"
          }}
        </h3>
        <p class="mt-1 text-sm text-gray-600">{{ challengeTarget?.name }}</p>
      </div>
      <div class="space-y-2 p-5 text-sm leading-6 text-gray-700">
        <p
          v-if="challengePendingOutgoing || challengeAccepted"
          class="font-semibold text-amber-700"
        >
          {{
            challengeUnilateral
              ? "Bạn đã chọn Né cầu thủ này. Đối thủ không biết và sẽ không bị trừ tiền."
              : challengeAccepted
                ? "Đang thách đấu."
                : "Đang thách đấu — chờ đối thủ chấp nhận lời mời."
          }}
        </p>
        <p class="font-semibold">Luật thách đấu</p>
        <p>
          Chỉ cầu thủ cùng nhóm Tier (Tier 1–2 hoặc Tier 3–6) và cùng đăng ký ít
          nhất một sân mới được thách đấu nhau.
        </p>
        <p>
          Hai cầu thủ thách đấu sẽ luôn được xếp ở hai đội khác nhau khi chia
          đội.
        </p>
        <p v-if="challengeUnilateral">
          Khi trận đấu kết thúc, bạn bị trừ cố định 10.000 ₫ vì đã chọn Né cầu
          thủ. Đối thủ không bị trừ và không được thông báo.
        </p>
        <p v-else>
          Khi trận đấu kết thúc, cầu thủ thuộc đội có điểm cao hơn thắng: người
          thắng +10.000 ₫, người thua -10.000 ₫.
        </p>
        <p
          v-if="!challengeReceived && !challengePendingOutgoing && !challengeAccepted"
          class="rounded-lg bg-gray-50 p-3 text-gray-600"
        >
          <span class="font-semibold text-gray-800">Đơn phương thách đấu:</span>
          đối thủ không cần chấp nhận và không biết bạn đã chọn họ. Bạn bị trừ
          cố định 10.000 ₫ khi kết thúc giải, đối thủ không bị ảnh hưởng tiền.
        </p>
      </div>
      <div class="flex flex-wrap justify-end gap-3 border-t p-4">
        <button
          class="btn-secondary"
          :disabled="challengeSaving"
          @click="showChallengeModal = false"
        >
          Đóng</button
        ><button
          v-if="
            challengeReceived || challengePendingOutgoing || challengeAccepted
          "
          class="btn-secondary text-red-600"
          :disabled="challengeSaving"
          @click="cancelChallenge"
        >
          Hủy lời mời</button
        ><button
          v-if="!challengePendingOutgoing && !challengeAccepted && !challengeReceived"
          class="btn-secondary border-amber-300 text-amber-700"
          :disabled="challengeSaving || hasUsedUnilateral"
          :title="
            hasUsedUnilateral
              ? 'Bạn đã dùng Né cầu thủ ở giải này rồi'
              : 'Đơn phương thách đấu'
          "
          @click="submitUnilateralChallenge"
        >
          {{
            challengeSaving
              ? "Đang xử lý..."
              : hasUsedUnilateral
                ? "Đã dùng Né cầu thủ"
                : "Đơn phương thách đấu"
          }}
        </button>
        <button
          v-if="!challengePendingOutgoing && !challengeAccepted"
          class="btn-primary"
          :disabled="challengeSaving"
          @click="submitChallenge"
        >
          {{
            challengeSaving
              ? "Đang xử lý..."
              : challengeReceived
                ? "Chấp nhận"
                : "Gởi lời mời"
          }}
        </button>
      </div>
    </div>
  </div>
  <div
    v-if="showFriendInviteModal"
    class="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
  >
    <div class="w-full max-w-md rounded-xl bg-white shadow-xl">
      <div class="border-b p-5">
        <h3 class="text-lg font-semibold text-primary-700">🤝 Rủ bạn</h3>
        <p class="mt-1 text-sm text-gray-600">{{ friendInviteTarget?.name }}</p>
      </div>
      <div class="space-y-2 p-5 text-sm leading-6 text-gray-700">
        <p
          v-if="friendInvitePendingOutgoing"
          class="font-semibold text-amber-700"
        >
          Đang rủ bạn — chờ {{ friendInviteTarget?.name }} chấp nhận lời mời.
        </p>
        <p v-else-if="friendInviteReceived" class="font-semibold text-amber-700">
          {{ friendInviteTarget?.name }} đã rủ bạn cùng đội.
        </p>
        <p
          v-else-if="friendInviteUnilateral"
          class="font-semibold text-amber-700"
        >
          Bạn đã đơn phương rủ {{ friendInviteTarget?.name }}. Người này không
          biết và sẽ không bị trừ tiền.
        </p>
        <p class="font-semibold">Luật rủ bạn</p>
        <p>
          Cầu thủ cùng đăng ký ít nhất một sân có thể rủ nhau. Tier 1–2 không
          được rủ nhau; Tier 3–6 vẫn có thể rủ Tier 1–2.
        </p>
        <p>Hai cầu thủ đã chấp nhận sẽ được xếp cùng đội khi chia đội.</p>
        <p>
          Mỗi cầu thủ chỉ được rủ 1 bạn trong một giải; cầu thủ đã có bạn rủ
          (hoặc đang chờ xác nhận) không thể rủ thêm người khác.
        </p>
        <p v-if="friendInviteUnilateral">
          Kết thúc giải, chỉ bạn bị trừ cố định 20.000 ₫ vì đã đơn phương rủ
          bạn. {{ friendInviteTarget?.name }} không bị trừ và không được thông
          báo.
        </p>
        <p v-else>Kết thúc giải, cả hai cầu thủ bị trừ 10.000 ₫.</p>
        <p
          v-if="!friendInviteReceived && !friendInvitePendingOutgoing && !friendInviteUnilateral"
          class="rounded-lg bg-gray-50 p-3 text-gray-600"
        >
          <span class="font-semibold text-gray-800">Đơn phương rủ bạn:</span>
          bạn không cần người này chấp nhận và họ không biết. Bạn bị trừ cố định
          20.000 ₫ khi kết thúc giải, người này không bị ảnh hưởng tiền.
        </p>
      </div>
      <div class="flex flex-wrap justify-end gap-3 border-t p-4">
        <button
          class="btn-secondary"
          :disabled="friendInviteSaving"
          @click="showFriendInviteModal = false"
        >
          Đóng</button
        ><button
          v-if="
            friendInviteReceived ||
            friendInvitePendingOutgoing ||
            friendInviteUnilateral
          "
          class="btn-secondary text-red-600"
          :disabled="friendInviteSaving"
          @click="cancelFriendInvite"
        >
          Hủy lời mời</button
        ><button
          v-if="
            !friendInvitePendingOutgoing &&
            !friendInviteUnilateral &&
            !friendInviteReceived
          "
          class="btn-secondary border-amber-300 text-amber-700"
          :disabled="friendInviteSaving"
          @click="submitUnilateralFriendInvite"
        >
          {{
            friendInviteSaving ? "Đang xử lý..." : "Đơn phương rủ bạn"
          }}
        </button>
        <button
          v-if="!friendInvitePendingOutgoing && !friendInviteUnilateral"
          class="btn-primary"
          :disabled="friendInviteSaving"
          @click="submitFriendInvite"
        >
          {{
            friendInviteSaving
              ? "Đang xử lý..."
              : friendInviteReceived
                ? "Chấp nhận"
                : "Gởi lời mời"
          }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showChallengePairsModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white shadow-xl"
    >
      <div class="flex items-start justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-red-700">
            ⚔️ Các cặp thách đấu
          </h3>
          <p class="mt-1 text-sm text-gray-600">
            Các cầu thủ đã chấp nhận thách đấu trước khi chia đội.
          </p>
        </div>
        <button
          type="button"
          class="text-xl text-gray-400 hover:text-gray-700"
          aria-label="Đóng"
          @click="showChallengePairsModal = false"
        >
          ×
        </button>
      </div>
      <div class="space-y-3 p-5">
        <section
          class="rounded-lg border border-primary-100 bg-primary-50 p-3 text-sm leading-6 text-gray-700"
        >
          <h4 class="font-semibold text-primary-800">Luật thách đấu</h4>
          <ul class="mt-1 list-disc space-y-1 pl-5">
            <li>
              Chỉ cầu thủ cùng nhóm Tier (Tier 1–2 hoặc Tier 3–6) và cùng đăng
              ký ít nhất một sân mới được thách đấu.
            </li>
            <li>
              Sau khi hai bên chấp nhận, hệ thống luôn xếp hai cầu thủ vào hai
              đội khác nhau khi chia đội.
            </li>
            <li>
              Kết thúc giải, cầu thủ thuộc đội có điểm cao hơn thắng và nhận
              +10.000 ₫; cầu thủ còn lại bị trừ 10.000 ₫.
            </li>
          </ul>
        </section>
        <p
          v-if="!activeChallengePairs.length"
          class="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500"
        >
          Chưa có cặp cầu thủ nào đang thách đấu.
        </p>
        <div
          v-for="pair in activeChallengePairs"
          :key="pair.id"
          class="flex items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50 p-3"
        >
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200 text-sm font-semibold"
            >
              <img
                v-if="pair.requester.avatar"
                :src="pair.requester.avatar"
                :alt="pair.requester.name"
                class="h-full w-full object-cover"
              /><span v-else>{{ pair.requester.name.charAt(0) }}</span>
            </div>
            <span class="truncate font-medium text-gray-900">{{
              pair.requester.name
            }}</span>
          </div>
          <span class="shrink-0 text-lg" aria-label="Thách đấu">⚔️</span>
          <div class="flex min-w-0 flex-1 items-center justify-end gap-2">
            <span class="truncate text-right font-medium text-gray-900">{{
              pair.target.name
            }}</span>
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200 text-sm font-semibold"
            >
              <img
                v-if="pair.target.avatar"
                :src="pair.target.avatar"
                :alt="pair.target.name"
                class="h-full w-full object-cover"
              /><span v-else>{{ pair.target.name.charAt(0) }}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="flex justify-end border-t p-4">
        <button
          type="button"
          class="btn-primary"
          @click="showChallengePairsModal = false"
        >
          Đóng
        </button>
      </div>
    </div>
  </div>
  <div
    v-if="showFriendInvitePairsModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
  >
    <div
      class="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white shadow-xl"
    >
      <div class="flex items-start justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-primary-700">
            🤝 Các cặp rủ bạn
          </h3>
          <p class="mt-1 text-sm text-gray-600">
            Các cầu thủ đã chấp nhận rủ bạn trước khi chia đội.
          </p>
        </div>
        <button
          type="button"
          class="text-xl text-gray-400"
          @click="showFriendInvitePairsModal = false"
        >
          ×
        </button>
      </div>
      <div class="space-y-3 p-5">
        <section
          class="rounded-lg border border-primary-100 bg-primary-50 p-3 text-sm leading-6 text-gray-700"
        >
          <h4 class="font-semibold text-primary-800">Luật rủ bạn</h4>
          <ul class="mt-1 list-disc space-y-1 pl-5">
            <li>Cùng đăng ký ít nhất một sân; Tier 1–2 không rủ nhau.</li>
            <li>Hai bên được xếp cùng đội khi chia team.</li>
            <li>Kết thúc giải, cả hai bị trừ 10.000 ₫.</li>
          </ul>
        </section>
        <p
          v-if="!activeFriendInvitePairs.length"
          class="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500"
        >
          Chưa có cặp rủ bạn nào.
        </p>
        <div
          v-for="pair in activeFriendInvitePairs"
          :key="pair.id"
          class="flex items-center justify-between gap-3 rounded-lg border border-primary-100 bg-primary-50 p-3"
        >
          <span class="min-w-0 flex-1 truncate">{{ pair.requester.name }}</span
          ><span>🤝</span
          ><span class="min-w-0 flex-1 truncate text-right">{{
            pair.target.name
          }}</span>
        </div>
      </div>
      <div class="flex justify-end border-t p-4">
        <button class="btn-primary" @click="showFriendInvitePairsModal = false">
          Đóng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showDeadmatchModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div class="w-full max-w-4xl rounded-xl bg-white shadow-xl">
      <div class="flex items-start justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-red-700">
            ⚔️ Kích hoạt Deadmatch
          </h3>
          <p class="mt-1 text-sm text-gray-600">
            Ghép cặp theo thứ tự hàng chờ giữa hai đội.
          </p>
        </div>
        <button
          class="text-xl text-gray-400 hover:text-gray-700"
          @click="showDeadmatchModal = false"
        >
          ×
        </button>
      </div>
      <div class="space-y-2 border-b p-5 text-sm leading-6 text-gray-700">
        <p class="font-semibold">Luật Deadmatch</p>
        <p>
          Chỉ tham gia sau khi đã chia đội. Có thể hủy trước giờ diễn ra giải
          đấu.
        </p>
        <p>
          Mỗi cầu thủ chỉ được đăng ký một Deadmatch cho mỗi đội đối thủ, và
          không thể tự ghép với chính đội của mình.
        </p>
        <p>
          Hai hàng chờ được ghép tự động theo thứ tự đăng ký. Khi cả hai bên
          đều có người chờ, cặp đăng ký sớm nhất của mỗi đội sẽ được ghép với
          nhau; người vào sau tiếp tục chờ lượt.
        </p>
        <p>
          Sau khi đã ghép cặp, hủy một bên sẽ đưa đối thủ trở lại hàng chờ để có
          thể ghép với người khác.
        </p>
        <p>
          Kết quả tính theo điểm của đội sau khi kết thúc giải. Cặp đấu chỉ được
          tính tiền khi hai đội có điểm khác nhau; nếu hòa điểm thì không ai mất
          hay được gì.
        </p>
        <p>
          Khi kết thúc giải, tất cả thành viên của đội điểm cao hơn +10.000 ₫;
          tất cả thành viên của đội có điểm thấp hơn -10.000 ₫.
        </p>
      </div>
      <div v-if="deadmatchLoading" class="p-8 text-center text-gray-500">
        Đang tải Deadmatch...
      </div>
      <div v-else class="grid gap-4 p-5 md:grid-cols-2">
        <div
          v-for="team in deadmatchTeams"
          :key="team.id"
          class="rounded-lg border p-4"
          :class="getTeamCardClass(team.name)"
        >
          <h4 class="mb-3 font-semibold text-gray-900">
            {{ displayTeamName(team.name) }}
          </h4>
          <div v-if="getDeadmatchTeamEntries(team.id).length" class="space-y-2">
            <div
              v-for="entry in getDeadmatchTeamEntries(team.id)"
              :key="entry.id"
              class="rounded bg-gray-50 px-3 py-2 text-sm"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-medium">{{ entry.player.name }}</span>
                <span
                  v-if="entry.status === 'WAITING'"
                  class="text-xs text-amber-700"
                  >Hàng chờ #{{ entry.queueNumber }}</span
                >
                <span v-else class="text-xs font-semibold text-red-600"
                  >⚔️ Đã ghép cặp</span
                >
              </div>
              <div
                v-if="getDeadmatchOpponentName(entry)"
                class="mt-1 border-t border-dashed pt-1 text-xs text-red-600"
              >
                └── ⚔️ {{ getDeadmatchOpponentName(entry) }}
              </div>
            </div>
          </div>
          <p v-else class="text-sm text-gray-500">
            Chưa có cầu thủ trong hàng chờ.
          </p>
        </div>
      </div>
      <div class="flex justify-end gap-3 border-t p-4">
        <button
          class="btn-secondary"
          :disabled="deadmatchSaving"
          @click="showDeadmatchModal = false"
        >
          Đóng
        </button>
        <button
          v-if="currentDeadmatchEntry && canManageDeadmatch"
          class="btn-secondary text-red-600"
          :disabled="deadmatchSaving"
          @click="cancelDeadmatch"
        >
          Hủy tham gia
        </button>
        <button
          v-else-if="canManageDeadmatch"
          class="btn-primary bg-red-600 hover:bg-red-700"
          :disabled="deadmatchSaving"
          @click="joinDeadmatch"
        >
          {{ deadmatchSaving ? "Đang xử lý..." : "Tham gia" }}
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showDeadmatchHistoryModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
    >
      <div class="flex items-start justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-red-700">
            ⚔️ Battle Deadmatch
          </h3>
          <p class="mt-1 text-sm text-gray-600">
            Các cặp Deadmatch đã ghép của giải đấu và kết quả theo điểm đội.
          </p>
        </div>
        <button
          class="text-xl text-gray-400 hover:text-gray-700"
          @click="showDeadmatchHistoryModal = false"
        >
          ×
        </button>
      </div>
      <div class="min-h-0 overflow-y-auto p-5">
        <div
          v-if="deadmatchHistoryLoading"
          class="py-10 text-center text-gray-500"
        >
          Đang tải Deadmatch...
        </div>
        <div
          v-else-if="!deadmatchHistoryPairs.length"
          class="py-10 text-center text-gray-500"
        >
          Giải đấu này chưa có cặp Battle Deadmatch nào.
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="pair in deadmatchHistoryPairs"
            :key="pair.id"
            class="rounded-lg border border-red-100 bg-red-50/30 p-4"
          >
            <div class="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <div class="min-w-0 text-left">
                <p class="truncate font-semibold text-gray-900">
                  {{ pair.first.player.name }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ displayTeamName(pair.first.teamName) }} · ⚽
                  {{ pair.first.score }}
                </p>
              </div>
              <span class="text-center text-lg font-bold text-red-600">⚔️</span>
              <div class="min-w-0 text-left sm:text-right">
                <p class="truncate font-semibold text-gray-900">
                  {{ pair.second.player.name }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ displayTeamName(pair.second.teamName) }} · ⚽
                  {{ pair.second.score }}
                </p>
              </div>
            </div>
            <p
              class="mt-3 border-t border-red-100 pt-3 text-center text-sm font-semibold"
              :class="
                pair.result === 'Hòa' ? 'text-gray-600' : 'text-green-700'
              "
            >
              {{ pair.result }}
            </p>
          </div>
        </div>
      </div>
      <div class="flex justify-end border-t p-4">
        <button class="btn-primary" @click="showDeadmatchHistoryModal = false">
          Đóng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showChallengeBattleDetailsModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
    >
      <div class="flex items-start justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-red-700">⚔️ Chi tiết Battle</h3>
          <p class="mt-1 text-sm text-gray-600">
            Các cặp cầu thủ đã Battle và kết quả theo điểm đội.
          </p>
        </div>
        <button
          class="text-xl text-gray-400 hover:text-gray-700"
          @click="showChallengeBattleDetailsModal = false"
        >
          ×
        </button>
      </div>
      <div class="min-h-0 overflow-y-auto p-5">
        <div
          v-if="challengeBattleDetailsLoading"
          class="py-10 text-center text-gray-500"
        >
          Đang tải Battle...
        </div>
        <div
          v-else-if="!challengeBattlePairs.length"
          class="py-10 text-center text-gray-500"
        >
          Giải đấu này chưa có cặp Battle nào.
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="pair in challengeBattlePairs"
            :key="pair.id"
            class="rounded-lg border border-red-100 bg-red-50/30 p-4"
          >
            <div class="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <div class="min-w-0 text-left">
                <p class="truncate font-semibold text-gray-900">
                  {{ pair.first.player.name }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ displayTeamName(pair.first.teamName) }} · ⚽
                  {{ pair.first.score }}
                </p>
                <p
                  class="mt-1 text-xs font-semibold"
                  :class="
                    pair.first.amount > 0
                      ? 'text-green-600'
                      : pair.first.amount < 0
                        ? 'text-red-600'
                        : 'text-gray-500'
                  "
                >
                  {{ pair.first.amount > 0 ? "+" : ""
                  }}{{ formatMoney(pair.first.amount) }}
                </p>
              </div>
              <span class="text-center text-lg font-bold text-red-600">⚔️</span>
              <div class="min-w-0 text-left sm:text-right">
                <p class="truncate font-semibold text-gray-900">
                  {{ pair.second.player.name }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ displayTeamName(pair.second.teamName) }} · ⚽
                  {{ pair.second.score }}
                </p>
                <p
                  class="mt-1 text-xs font-semibold"
                  :class="
                    pair.second.amount > 0
                      ? 'text-green-600'
                      : pair.second.amount < 0
                        ? 'text-red-600'
                        : 'text-gray-500'
                  "
                >
                  {{ pair.second.amount > 0 ? "+" : ""
                  }}{{ formatMoney(pair.second.amount) }}
                </p>
              </div>
            </div>
            <p
              class="mt-3 border-t border-red-100 pt-3 text-center text-sm font-semibold"
              :class="
                pair.result === 'Hòa' ? 'text-gray-600' : 'text-green-700'
              "
            >
              {{ pair.result }}
            </p>
          </div>
        </div>
      </div>
      <div class="flex justify-end border-t p-4">
        <button
          class="btn-primary"
          @click="showChallengeBattleDetailsModal = false"
        >
          Đóng
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showFriendRegistrationGuideModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <div
      class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-xl"
    >
      <div class="flex items-center justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold">Hướng dẫn đăng ký dùm bạn</h3>
          <p class="text-sm text-gray-500">Quy định và cách tính tiền</p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400 hover:text-gray-700"
          @click="showFriendRegistrationGuideModal = false"
        >
          ×
        </button>
      </div>
      <div class="space-y-5 p-5 text-sm leading-6 text-gray-700">
        <section>
          <h4 class="font-semibold text-gray-900">1. Bạn bè</h4>
          <ul class="mt-2 list-disc space-y-1 pl-5">
            <li>Mỗi user được tạo tối đa 2 cầu thủ bạn bè.</li>
            <li>Chỉ user đã tạo bạn mới có thể đăng ký thi đấu cho bạn đó.</li>
            <li>Khi chỉ có một bạn, bạn đó luôn được chọn sẵn.</li>
          </ul>
        </section>
        <section>
          <h4 class="font-semibold text-gray-900">2. Đăng ký sân</h4>
          <ul class="mt-2 list-disc space-y-1 pl-5">
            <li>Có thể chọn một hoặc hai bạn để đăng ký cùng lúc.</li>
            <li>Chọn Sân 5, Sân 7 hoặc cả hai trước khi bấm Đăng ký.</li>
            <li>
              Thời điểm đăng ký của bạn được lưu như một cầu thủ bình thường.
            </li>
          </ul>
        </section>
        <section>
          <h4 class="font-semibold text-gray-900">3. Tiền của bạn</h4>
          <ul class="mt-2 list-disc space-y-1 pl-5">
            <li>
              Mọi chi phí, phạt đội thua, nước hoặc Ngôi sao hy vọng của bạn sẽ
              được cộng/trừ vào số dư cầu thủ của user sở hữu bạn đó.
            </li>
            <li>
              Lịch sử tiền của user sẽ ghi rõ khoản chi phí được tính cho tên
              bạn.
            </li>
            <li>
              Chỉ có thể đăng ký bạn trong giải thường khi số dư hiện tại cộng
              tiền nạp chờ duyệt không âm; giải Tự túc không áp dụng điều kiện
              này và không phát sinh biến động tiền.
            </li>
          </ul>
        </section>
      </div>
      <div class="border-t bg-gray-50 p-4 text-right">
        <button
          type="button"
          class="btn-primary"
          @click="showFriendRegistrationGuideModal = false"
        >
          Đã hiểu
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="showCreateFriendModal"
    class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
  >
    <form
      class="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
      @submit.prevent="saveFriend"
    >
      <h3 class="text-lg font-semibold">
        {{ editingFriendId ? "Chỉnh sửa cầu thủ" : "Thêm cầu thủ" }}
      </h3>
      <p class="mt-1 text-sm text-gray-600">
        Cầu thủ này sẽ là bạn của bạn và dùng tiền của bạn.
      </p>
      <div class="mt-4 space-y-3">
        <input
          v-model="friendForm.name"
          required
          class="form-input"
          placeholder="Tên cầu thủ"
        /><select v-model="friendForm.position" required class="form-input">
          <option value="">Chọn vị trí</option>
          <option value="GK">GK</option>
          <option value="DEF">DEF</option>
          <option value="MID">MID</option>
          <option value="FWD">FWD</option></select
        ><input
          v-model.number="friendForm.yearOfBirth"
          required
          min="1950"
          :max="new Date().getFullYear()"
          type="number"
          class="form-input"
          placeholder="Năm sinh"
        /><select v-model.number="friendForm.tier" required class="form-input">
          <option :value="0">Chọn Tier</option>
          <option v-for="tier in tierFilterOptions" :key="tier" :value="tier">
            Tier {{ tier }}
          </option>
        </select>
      </div>
      <div class="mt-6 flex justify-end gap-3">
        <button type="button" class="btn-secondary" @click="closeFriendForm">
          Hủy</button
        ><button class="btn-primary" :disabled="friendCreateSaving">
          {{
            friendCreateSaving
              ? "Đang lưu..."
              : editingFriendId
                ? "Lưu thay đổi"
                : "Tạo bạn"
          }}
        </button>
      </div>
    </form>
  </div>
  <div
    v-if="showPinnedPollModal && pinnedPoll"
    class="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
  >
    <div class="w-full max-w-lg rounded-xl bg-white shadow-xl" @click.stop>
      <div class="flex items-center justify-between border-b p-5">
        <div>
          <h3 class="text-lg font-semibold text-primary-700">📊 Bình chọn</h3>
          <p class="mt-1 text-gray-900">{{ pinnedPoll.question }}</p>
        </div>
        <button
          type="button"
          class="text-2xl text-gray-400"
          @click="showPinnedPollModal = false"
        >
          ×
        </button>
      </div>
      <div class="space-y-2 p-5">
        <label
          v-for="option in pinnedPoll.options"
          :key="option.id"
          class="flex cursor-pointer items-center justify-between rounded-lg border p-3"
          :class="
            pinnedPollSelectedOptionIds.includes(option.id)
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-200'
          "
          ><span class="flex items-center gap-3"
            ><input
              v-if="pinnedPoll.allowMultiple"
              v-model="pinnedPollSelectedOptionIds"
              type="checkbox"
              :value="option.id"
            /><input
              v-else
              type="radio"
              name="pinned-poll"
              :checked="pinnedPollSelectedOptionIds[0] === option.id"
              @change="pinnedPollSelectedOptionIds = [option.id]"
            />{{ option.label }}</span
          ><span class="text-sm text-gray-500"
            >{{ option.voteCount }} phiếu</span
          ></label
        >
      </div>
      <div class="flex justify-end gap-3 border-t p-4">
        <button
          type="button"
          class="btn-secondary"
          @click="showPinnedPollModal = false"
        >
          Đóng</button
        ><button
          type="button"
          class="btn-primary"
          :disabled="pinnedPollSaving || !pinnedPollSelectedOptionIds.length"
          @click="submitPinnedPollVote"
        >
          {{ pinnedPollSaving ? "Đang gửi..." : "Bình chọn" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import { useToast } from "vue-toastification";
import { useTournamentsStore } from "../stores/tournaments";
import { useAuthStore } from "../stores/auth";
import { useTeamsStore } from "../stores/teams";
import { useSystemStore } from "../stores/system";
import type {
  Tournament,
  CreateTournamentRequest,
  TournamentPlayerAttendance,
  TournamentAttendanceStats,
  TournamentAttendanceDetails,
} from "../types";
import { apiClient } from "../api/client";
import { formatMoney } from "../utils/money";
import { TIER_VALUES, isLowTier, tierGroup } from "../utils/tiers";
import {
  canShowFriendInvitePin as sideGamesCanShowFriendInvitePin,
  friendInvitePinState,
} from "../utils/sideGames";
import { usePinnedPoll } from "../composables/usePinnedPoll";
import { useDeadmatches } from "../composables/useDeadmatches";
import {
  toLocalDateKey,
  useOldTournaments,
} from "../composables/useOldTournaments";
import { useTournamentCostEstimate } from "../composables/useTournamentCostEstimate";
import TeamSplitProgressModal from "../components/TeamSplitProgressModal.vue";
import AiTeamSplitModal from "../components/ai/AiTeamSplitModal.vue";
import PlayerProfilePanel from "../components/PlayerProfilePanel.vue";

const toast = useToast();
const tournamentsStore = useTournamentsStore();
const authStore = useAuthStore();
const teamsStore = useTeamsStore();
const systemStore = useSystemStore();

const loading = ref(false);
const loadingMore = ref(false);
const showCreateTournamentModal = ref(false);
const showTournamentCalculationInfoModal = ref(false);
const newTournamentDate = ref("");
const activeFilter = ref("Đang diễn ra");
const filters = ["Đang diễn ra", "Giải đấu cũ"];

// Attendance tracking
const attendanceMap = ref<Map<string, TournamentPlayerAttendance>>(new Map());
const attendanceLoading = ref<Set<string>>(new Set());
const attendanceStats = ref<Map<string, TournamentAttendanceStats>>(new Map());
const pendingRegistrationTopUpAmount = ref(0);
const effectiveRegistrationBalance = computed(
  () =>
    (authStore.currentUser?.player?.money ?? 0) +
    pendingRegistrationTopUpAmount.value,
);
const cannotRegisterDueToDebt = computed(
  () => effectiveRegistrationBalance.value < 0,
);
const isRegisteringWithPendingTopUp = computed(
  () =>
    (authStore.currentUser?.player?.money ?? 0) < 0 &&
    pendingRegistrationTopUpAmount.value > 0 &&
    effectiveRegistrationBalance.value >= 0,
);
const showFriendRegistrationModal = ref(false);
const showFriendSwapModal = ref(false);
const showFriendRegistrationGuideModal = ref(false);
const showCreateFriendModal = ref(false);
const showChallengeModal = ref(false);
const showChallengePairsModal = ref(false);
const challengePairsTournamentId = ref<string | null>(null);
const friendInvitePairsTournamentId = ref<string | null>(null);
const showFriendInvitePairsModal = ref(false);
const challengeTarget = ref<any | null>(null);
const challengeTournamentId = ref<string | null>(null);
const challengeId = ref<string | null>(null);
const challengeReceived = ref(false);
const challengePendingOutgoing = ref(false);
const challengeAccepted = ref(false);
/** The viewer is the requester of a one-sided "Né cầu thủ" pairing. */
const challengeUnilateral = ref(false);
const challengeSaving = ref(false);
/** The viewer already spent the one "Né cầu thủ" use of this tournament. */
const hasUsedUnilateral = computed(() =>
  challengeTournamentId.value
    ? dodgedTournamentIds.value.has(challengeTournamentId.value)
    : false,
);
const showFriendInviteModal = ref(false);
const friendInviteTarget = ref<any | null>(null);
const friendInviteTournamentId = ref<string | null>(null);
const friendInviteReceived = ref(false);
const friendInvitePendingOutgoing = ref(false);
/** The viewer already created a normal/one-sided invite shown in the modal. */
const friendInviteUnilateral = ref(false);
const friendInviteSaving = ref(false);
const autoOpenedIncomingChallengeIds = new Set<string>();
const autoOpenedIncomingFriendInviteIds = new Set<string>();
const showChallengeBattleDetailsModal = ref(false);
const challengeBattleDetailsLoading = ref(false);
const challengeBattleTournament = ref<Tournament | null>(null);
const friendsLoading = ref(false);
const friendRegistrationSaving = ref(false);
const friendSwapMode = ref(false);
const friendSwapRequest = ref<IncomingSwapRequest | null>(null);
const friendCreateSaving = ref(false);
const editingFriendId = ref<string | null>(null);
const friendTournamentId = ref<string | null>(null);
const friends = ref<any[]>([]);
const friendSelectedIds = ref<string[]>([]);
const friendsWaitingForSwap = computed(() => {
  const details = friendTournamentId.value
    ? attendanceDetailsMap.value.get(friendTournamentId.value) || []
    : [];
  const pendingIds = new Set(
    details
      .filter((item: any) => item.swapPending)
      .map((item: any) => item.playerId),
  );
  return friends.value.filter((friend) => pendingIds.has(friend.id));
});
const pendingSwapPlayers = computed(() => {
  const details = friendTournamentId.value
    ? attendanceDetailsMap.value.get(friendTournamentId.value) || []
    : [];
  return details
    .filter((item: any) => item.swapPending && item.swapRequestId)
    .map((item: any) => ({ id: item.swapRequestId, requester: item.player }));
});
const friendField5 = ref(true);
const friendField7 = ref(true);
const friendRegistrationPitchType = computed<"FIELD_5" | "FIELD_7" | null>(
  () =>
    weeklyTournaments.value.find(
      (tournament) => tournament.id === friendTournamentId.value,
    )?.pitchType || null,
);
const setFriendRegistrationFieldsForTournament = (
  tournamentId: string,
): void => {
  const pitchType = weeklyTournaments.value.find(
    (tournament) => tournament.id === tournamentId,
  )?.pitchType;
  friendField5.value = pitchType !== "FIELD_7";
  friendField7.value = pitchType !== "FIELD_5";
};
const friendForm = ref({ name: "", position: "", yearOfBirth: 1990, tier: 0 });

// Water tracking
const waterLoading = ref<Set<string>>(new Set());
const playerWaterLoading = ref<Set<string>>(new Set());

// Bet tracking
const betLoading = ref<Set<string>>(new Set());

// Modal for attendance details
const showAttendanceModal = ref(false);
/**
 * Player profile opened from the attendance list.
 *
 * Reuses the same panel as the "Hồ sơ cầu thủ của tôi" page and the Players
 * list, so a name in the attendee list can be inspected without leaving the
 * tournament.
 */
const showPlayerProfileModal = ref(false);
const selectedProfilePlayerId = ref<string | null>(null);
const attendanceModalData = ref<TournamentAttendanceDetails[]>([]);
const attendanceDetailsMap = ref<Map<string, TournamentAttendanceDetails[]>>(
  new Map(),
);
/**
 * Tournaments where the viewer already spent their one "Né cầu thủ" use.
 *
 * The server sends this per viewer because dodge usage is private; the button is
 * disabled here only to avoid a guaranteed 400.
 */
const dodgedTournamentIds = ref<Set<string>>(new Set());
const attendanceModalTitle = ref("");
const attendanceModalType = ref<
  "attending" | "not-attending" | "betting" | "water" | "pending"
>("attending");
const attendanceModalLoading = ref(false);
const playerAttendanceLoading = ref<Set<string>>(new Set());
const attendancePlayerNameFilter = ref("");
const attendancePlayerTierFilter = ref<number | null>(null);
/** Selectable tiers (1..6.5 in half steps) for the filter and the friend form. */
const tierFilterOptions = [...TIER_VALUES];
const attendanceSortByTier = ref(false);
const teamPreviewSortByTier = ref(true);
const attendanceFieldTab = ref<"FIELD_5" | "FIELD_7">("FIELD_7");
const attendanceExclusiveField = ref(false);
const attendanceModalTournamentId = ref<string | null>(null);
const selectedPendingPlayerIds = ref<Set<string>>(new Set());
const showFieldRegistrationModal = ref(false);
const fieldRegistrationTournamentId = ref<string | null>(null);
const registrationField5 = ref(true);
const registrationField7 = ref(true);
const fieldRegistrationAddOnly = ref(false);
const fieldRegistrationExistingField5 = ref(false);
const fieldRegistrationExistingField7 = ref(false);
const fieldRegistrationPitchType = computed<"FIELD_5" | "FIELD_7" | null>(
  () =>
    weeklyTournaments.value.find(
      (tournament) => tournament.id === fieldRegistrationTournamentId.value,
    )?.pitchType || null,
);
const canConfirmFieldRegistration = computed(() =>
  fieldRegistrationAddOnly.value
    ? (registrationField5.value && !fieldRegistrationExistingField5.value) ||
      (registrationField7.value && !fieldRegistrationExistingField7.value)
    : registrationField5.value || registrationField7.value,
);

const setRegistrationFieldsForTournament = (tournamentId: string): void => {
  const pitchType = weeklyTournaments.value.find(
    (tournament) => tournament.id === tournamentId,
  )?.pitchType;
  registrationField5.value = pitchType !== "FIELD_7";
  registrationField7.value = pitchType !== "FIELD_5";
};
interface SwapCandidate {
  id: string;
  name: string;
  position: string;
  positionSecond?: string | null;
  tier: number;
  avatar?: string | null;
}
interface IncomingSwapRequest {
  id: string;
  tournamentId: string;
  requester: SwapCandidate;
  /** 1-based position in the swap queue; 1 is served first. */
  queuePosition?: number;
  /** False for everyone behind the head of the queue. */
  canAccept?: boolean;
}
const showSwapModal = ref(false);
const swapTournament = ref<Tournament | null>(null);
const swapCandidates = ref<SwapCandidate[]>([]);
const swapCandidateFilter = ref("");
const swapCandidatesLoading = ref(false);
const swapRequestSavingId = ref<string | null>(null);
const pendingSwapTargetName = ref<string | null>(null);
const incomingSwapRequests = ref<Map<string, IncomingSwapRequest[]>>(new Map());
const pendingSwapRequestTournamentIds = ref<Set<string>>(new Set());
const swapWaitlistPositions = ref<Map<string, number>>(new Map());
const swapWaitlistRetryAt = ref<Map<string, number>>(new Map());
const swapWaitlistClock = ref(Date.now());
const pendingSwapRequest = ref<IncomingSwapRequest | null>(null);
const batchAttendanceSaving = ref(false);
const attendanceDetailsLoadingIds = ref<Set<string>>(new Set());
const attendanceDetailsRequests = new Map<string, Promise<void>>();
const refreshingAttendanceLists = ref<Set<string>>(new Set());
const areAllPendingPlayersSelected = computed(() => {
  const pendingPlayers = getFilteredModalData();
  return (
    pendingPlayers.length > 0 &&
    pendingPlayers.every((item) =>
      selectedPendingPlayerIds.value.has(item.player.id),
    )
  );
});

interface TournamentMoneyHistoryItem {
  id: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  details?: Array<{ description: string; amount: number }> | null;
  player: { id: string; name: string; money?: number };
}
const showTournamentMoneyHistoryModal = ref(false);
const selectedMoneyHistoryTournament = ref<Tournament | null>(null);
const selectedMoneyHistoryPlayer = ref<{ id: string; name: string } | null>(
  null,
);
const tournamentMoneyHistory = ref<TournamentMoneyHistoryItem[]>([]);
const tournamentMoneyHistoryLoading = ref(false);
const showTournamentDebtTopUpModal = ref(false);
const tournamentDebtAmount = ref<number | null>(null);
const selectedTournamentDebtTopUpAmount = ref(100000);
const tournamentDebtTopUpSubmitting = ref(false);
const standardTopUpAmounts = [50000, 100000, 200000, 500000];
const tournamentDebtTopUpAmounts = computed(() => {
  const debtAmount = tournamentDebtAmount.value;
  return debtAmount && !standardTopUpAmounts.includes(debtAmount)
    ? [debtAmount, ...standardTopUpAmounts]
    : standardTopUpAmounts;
});

// Team generation
const teamGenerationLoading = ref(false);

// Additional Cost Modal variables
const showAdditionalCostModal = ref(false);
const selectedTournamentForCosts = ref<Tournament | null>(null);
const additionalCostForm = ref({
  description: "",
  amount: null as number | null,
});
const editingCostId = ref<string | null>(null);
const additionalCostLoading = ref(false);

const showStadiumCostModal = ref(false);
const stadiumCostTournament = ref<Tournament | null>(null);
const stadiumCostForm = ref<number | null>(null);
const stadiumCostOptions = [1700000, 1900000, 2200000, 2400000];
const stadiumCostSaving = ref(false);
const showSponsorMoneyModal = ref(false);
const sponsorMoneyTournament = ref<Tournament | null>(null);
const selectedSponsorMoney = ref(400000);
const sponsorMoneySaving = ref(false);
const sponsorMoneyOptions = [0, 400000];
const selfFundedSaving = ref(false);
const testTournamentSaving = ref(false);
const tournamentProtectionSaving = ref(false);

const showTournamentTimeModal = ref(false);
const timeTournament = ref<Tournament | null>(null);
const selectedTournamentTime = ref("19:00");
const selectedTournamentDuration = ref(90);
const tournamentTimeSaving = ref(false);
const tournamentTimeOptions = ["19:00", "19:30", "20:00"];
const tournamentDurationOptions = [
  { value: 90, label: "1h30p" },
  { value: 120, label: "2h" },
];

const showCancellationDeadlineModal = ref(false);
const cancellationDeadlineTournament = ref<Tournament | null>(null);
const selectedCancellationDeadline = ref("");
const cancellationDeadlineSaving = ref(false);
const currentTimestamp = ref(Date.now());
const cancellationDeadlineMin = computed(() =>
  toDateTimeLocalValue(new Date(currentTimestamp.value + 60_000)),
);
const cancellationDeadlineMax = computed(() =>
  cancellationDeadlineTournament.value
    ? toDateTimeLocalValue(
        new Date(
          new Date(cancellationDeadlineTournament.value.startDate).getTime() -
            60_000,
        ),
      )
    : "",
);

const showFundContributionModal = ref(false);
const showPitchTypeModal = ref(false);
const pitchTypeTournament = ref<Tournament | null>(null);
const selectedPitchType = ref<"FIELD_5" | "FIELD_7">("FIELD_7");
const fundContributionTournament = ref<Tournament | null>(null);
const fundContributionForm = ref<number | null>(null);
const fundContributionSaving = ref(false);
const fundContributionOptions = [100000, 200000, 300000, 400000, 500000];
const showMaxAttendanceModal = ref(false);
const maxAttendanceTournament = ref<Tournament | null>(null);
const selectedMaxAttendance = ref<number | null>(null);
const maxAttendanceSaving = ref(false);
const maxAttendanceOptions = [18, 21, 24, 27, 28, 32];
const showTournamentFormatModal = ref(false);
const tournamentFormatTournament = ref<Tournament | null>(null);
const selectedTournamentFormat = ref<"SCORE" | "LEAGUE">("SCORE");
const tournamentFormatSaving = ref(false);

// Confirmation Modal variables
const showEndTournamentModal = ref(false);
const endTournamentId = ref<string | null>(null);
const selectedWinningTeam = ref<any | null>(null);
const selectedLosingTeam = ref<any | null>(null);
const cancelledGkDiscountPlayerIds = ref<Set<string>>(new Set());
const endTournamentSaving = ref(false);

// Scores Modal variables
const showScoresModal = ref(false);
const scoresTournamentId = ref<string | null>(null);
const teamScores = ref<Map<string, number>>(new Map());
const expandedLeagueMatchIds = ref<Set<string>>(new Set());
const leagueMatchDetails = ref<Record<string, any>>({});
const leagueMatchLoadingIds = ref<Set<string>>(new Set());
const leagueMatchSavingIds = ref<Set<string>>(new Set());
const leagueMatchForms = ref<
  Record<
    string,
    {
      homeScore: number;
      awayScore: number;
      status: string;
      scheduledDate: string;
    }
  >
>({});
const leagueEventForms = ref<
  Record<string, { playerId: string; type: string; minute: number }>
>({});
const showLeagueMatchTimeModal = ref(false);
const leagueMatchTimeMatch = ref<any>(null);
const selectedLeagueMatchTime = ref("19:00");
const selectedLeagueMatchDuration = ref(60);
const leagueMatchTimeSaving = ref(false);
const leagueMatchDurationOptions = [
  { value: 10, label: "10 phút" },
  { value: 60, label: "1 giờ" },
];
const showLeagueMatchStatusModal = ref(false);
const leagueMatchStatusMatch = ref<any>(null);
const selectedLeagueMatchStatus = ref("SCHEDULED");
const leagueMatchStatusSaving = ref(false);
const leagueMatchStatusOptions = ["SCHEDULED", "LIVE", "COMPLETED"];
const showLeagueTeamPlayersModal = ref(false);
const leagueTeamPlayersModal = ref<{
  match: any;
  side: "HOME" | "AWAY";
  teamName: string;
} | null>(null);
const leaguePlayerActionDraft = ref<
  Record<
    string,
    { goalsAdd: number; yellow?: boolean; red?: boolean; side: "HOME" | "AWAY" }
  >
>({});
const leaguePlayerActionsSaving = ref(false);

const showDeleteTournamentModal = ref(false);
const deleteTournamentData = ref<Tournament | null>(null);
const deleteTournamentReason = ref("");
const permanentDeleteSaving = ref(false);

const showClearTeamsModal = ref(false);
const clearTeamsModalTournamentId = ref<string | null>(null);
const showTeamCountModal = ref(false);
/**
 * The shared "AI chia team" modal.
 *
 * One component instance serves both actions: `applyTournamentId` decides
 * whether it offers "Áp dụng" (the real split) or stays read-only (the test).
 */
const showAiTeamSplitModal = ref(false);
const aiTeamSplitPlayerIds = ref<string[]>([]);
const aiTeamSplitBattlePairs = ref<Array<{ firstId: string; secondId: string }>>([]);
const aiTeamSplitApplyTournamentId = ref<string | null>(null);
// Kept separately because `teamCountModalTournamentId` is cleared when the team
// count modal closes, while the AI modal still needs the tournament to enforce
// the accepted challenge and friend-invite pairs.
const aiTeamSplitTournamentId = ref<string | null>(null);
const aiTeamSplitApplyField = ref<'FIELD_5' | 'FIELD_7' | null>(null);
const teamCountModalTournamentId = ref<string | null>(null);
const selectedTeamCount = ref<2 | 3 | 4>(2);
const teamCountOptions: Array<2 | 3 | 4> = [2, 3, 4];
const selectedTeamField = ref<"FIELD_5" | "FIELD_7">("FIELD_5");
const showLiveTeamSplitModal = ref(false);
const liveTeamSplitTeams = ref<any[][]>([]);
const liveTeamSplitTitle = ref("Phân loại theo Tier");
const liveTeamSplitDescription = ref(
  "Tách cầu thủ thành các nhóm để chuẩn bị chia đội.",
);
const liveTeamSplitThought = ref("AI đang phân tích danh sách cầu thủ...");
const liveTeamSplitStage = ref(1);
const liveTeamSplitDone = ref(false);
const liveSplitAllPlayers = ref<any[]>([]);
const liveSplitDepartingPlayerIds = ref<Set<string>>(new Set());
const liveSplitProcessedPlayerIds = ref<Set<string>>(new Set());
const liveMobileAiWords = ref<string[]>([]);
const liveDesktopAiWords = ref<string[]>([]);
const liveAiSequence = ref(0);
const liveTeamSplitModalRef = ref<{
  scrollToAiThought: () => Promise<void>;
  scrollToElement: (
    element: HTMLElement | null,
    alignment?: "start" | "center",
  ) => Promise<void>;
} | null>(null);
const liveTierGroupRefs = ref<Record<string, HTMLElement | null>>({});
const liveTeamRefs = ref<Record<number, HTMLElement | null>>({});
const liveTeamSplitContentRef = ref<HTMLElement | null>(null);
const liveAiThoughtRef = ref<HTMLElement | null>(null);
const showLivePreviewResultModal = ref(false);
const livePreviewMode = ref(false);
const livePlayerStatsInsights = ref<
  Record<
    string,
    { wins: number; losses: number; contribution: number; attendance: number }
  >
>({});
const mobileTeamPreviewField = ref<"FIELD_5" | "FIELD_7">("FIELD_5");

const showDeleteCostModal = ref(false);
const deleteCostId = ref<string | null>(null);

// Computed properties for additional costs
const currentAdditionalCosts = computed(() => {
  const tournamentId = selectedTournamentForCosts.value?.id;
  return tournamentId
    ? systemStore.additionalCosts.filter(
        (cost) => cost.tournamentId === tournamentId,
      )
    : [];
});
const totalAdditionalCosts = computed(() =>
  currentAdditionalCosts.value.reduce((total, cost) => total + cost.amount, 0),
);

// Form validation computed property
const isFormValid = computed(() => {
  const descriptionValid =
    additionalCostForm.value.description.trim().length >= 3;
  const amountValid =
    additionalCostForm.value.amount !== null &&
    additionalCostForm.value.amount !== undefined &&
    typeof additionalCostForm.value.amount === "number" &&
    !isNaN(additionalCostForm.value.amount) &&
    additionalCostForm.value.amount > 0;
  return descriptionValid && amountValid;
});


const nextMonday = computed(() => {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.

  if (dayOfWeek === 1) {
    // Today is Monday
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  } else {
    // Calculate next Monday
    const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    const nextMondayDate = new Date(today);
    nextMondayDate.setDate(today.getDate() + daysUntilMonday);
    return new Date(
      nextMondayDate.getFullYear(),
      nextMondayDate.getMonth(),
      nextMondayDate.getDate(),
    );
  }
});

// Get tournaments filtered for weekly tournaments
const weeklyTournaments = computed(() => {
  return tournamentsStore.tournaments.filter(
    (tournament) => tournament.type === "WEEKLY",
  );
});

const getTournamentById = (
  tournamentId: string | null,
): Tournament | undefined => {
  if (!tournamentId) return undefined;
  return (
    weeklyTournaments.value.find((item) => item.id === tournamentId) ||
    oldTournaments.value.find((item) => item.id === tournamentId)
  );
};

const isSelfFundedTournament = (tournamentId: string | null): boolean =>
  Boolean(getTournamentById(tournamentId)?.selfFunded);

// Get ongoing tournaments (filter by status = 'UPCOMING' or 'ONGOING')
const ongoingTournaments = computed(() => {
  return weeklyTournaments.value
    .filter(
      (tournament) =>
        tournament.status === "UPCOMING" || tournament.status === "ONGOING",
    )
    .slice()
    .sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
});

const calculationInfoTournament = ref<Tournament | null>(null);

const openTournamentCalculationInfoModal = (tournament: Tournament): void => {
  calculationInfoTournament.value = tournament;
  showTournamentCalculationInfoModal.value = true;
};

const minimumSelectableDate = computed(() => toLocalDateKey(new Date()));

const isAttendanceLimitReached = (tournament: Tournament): boolean => {
  const limit = tournament.maxAttendance;
  if (!limit) return false;
  const stats = getAttendanceStats(tournament.id);
  return (
    (stats?.field5Count || 0) >= limit || (stats?.field7Count || 0) >= limit
  );
};

const attendanceLimitMessage = (tournament: Tournament): string => {
  const limit = tournament.maxAttendance || 0;
  const stats = getAttendanceStats(tournament.id);
  const fullFields = [
    (stats?.field5Count || 0) >= limit ? "Sân 5" : "",
    (stats?.field7Count || 0) >= limit ? "Sân 7" : "",
  ].filter(Boolean);
  return `${fullFields.join(" và ")} đã đạt giới hạn ${limit} cầu thủ`;
};

const formatDate = (date: string | Date): string => {
  if (!date) return "Không có";
  try {
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "Ngày không hợp lệ";
  }
};

const formatTime = (date: string | Date): string => {
  if (!date) return "Không có";
  try {
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Giờ không hợp lệ";
  }
};

const formatTournamentTimeRange = (tournament: Tournament): string => {
  const startDate = new Date(tournament.startDate);
  if (Number.isNaN(startDate.getTime())) return "Giờ không hợp lệ";
  const storedEndDate = tournament.endDate
    ? new Date(tournament.endDate)
    : null;
  const endDate =
    storedEndDate && storedEndDate.getTime() > startDate.getTime()
      ? storedEndDate
      : new Date(startDate.getTime() + 90 * 60_000);
  return `${formatTime(startDate)}-${formatTime(endDate)}`;
};

const toDateTimeLocalValue = (date: Date): string => {
  const adjustedDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000,
  );
  return adjustedDate.toISOString().slice(0, 16);
};

const formatCancellationDeadline = (
  deadline?: string | Date | null,
): string => {
  if (!deadline) return "Chưa đặt";
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return "Chưa đặt";
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const weekdays = [
    "Chủ nhật",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
  ];
  return `${hours}h${minutes ? String(minutes).padStart(2, "0") : ""} ${weekdays[date.getDay()]}`;
};

const getCancellationDeadlineBadgeText = (tournament: Tournament): string => {
  // Reading the ref registers a dependency so the label updates every tick.
  void currentTimestamp.value;
  const deadline = new Date(
    tournament.cancellationDeadline ||
      getDefaultCancellationDeadline(tournament.startDate),
  );
  if (!Number.isNaN(deadline.getTime()) && deadline.getTime() <= Date.now())
    return "ĐÃ CHỐT";
  return `Chốt hủy: ${formatCancellationDeadline(deadline)}`;
};

const isUserCancellationLocked = (tournament: Tournament): boolean => {
  return authStore.hasRole("user") && isCancellationDeadlinePassed(tournament);
};

const isCancellationDeadlinePassed = (tournament: Tournament): boolean => {
  // Reading the ref registers a dependency so the label updates every tick.
  void currentTimestamp.value;
  return (
    new Date(
      tournament.cancellationDeadline ||
        getDefaultCancellationDeadline(tournament.startDate),
    ).getTime() < Date.now()
  );
};

const hasTournamentStarted = (tournamentId: string): boolean => {
  // Reading the ref registers a dependency so the label updates every tick.
  void currentTimestamp.value;
  const tournament = getTournamentById(tournamentId);
  if (!tournament || tournament.status === "COMPLETED") return false;
  return new Date(tournament.startDate).getTime() < Date.now();
};

const formatRegistrationTime = (date: string | Date): string => {
  try {
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
    });
  } catch {
    return "";
  }
};

const formatNextMonday = (date: Date): string => {
  return date.toLocaleDateString("vi-VN", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "UPCOMING":
      return "bg-blue-100 text-blue-800";
    case "ONGOING":
      return "bg-green-100 text-green-800";
    case "COMPLETED":
      return "bg-gray-100 text-gray-800";
    case "DELETED":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const hidesSideGames = (tournament?: Tournament | null): boolean =>
  Boolean(tournament?.isTest || tournament?.format === "LEAGUE");

/**
 * "Rủ bạn" is allowed in every real format, including League. It stays hidden
 * only for test tournaments, where side games are disabled entirely.
 */
const hidesFriendInvites = (tournament?: Tournament | null): boolean =>
  Boolean(tournament?.isTest);

const supportsWaterAndBet = (tournament?: Tournament | null): boolean =>
  !tournament?.isTest;

const findOngoingTournamentByMatchId = (
  matchId: string,
): Tournament | undefined =>
  ongoingTournaments.value.find((tournament) =>
    (tournament.matches || []).some((match: any) => match.id === matchId),
  );

const patchOngoingMatch = (matchId: string, updated: any): void => {
  ongoingTournaments.value.forEach((tournament) => {
    const match = (tournament.matches || []).find(
      (item: any) => item.id === matchId,
    );
    if (match) Object.assign(match, updated);
  });
};

const leagueMatchEvents = (matchId: string, types: string[]): any[] => {
  const detailEvents = leagueMatchDetails.value[matchId]?.events;
  const summaryEvents =
    (findOngoingTournamentByMatchId(matchId)?.matches || []).find(
      (match: any) => match.id === matchId,
    )?.events || [];
  return (detailEvents || summaryEvents).filter((event: any) =>
    types.includes(event.type),
  );
};

const leagueMatchEventsByTeam = (
  matchId: string,
  side: string,
  types: string[],
): any[] =>
  leagueMatchEvents(matchId, types).filter((event: any) => event.team === side);

const formatLeagueMatchTime = (match: any): string =>
  `${formatRegistrationTime(match.scheduledDate)} · ${match.durationMinutes === 10 ? "10 phút" : "1 giờ"}`;

const smoothScrollToLeagueMatch = (matchId: string): Promise<void> => {
  const element = document.getElementById(`league-match-${matchId}`);
  if (!element) return Promise.resolve();
  const start = window.scrollY;
  const target = Math.max(0, start + element.getBoundingClientRect().top - 12);
  const duration = 1500;
  const startedAt = performance.now();
  return new Promise((resolve) => {
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      window.scrollTo({ top: start + (target - start) * eased });
      if (progress < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
};

const getLeagueMatchStatusBadge = (status: string): string => {
  if (status === "SCHEDULED") return "bg-blue-100 text-blue-800";
  if (status === "LIVE") return "bg-green-100 text-green-800";
  return "bg-gray-100 text-gray-800";
};

const openLeagueMatchStatusModal = (match: any): void => {
  leagueMatchStatusMatch.value = match;
  selectedLeagueMatchStatus.value = match.status;
  showLeagueMatchStatusModal.value = true;
};

const closeLeagueMatchStatusModal = (): void => {
  showLeagueMatchStatusModal.value = false;
  leagueMatchStatusMatch.value = null;
};

const saveLeagueMatchStatus = async (): Promise<void> => {
  const match = leagueMatchStatusMatch.value;
  if (!match || leagueMatchStatusSaving.value) return;
  leagueMatchStatusSaving.value = true;
  try {
    const response = await apiClient.updateMatch(match.id, {
      status: selectedLeagueMatchStatus.value,
      homeScore: leagueMatchTeamGoalCount(match.id, "HOME"),
      awayScore: leagueMatchTeamGoalCount(match.id, "AWAY"),
    });
    const updated = response.data as any;
    leagueMatchDetails.value = {
      ...leagueMatchDetails.value,
      [match.id]: updated,
    };
    patchOngoingMatch(match.id, updated);
    const form = leagueMatchForms.value[match.id];
    if (form) form.status = updated.status;
    toast.success("Đã cập nhật trạng thái trận đấu");
    closeLeagueMatchStatusModal();
    if (updated.status === "LIVE") {
      expandedLeagueMatchIds.value = new Set([
        ...expandedLeagueMatchIds.value,
        match.id,
      ]);
      await loadLeagueMatchDetail(match.id);
      await nextTick();
      await smoothScrollToLeagueMatch(match.id);
    } else if (updated.status === "COMPLETED") {
      const expanded = new Set(expandedLeagueMatchIds.value);
      expanded.delete(match.id);
      expandedLeagueMatchIds.value = expanded;
    }
  } catch (error: any) {
    toast.error(error.message || "Không thể cập nhật trạng thái trận đấu");
  } finally {
    leagueMatchStatusSaving.value = false;
  }
};

const increaseLeagueMatchScore = (
  matchId: string,
  side: "home" | "away",
): void => {
  const form = leagueMatchForms.value[matchId];
  if (form) form[side === "home" ? "homeScore" : "awayScore"] += 1;
};

const decreaseLeagueMatchScore = (
  matchId: string,
  side: "home" | "away",
): void => {
  const form = leagueMatchForms.value[matchId];
  const key = side === "home" ? "homeScore" : "awayScore";
  if (form && form[key] > 0) form[key] -= 1;
};

const openLeagueMatchTimeModal = (match: any): void => {
  const date = new Date(match.scheduledDate);
  selectedLeagueMatchTime.value = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  selectedLeagueMatchDuration.value = match.durationMinutes === 10 ? 10 : 60;
  leagueMatchTimeMatch.value = match;
  showLeagueMatchTimeModal.value = true;
};

const closeLeagueMatchTimeModal = (): void => {
  showLeagueMatchTimeModal.value = false;
  leagueMatchTimeMatch.value = null;
};

const adjustLeagueMatchTime = (minutesToAdjust: number): void => {
  const [hours, minutes] = selectedLeagueMatchTime.value.split(":").map(Number);
  const totalMinutes =
    (((hours * 60 + minutes + minutesToAdjust) % 1440) + 1440) % 1440;
  selectedLeagueMatchTime.value = `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
};

const saveLeagueMatchTime = async (): Promise<void> => {
  const match = leagueMatchTimeMatch.value;
  if (!match || leagueMatchTimeSaving.value) return;
  const date = new Date(match.scheduledDate);
  const [hours, minutes] = selectedLeagueMatchTime.value.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  leagueMatchTimeSaving.value = true;
  try {
    const response = await apiClient.updateMatch(match.id, {
      scheduledDate: date.toISOString(),
      durationMinutes: selectedLeagueMatchDuration.value,
    });
    const updated = response.data as any;
    leagueMatchDetails.value = {
      ...leagueMatchDetails.value,
      [match.id]: updated,
    };
    patchOngoingMatch(match.id, updated);
    toast.success("Đã cập nhật giờ thi đấu");
    closeLeagueMatchTimeModal();
  } catch (error: any) {
    toast.error(error.message || "Không thể cập nhật giờ thi đấu");
  } finally {
    leagueMatchTimeSaving.value = false;
  }
};

const leagueMatchPlayers = (match: any, tournament: Tournament): any[] => {
  const teamIds = new Set([
    match.homeTeamId || match.homeTeam?.id,
    match.awayTeamId || match.awayTeam?.id,
  ]);
  return getTournamentTeams(tournament)
    .filter((team: any) => teamIds.has(team.id))
    .flatMap((team: any) => team.players || []);
};

const leagueModalTeamPlayers = computed(() => {
  const modal = leagueTeamPlayersModal.value;
  const tournament = modal
    ? findOngoingTournamentByMatchId(modal.match.id)
    : null;
  if (!modal || !tournament) return [];
  const teamId =
    modal.side === "HOME"
      ? modal.match.homeTeamId || modal.match.homeTeam?.id
      : modal.match.awayTeamId || modal.match.awayTeam?.id;
  return (
    getTournamentTeams(tournament).find((team: any) => team.id === teamId)
      ?.players || []
  );
});

const openLeagueTeamPlayersModal = async (
  match: any,
  side: "HOME" | "AWAY" | string,
): Promise<void> => {
  const team = side === "HOME" ? match.homeTeam : match.awayTeam;
  leagueTeamPlayersModal.value = {
    match,
    side: side as "HOME" | "AWAY",
    teamName: displayTeamName(team.name),
  };
  leaguePlayerActionDraft.value = {};
  showLeagueTeamPlayersModal.value = true;
  await loadLeagueMatchDetail(match.id);
};

const closeLeagueTeamPlayersModal = (): void => {
  showLeagueTeamPlayersModal.value = false;
  leagueTeamPlayersModal.value = null;
  leaguePlayerActionDraft.value = {};
};

const leaguePlayerHasEvent = (
  matchId: string,
  playerId: string,
  type: string,
): boolean =>
  leagueMatchEvents(matchId, [type]).some(
    (event: any) => event.playerId === playerId,
  );

const leaguePlayerDraftKey = (matchId: string, playerId: string): string =>
  `${matchId}:${playerId}`;

const getLeaguePlayerDraft = (
  matchId: string,
  playerId: string,
  side: "HOME" | "AWAY",
) => {
  const key = leaguePlayerDraftKey(matchId, playerId);
  if (!leaguePlayerActionDraft.value[key]) {
    leaguePlayerActionDraft.value[key] = { goalsAdd: 0, side };
  }
  return leaguePlayerActionDraft.value[key];
};

const leaguePlayerGoalCount = (matchId: string, playerId: string): number =>
  leagueMatchEvents(matchId, ["GOAL"]).filter(
    (event: any) => event.playerId === playerId,
  ).length +
  (leaguePlayerActionDraft.value[leaguePlayerDraftKey(matchId, playerId)]
    ?.goalsAdd || 0);

const leagueMatchTeamGoalCount = (
  matchId: string,
  side: "HOME" | "AWAY",
): number => {
  const persistedGoals = leagueMatchEvents(matchId, [
    "GOAL",
    "OWN_GOAL",
  ]).reduce((count: number, event: any) => {
    if (event.type === "GOAL" && event.team === side) return count + 1;
    if (event.type === "OWN_GOAL" && event.team !== side) return count + 1;
    return count;
  }, 0);
  const draftGoals = Object.values(leaguePlayerActionDraft.value)
    .filter((draft) => draft.side === side)
    .reduce((count, draft) => count + draft.goalsAdd, 0);
  return persistedGoals + draftGoals;
};

const addLeaguePlayerGoal = (
  match: any,
  player: any,
  side: "HOME" | "AWAY",
): void => {
  getLeaguePlayerDraft(match.id, player.id, side).goalsAdd += 1;
};

const isLeaguePlayerCardActive = (
  matchId: string,
  playerId: string,
  type: "YELLOW_CARD" | "RED_CARD",
): boolean => {
  const draft =
    leaguePlayerActionDraft.value[leaguePlayerDraftKey(matchId, playerId)];
  const key = type === "YELLOW_CARD" ? "yellow" : "red";
  return draft?.[key] ?? leaguePlayerHasEvent(matchId, playerId, type);
};

const toggleLeaguePlayerCard = (
  match: any,
  player: any,
  side: "HOME" | "AWAY",
  type: "YELLOW_CARD" | "RED_CARD",
): void => {
  const draft = getLeaguePlayerDraft(match.id, player.id, side);
  if (type === "YELLOW_CARD")
    draft.yellow = !isLeaguePlayerCardActive(match.id, player.id, type);
  else draft.red = !isLeaguePlayerCardActive(match.id, player.id, type);
};

const hasLeaguePlayerActionChanges = computed(() =>
  Object.values(leaguePlayerActionDraft.value).some(
    (draft) =>
      draft.goalsAdd > 0 ||
      draft.yellow !== undefined ||
      draft.red !== undefined,
  ),
);

const saveLeaguePlayerActions = async (): Promise<void> => {
  const modal = leagueTeamPlayersModal.value;
  if (!modal || leaguePlayerActionsSaving.value) return;
  leaguePlayerActionsSaving.value = true;
  try {
    for (const [key, draft] of Object.entries(leaguePlayerActionDraft.value)) {
      const [, playerId] = key.split(":");
      for (let goal = 0; goal < draft.goalsAdd; goal += 1) {
        await apiClient.addMatchEvent(modal.match.id, {
          playerId,
          type: "GOAL",
          minute: 0,
          team: draft.side,
        });
      }
      for (const [type, desired] of [
        ["YELLOW_CARD", draft.yellow],
        ["RED_CARD", draft.red],
      ] as const) {
        if (desired === undefined) continue;
        const current = leagueMatchEvents(modal.match.id, [type]).find(
          (event: any) => event.playerId === playerId,
        );
        if (desired && !current)
          await apiClient.addMatchEvent(modal.match.id, {
            playerId,
            type,
            minute: 0,
            team: draft.side,
          });
        if (!desired && current)
          await apiClient.deleteMatchEvent(modal.match.id, current.id);
      }
    }
    await loadLeagueMatchDetail(modal.match.id);
    const homeScore = leagueMatchTeamGoalCount(modal.match.id, "HOME");
    const awayScore = leagueMatchTeamGoalCount(modal.match.id, "AWAY");
    const scoreResponse = await apiClient.updateMatch(modal.match.id, {
      homeScore,
      awayScore,
    });
    const updatedMatch = scoreResponse.data as any;
    leagueMatchDetails.value = {
      ...leagueMatchDetails.value,
      [modal.match.id]: updatedMatch,
    };
    patchOngoingMatch(modal.match.id, updatedMatch);
    leaguePlayerActionDraft.value = {};
    toast.success("Đã lưu diễn biến cầu thủ");
    closeLeagueTeamPlayersModal();
  } catch (error: any) {
    toast.error(error.message || "Không thể lưu diễn biến cầu thủ");
  } finally {
    leaguePlayerActionsSaving.value = false;
  }
};

const loadLeagueMatchDetail = async (matchId: string): Promise<void> => {
  const loading = new Set(leagueMatchLoadingIds.value);
  loading.add(matchId);
  leagueMatchLoadingIds.value = loading;
  try {
    const response = await apiClient.getMatch(matchId);
    const match = response.data as any;
    leagueMatchDetails.value = {
      ...leagueMatchDetails.value,
      [matchId]: match,
    };
    leagueMatchForms.value = {
      ...leagueMatchForms.value,
      [matchId]: {
        homeScore: match.homeScore ?? 0,
        awayScore: match.awayScore ?? 0,
        status: match.status,
        scheduledDate: toDateTimeLocalValue(new Date(match.scheduledDate)),
      },
    };
    leagueEventForms.value = {
      ...leagueEventForms.value,
      [matchId]: leagueEventForms.value[matchId] || {
        playerId: "",
        type: "GOAL",
        minute: 0,
      },
    };
  } catch (error: any) {
    toast.error(error.message || "Không thể tải chi tiết trận đấu");
  } finally {
    const nextLoading = new Set(leagueMatchLoadingIds.value);
    nextLoading.delete(matchId);
    leagueMatchLoadingIds.value = nextLoading;
  }
};

const toggleLeagueMatch = async (matchId: string): Promise<void> => {
  const expanded = new Set(expandedLeagueMatchIds.value);
  if (expanded.has(matchId)) expanded.delete(matchId);
  else {
    expanded.add(matchId);
    expandedLeagueMatchIds.value = expanded;
    await loadLeagueMatchDetail(matchId);
    return;
  }
  expandedLeagueMatchIds.value = expanded;
};

const saveLeagueMatch = async (matchId: string): Promise<void> => {
  const form = leagueMatchForms.value[matchId];
  if (!form) return;
  const saving = new Set(leagueMatchSavingIds.value);
  saving.add(matchId);
  leagueMatchSavingIds.value = saving;
  try {
    const response = await apiClient.updateMatch(matchId, {
      homeScore: Number(form.homeScore),
      awayScore: Number(form.awayScore),
      status: form.status,
      scheduledDate: new Date(form.scheduledDate).toISOString(),
    });
    const updated = response.data as any;
    leagueMatchDetails.value = {
      ...leagueMatchDetails.value,
      [matchId]: updated,
    };
    patchOngoingMatch(matchId, updated);
    toast.success("Đã cập nhật trận đấu");
  } catch (error: any) {
    toast.error(error.message || "Không thể cập nhật trận đấu");
  } finally {
    const nextSaving = new Set(leagueMatchSavingIds.value);
    nextSaving.delete(matchId);
    leagueMatchSavingIds.value = nextSaving;
  }
};

const addLeagueMatchEvent = async (
  match: any,
  tournament: Tournament,
): Promise<void> => {
  const form = leagueEventForms.value[match.id];
  if (!form?.playerId) return;
  const homeTeam = getTournamentTeams(tournament).find(
    (team: any) => team.id === (match.homeTeamId || match.homeTeam?.id),
  );
  const team = (homeTeam?.players || []).some(
    (player: any) => player.id === form.playerId,
  )
    ? "HOME"
    : "AWAY";
  try {
    await apiClient.addMatchEvent(match.id, {
      ...form,
      minute: Number(form.minute),
      team,
    });
    leagueEventForms.value = {
      ...leagueEventForms.value,
      [match.id]: { playerId: "", type: "GOAL", minute: 0 },
    };
    await loadLeagueMatchDetail(match.id);
    toast.success("Đã thêm diễn biến trận đấu");
  } catch (error: any) {
    toast.error(error.message || "Không thể thêm diễn biến");
  }
};

const deleteLeagueMatchEvent = async (
  matchId: string,
  eventId: string,
): Promise<void> => {
  try {
    await apiClient.deleteMatchEvent(matchId, eventId);
    await loadLeagueMatchDetail(matchId);
    toast.success("Đã xóa diễn biến trận đấu");
  } catch (error: any) {
    toast.error(error.message || "Không thể xóa diễn biến");
  }
};

// Attendance functions
const fetchAttendance = async (tournamentId: string): Promise<void> => {
  try {
    const response = await apiClient.get<TournamentPlayerAttendance>(
      `/tournaments/${tournamentId}/attendance`,
    );
    if (response.success) {
      // If response.data is empty object {}, user has no player record
      if (response.data && Object.keys(response.data).length > 0) {
        attendanceMap.value.set(tournamentId, response.data);
      } else {
        // User has no player record, set a special marker
        const noPlayerMarker = {
          id: "",
          tournamentId,
          playerId: "",
          status: "NO_PLAYER" as any,
          withWater: false,
          bet: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        attendanceMap.value.set(tournamentId, noPlayerMarker);
      }
    }
  } catch (err: any) {
    console.error("Fetch attendance error:", err);
    // Silent error for attendance fetch - we don't want to spam the user with toasts
  }
};

const openFriendRegistration = async (tournamentId: string): Promise<void> => {
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi đăng ký dùm bạn",
    );
    return;
  }
  friendSwapMode.value = false;
  friendTournamentId.value = tournamentId;
  setFriendRegistrationFieldsForTournament(tournamentId);
  friendsLoading.value = true;
  showFriendRegistrationModal.value = true;
  try {
    const response = await apiClient.getMyFriends();
    if (!response.success)
      throw new Error(response.error || "Không thể tải danh sách bạn");
    friends.value = (response.data || []) as any[];
    friendSelectedIds.value =
      friends.value.length === 1 ? [friends.value[0].id] : [];
  } catch (error: any) {
    toast.error(error.message || "Không thể tải danh sách bạn");
  } finally {
    friendsLoading.value = false;
  }
};

const openFriendSwap = async (tournamentId: string): Promise<void> => {
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi swap dùm bạn",
    );
    return;
  }
  friendTournamentId.value = tournamentId;
  friendSelectedIds.value = [];
  friendSwapRequest.value = null;
  friendsLoading.value = true;
  showFriendSwapModal.value = true;
  try {
    const response = await apiClient.getMyFriends();
    if (!response.success) throw new Error(response.error);
    friends.value = (response.data || []) as any[];
    await Promise.all([
      fetchAttendanceDetails(tournamentId),
      fetchIncomingSwapRequests(tournamentId),
    ]);
  } catch (error: any) {
    toast.error(error.message || "Không thể tải danh sách bạn");
  } finally {
    friendsLoading.value = false;
  }
};

const openFriendSwapAcceptance = async (
  tournamentId: string,
  request: IncomingSwapRequest,
): Promise<void> => {
  friendSwapRequest.value = request;
  await openFriendSwap(tournamentId);
  friendSwapRequest.value = request;
};

const toggleFriend = (id: string): void => {
  if (friends.value.length === 1) return;
  friendSelectedIds.value = friendSelectedIds.value.includes(id)
    ? friendSelectedIds.value.filter((item) => item !== id)
    : [...friendSelectedIds.value, id];
};

const openEditFriend = (friend: any): void => {
  editingFriendId.value = friend.id;
  friendForm.value = {
    name: friend.name,
    position: friend.position,
    yearOfBirth: friend.yearOfBirth,
    tier: friend.tier,
  };
  showCreateFriendModal.value = true;
};

const closeFriendForm = (): void => {
  showCreateFriendModal.value = false;
  editingFriendId.value = null;
  friendForm.value = { name: "", position: "", yearOfBirth: 1990, tier: 0 };
};

const saveFriend = async (): Promise<void> => {
  if (editingFriendId.value) {
    if (
      !friendForm.value.name ||
      !friendForm.value.position ||
      !friendForm.value.yearOfBirth ||
      !friendForm.value.tier
    )
      return;
    friendCreateSaving.value = true;
    try {
      const response = await apiClient.updateFriend(
        editingFriendId.value,
        friendForm.value,
      );
      if (!response.success || !response.data)
        throw new Error(response.error || "Không thể cập nhật bạn");
      friends.value = friends.value.map((friend) =>
        friend.id === editingFriendId.value ? response.data : friend,
      );
      closeFriendForm();
      toast.success("Đã cập nhật bạn");
    } catch (error: any) {
      toast.error(
        error.response?.data?.error || error.message || "Không thể cập nhật bạn",
      );
    } finally {
      friendCreateSaving.value = false;
    }
    return;
  }
  await createFriend();
};

const createFriend = async (): Promise<void> => {
  if (
    !friendForm.value.name ||
    !friendForm.value.position ||
    !friendForm.value.yearOfBirth ||
    !friendForm.value.tier
  )
    return;
  friendCreateSaving.value = true;
  try {
    const response = await apiClient.createFriend(friendForm.value);
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể tạo bạn mới");
    const createdFriend = response.data as any;
    friends.value = [...friends.value, createdFriend];
    friendSelectedIds.value = [createdFriend.id];
    closeFriendForm();
    toast.success("Đã tạo bạn mới");
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || error.message || "Không thể tạo bạn mới",
    );
  } finally {
    friendCreateSaving.value = false;
  }
};

const registerFriends = async (): Promise<void> => {
  if (!friendTournamentId.value || !friendSelectedIds.value.length) return;
  friendRegistrationSaving.value = true;
  try {
    const response = await apiClient.registerFriendsForTournament(
      friendTournamentId.value,
      friendSelectedIds.value,
      friendField5.value,
      friendField7.value,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể đăng ký cho bạn");
    showFriendRegistrationModal.value = false;
    showFriendSwapModal.value = false;
    await Promise.all([
      fetchAttendance(friendTournamentId.value),
      fetchAttendanceStats(friendTournamentId.value),
      fetchAttendanceDetails(friendTournamentId.value),
    ]);
    toast.success("Đã đăng ký cho bạn");
  } catch (error: any) {
    toast.error(error.message || "Không thể đăng ký cho bạn");
  } finally {
    friendRegistrationSaving.value = false;
  }
};

const requestFriendSwap = async (): Promise<void> => {
  if (!friendTournamentId.value || !friendSelectedIds.value.length) return;
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi swap dùm bạn",
    );
    return;
  }
  friendRegistrationSaving.value = true;
  try {
    for (const playerId of friendSelectedIds.value) {
      const response = await apiClient.createSwapRequest(
        friendTournamentId.value,
        playerId,
      );
      if (!response.success)
        throw new Error(response.error || "Không thể gửi yêu cầu swap");
    }
    showFriendRegistrationModal.value = false;
    await Promise.all([
      fetchAttendanceDetails(friendTournamentId.value),
      fetchIncomingSwapRequests(friendTournamentId.value),
    ]);
    toast.success("Đã gửi yêu cầu swap cho bạn");
  } catch (error: any) {
    toast.error(error.message || "Không thể gửi yêu cầu swap cho bạn");
  } finally {
    friendRegistrationSaving.value = false;
  }
};

const acceptSwapForFriend = async (): Promise<void> => {
  if (
    !friendTournamentId.value ||
    !friendSwapRequest.value ||
    friendSelectedIds.value.length !== 1
  )
    return;
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi swap dùm bạn",
    );
    return;
  }
  friendRegistrationSaving.value = true;
  try {
    const response = await apiClient.acceptSwapRequest(
      friendTournamentId.value,
      friendSwapRequest.value.id,
      true,
      true,
      friendSelectedIds.value[0],
    );
    if (!response.success)
      throw new Error(response.error || "Không thể xác nhận swap");
    showFriendRegistrationModal.value = false;
    await fetchData();
    toast.success("Đã swap dùm bạn");
  } catch (error: any) {
    toast.error(error.message || "Không thể xác nhận swap");
  } finally {
    friendRegistrationSaving.value = false;
    friendSwapRequest.value = null;
  }
};

const normalizeSwapText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLocaleLowerCase("vi");

const filteredSwapCandidates = computed(() => {
  const query = normalizeSwapText(swapCandidateFilter.value.trim());
  return query
    ? swapCandidates.value.filter((player) =>
        normalizeSwapText(player.name).includes(query),
      )
    : swapCandidates.value;
});

const getIncomingSwapRequests = (
  tournamentId: string,
): IncomingSwapRequest[] => {
  const requests = incomingSwapRequests.value.get(tournamentId) || [];
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const currentPlayerId =
    authStore.currentUser?.player?.id || authStore.currentUser?.playerId;
  const pending = details
    .filter(
      (item: any) =>
        item.swapPending &&
        item.swapRequestId &&
        item.playerId !== currentPlayerId,
    )
    .map((item: any) => ({
      id: item.swapRequestId,
      tournamentId,
      requester: item.player,
    }));
  return [
    ...requests,
    ...pending.filter(
      (item: IncomingSwapRequest) =>
        !requests.some((request) => request.id === item.id),
    ),
  ];
};
const hasPendingSwapRequest = (tournamentId: string): boolean =>
  pendingSwapRequestTournamentIds.value.has(tournamentId);
const getSwapWaitlistPosition = (tournamentId: string): number =>
  swapWaitlistPositions.value.get(tournamentId) || 0;
const isSwapWaitlistCooldownActive = (tournamentId: string): boolean =>
  (swapWaitlistRetryAt.value.get(tournamentId) || 0) > swapWaitlistClock.value;
const swapWaitlistCooldownLabel = (tournamentId: string): string => {
  const remainingMs =
    (swapWaitlistRetryAt.value.get(tournamentId) || 0) -
    swapWaitlistClock.value;
  return remainingMs > 0
    ? `Đăng ký hàng chờ (${Math.ceil(remainingMs / 60000)} phút)`
    : "Đăng ký hàng chờ";
};
const isUserRegisteredForSelectedField = (tournament: Tournament): boolean => {
  const attendance = attendanceMap.value.get(tournament.id);
  if (attendance?.status !== "ATTEND") return false;
  if (tournament.pitchType === "FIELD_5") return attendance.field5 !== false;
  if (tournament.pitchType === "FIELD_7") return attendance.field7 !== false;
  return true;
};

const canRequestSwap = (tournament: Tournament): boolean =>
  tournament.status === "UPCOMING" &&
  getTournamentTeams(tournament).length === 0 &&
  isUserRegisteredForSelectedField(tournament) &&
  isUserCancellationLocked(tournament) &&
  !cannotRegisterDueToDebt.value;

const canJoinSwapWaitlist = (tournament: Tournament): boolean =>
  tournament.status === "UPCOMING" &&
  getTournamentTeams(tournament).length === 0 &&
  getUserAttendanceStatus(tournament.id) !== "ATTEND" &&
  isUserCancellationLocked(tournament) &&
  Boolean(authStore.currentUser?.player) &&
  !cannotRegisterDueToDebt.value;

const fetchIncomingSwapRequests = async (
  tournamentId: string,
): Promise<void> => {
  try {
    const response = await apiClient.getMySwapRequests(tournamentId);
    if (!response.success) return;
    const data = (response.data || {}) as {
      requests?: IncomingSwapRequest[];
      myPending?: boolean;
      waitingPosition?: number;
      waitlistRetryAt?: string | null;
    };
    const updatedRequests = new Map(incomingSwapRequests.value);
    updatedRequests.set(tournamentId, data.requests || []);
    incomingSwapRequests.value = updatedRequests;
    const pendingTournamentIds = new Set(pendingSwapRequestTournamentIds.value);
    if (data.myPending) pendingTournamentIds.add(tournamentId);
    else pendingTournamentIds.delete(tournamentId);
    pendingSwapRequestTournamentIds.value = pendingTournamentIds;
    const waitlistPositions = new Map(swapWaitlistPositions.value);
    if (data.waitingPosition)
      waitlistPositions.set(tournamentId, data.waitingPosition);
    else waitlistPositions.delete(tournamentId);
    swapWaitlistPositions.value = waitlistPositions;
    const retryAt = new Map(swapWaitlistRetryAt.value);
    const retryAtTime = data.waitlistRetryAt
      ? new Date(data.waitlistRetryAt).getTime()
      : 0;
    if (retryAtTime > Date.now()) {
      retryAt.set(tournamentId, retryAtTime);
      window.setTimeout(
        () => {
          swapWaitlistClock.value = Date.now();
        },
        retryAtTime - Date.now() + 50,
      );
    } else retryAt.delete(tournamentId);
    swapWaitlistRetryAt.value = retryAt;
  } catch {
    // Swap requests are optional UI data; attendance remains available if loading them fails.
  }
};

const refreshAttendanceList = async (tournamentId: string): Promise<void> => {
  if (refreshingAttendanceLists.value.has(tournamentId)) return;
  const refreshing = new Set(refreshingAttendanceLists.value);
  refreshing.add(tournamentId);
  refreshingAttendanceLists.value = refreshing;
  try {
    await Promise.all([
      fetchAttendanceDetails(tournamentId),
      fetchAttendanceStats(tournamentId),
      fetchIncomingSwapRequests(tournamentId),
    ]);
    toast.success("Đã cập nhật danh sách cầu thủ");
  } catch {
    toast.error("Không thể cập nhật danh sách cầu thủ");
  } finally {
    const updatedRefreshing = new Set(refreshingAttendanceLists.value);
    updatedRefreshing.delete(tournamentId);
    refreshingAttendanceLists.value = updatedRefreshing;
  }
};

const openSwapModal = async (tournament: Tournament): Promise<void> => {
  swapTournament.value = tournament;
  swapCandidateFilter.value = "";
  swapCandidates.value = [];
  pendingSwapTargetName.value = null;
  showSwapModal.value = true;
  swapCandidatesLoading.value = true;
  try {
    const response = await apiClient.getSwapCandidates(tournament.id);
    if (!response.success)
      throw new Error(response.error || "Không thể tải danh sách cầu thủ");
    const swapData = (response.data || {}) as {
      candidates?: SwapCandidate[];
      pendingTargetName?: string | null;
    };
    swapCandidates.value = swapData.candidates || [];
    pendingSwapTargetName.value = swapData.pendingTargetName || null;
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể tải danh sách cầu thủ",
    );
  } finally {
    swapCandidatesLoading.value = false;
  }
};

const closeSwapModal = (): void => {
  showSwapModal.value = false;
  swapTournament.value = null;
  swapCandidates.value = [];
  swapCandidateFilter.value = "";
  pendingSwapTargetName.value = null;
};

const requestSwap = async (tournament: Tournament): Promise<void> => {
  if (swapRequestSavingId.value || hasPendingSwapRequest(tournament.id)) return;
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi swap",
    );
    return;
  }
  try {
    swapRequestSavingId.value = tournament.id;
    const response = await apiClient.createSwapRequest(tournament.id);
    if (!response.success)
      throw new Error(response.error || "Không thể gửi yêu cầu swap");
    toast.success(response.message || "Đã gửi yêu cầu swap");
    const pendingTournamentIds = new Set(pendingSwapRequestTournamentIds.value);
    pendingTournamentIds.add(tournament.id);
    pendingSwapRequestTournamentIds.value = pendingTournamentIds;
    await Promise.all([
      fetchIncomingSwapRequests(tournament.id),
      fetchAttendanceDetails(tournament.id),
    ]);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể gửi yêu cầu swap",
    );
  } finally {
    swapRequestSavingId.value = null;
  }
};

const cancelSwapRequest = async (tournament: Tournament): Promise<void> => {
  if (swapRequestSavingId.value) return;
  try {
    swapRequestSavingId.value = tournament.id;
    const response = await apiClient.cancelSwapRequest(tournament.id);
    if (!response.success)
      throw new Error(response.error || "Không thể hủy đăng ký swap");
    const pendingTournamentIds = new Set(pendingSwapRequestTournamentIds.value);
    pendingTournamentIds.delete(tournament.id);
    pendingSwapRequestTournamentIds.value = pendingTournamentIds;
    await Promise.all([
      fetchIncomingSwapRequests(tournament.id),
      fetchAttendanceDetails(tournament.id),
    ]);
    toast.success("Đã hủy đăng ký swap");
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể hủy đăng ký swap",
    );
  } finally {
    swapRequestSavingId.value = null;
  }
};

const joinSwapWaitlist = async (tournament: Tournament): Promise<void> => {
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi đăng ký hàng chờ",
    );
    return;
  }
  try {
    swapTournament.value = tournament;
    const response = await apiClient.joinSwapWaitlist(tournament.id);
    if (!response.success)
      throw new Error(response.error || "Không thể đăng ký hàng chờ");
    const position = Number(
      (response.data as { position?: number } | undefined)?.position || 0,
    );
    const waitlistPositions = new Map(swapWaitlistPositions.value);
    waitlistPositions.set(tournament.id, position);
    swapWaitlistPositions.value = waitlistPositions;
    toast.success(
      `Bạn sẽ vào hàng chờ thứ ${position}, nếu đủ người hủy sẽ tự động vào danh sách.`,
    );
    await Promise.all([
      fetchIncomingSwapRequests(tournament.id),
      fetchAttendanceDetails(tournament.id),
    ]);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể đăng ký hàng chờ",
    );
  }
};

const cancelSwapWaitlist = async (tournament: Tournament): Promise<void> => {
  try {
    const response = await apiClient.cancelSwapWaitlist(tournament.id);
    if (!response.success)
      throw new Error(response.error || "Không thể hủy đăng ký hàng chờ");
    const positions = new Map(swapWaitlistPositions.value);
    positions.delete(tournament.id);
    swapWaitlistPositions.value = positions;
    await Promise.all([
      fetchIncomingSwapRequests(tournament.id),
      fetchAttendanceDetails(tournament.id),
    ]);
    toast.success(
      "Đã hủy đăng ký hàng chờ. Bạn có thể đăng ký lại sau 5 phút.",
    );
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể hủy đăng ký hàng chờ",
    );
  }
};

const openSwapAcceptance = (request: IncomingSwapRequest): void => {
  if (cannotRegisterDueToDebt.value) {
    toast.error(
      "Số dư hiện tại cộng tiền nạp chờ duyệt vẫn âm, vui lòng thanh toán trước khi swap",
    );
    return;
  }
  pendingSwapRequest.value = request;
  fieldRegistrationTournamentId.value = request.tournamentId;
  setRegistrationFieldsForTournament(request.tournamentId);
  fieldRegistrationAddOnly.value = false;
  fieldRegistrationExistingField5.value = false;
  fieldRegistrationExistingField7.value = false;
  showFieldRegistrationModal.value = true;
};

const canAddAnotherField = (tournamentId: string): boolean => {
  const attendance = attendanceMap.value.get(tournamentId);
  if (attendance?.status !== "ATTEND") return false;

  const pitchType = weeklyTournaments.value.find(
    (tournament) => tournament.id === tournamentId,
  )?.pitchType;
  if (pitchType === "FIELD_5") return !attendance.field5;
  if (pitchType === "FIELD_7") return !attendance.field7;

  return !attendance.field5 || !attendance.field7;
};

const toggleAttendance = async (tournamentId: string): Promise<void> => {
  if (attendanceLoading.value.has(tournamentId)) return;

  const currentAttendance = attendanceMap.value.get(tournamentId);

  // Don't allow toggle if user has no player
  if (!currentAttendance || (currentAttendance as any).status === "NO_PLAYER") {
    return;
  }

  const currentStatus = currentAttendance.status || "NULL";
  if (currentStatus !== "ATTEND") {
    fieldRegistrationTournamentId.value = tournamentId;
    setRegistrationFieldsForTournament(tournamentId);
    fieldRegistrationAddOnly.value = false;
    fieldRegistrationExistingField5.value = false;
    fieldRegistrationExistingField7.value = false;
    showFieldRegistrationModal.value = true;
    return;
  }

  const tournament = weeklyTournaments.value.find(
    (item) => item.id === tournamentId,
  );
  if (tournament && isUserCancellationLocked(tournament)) {
    if (!canAddAnotherField(tournamentId)) return;
    fieldRegistrationTournamentId.value = tournamentId;
    fieldRegistrationExistingField5.value = Boolean(currentAttendance.field5);
    fieldRegistrationExistingField7.value = Boolean(currentAttendance.field7);
    if (tournament.pitchType) {
      setRegistrationFieldsForTournament(tournamentId);
    } else {
      registrationField5.value = Boolean(currentAttendance.field5);
      registrationField7.value = Boolean(currentAttendance.field7);
    }
    fieldRegistrationAddOnly.value = true;
    showFieldRegistrationModal.value = true;
    return;
  }

  try {
    attendanceLoading.value.add(tournamentId);
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${tournamentId}/attendance`,
      { status: "NOT_ATTEND" },
    );

    if (response.success && response.data) {
      attendanceMap.value.set(tournamentId, response.data);
      // Refresh attendance stats
      await Promise.all([
        fetchAttendanceStats(tournamentId),
        fetchAttendanceDetails(tournamentId),
      ]);
    }
  } catch (err: any) {
    console.error("Toggle attendance error:", err);
    toast.error(err.response?.data?.error || "Không thể cập nhật điểm danh");
  } finally {
    attendanceLoading.value.delete(tournamentId);
  }
};

const canCancelOwnField = (
  tournament: any,
  field: "FIELD_5" | "FIELD_7",
): boolean => {
  const attendance = attendanceMap.value.get(tournament.id);
  return Boolean(
    attendance?.status === "ATTEND" &&
    (field === "FIELD_5" ? attendance.field5 : attendance.field7) &&
    !isUserCancellationLocked(tournament),
  );
};

const cancelOwnField = async (
  tournament: any,
  field: "FIELD_5" | "FIELD_7",
): Promise<void> => {
  const attendance = attendanceMap.value.get(tournament.id);
  if (!attendance || attendanceLoading.value.has(tournament.id)) return;

  const field5 = field === "FIELD_5" ? false : Boolean(attendance.field5);
  const field7 = field === "FIELD_7" ? false : Boolean(attendance.field7);
  const remainsRegistered = field5 || field7;

  try {
    attendanceLoading.value = new Set(attendanceLoading.value).add(
      tournament.id,
    );
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${tournament.id}/attendance`,
      {
        status: remainsRegistered ? "ATTEND" : "NOT_ATTEND",
        field5,
        field7,
        withWater: remainsRegistered ? attendance.withWater : false,
        bet: remainsRegistered ? attendance.bet : false,
      },
    );
    if (!response.success || !response.data) {
      throw new Error(response.error || "Không thể hủy đăng ký sân");
    }
    attendanceMap.value.set(tournament.id, response.data);
    await Promise.all([
      fetchAttendanceStats(tournament.id),
      fetchAttendanceDetails(tournament.id),
    ]);
    toast.success(`Đã hủy đăng ký ${field === "FIELD_5" ? "Sân 5" : "Sân 7"}`);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể hủy đăng ký sân",
    );
  } finally {
    const loading = new Set(attendanceLoading.value);
    loading.delete(tournament.id);
    attendanceLoading.value = loading;
  }
};

const getAttendanceButtonText = (tournamentId: string): string => {
  const attendance = attendanceMap.value.get(tournamentId);
  if (!attendance || (attendance as any).status === "NO_PLAYER")
    return "Không có cầu thủ";
  if (attendance.status === "NULL") return "Tham gia";
  return attendance.status === "ATTEND" ? "Đã tham gia" : "Tham gia";
};

const getCardBackgroundClass = (tournamentId: string): string => {
  const attendance = attendanceMap.value.get(tournamentId);
  if (
    !attendance ||
    (attendance as any).status === "NO_PLAYER" ||
    attendance.status === "NULL"
  )
    return "";
  return attendance.status === "ATTEND" ? "bg-green-50" : "bg-red-50";
};

// Attendance statistics functions
const fetchAttendanceStats = async (tournamentId: string): Promise<void> => {
  try {
    const response = await apiClient.get<TournamentAttendanceStats>(
      `/tournaments/${tournamentId}/attendance-stats`,
    );
    if (response.success && response.data) {
      attendanceStats.value.set(tournamentId, response.data);
    }
  } catch (err: any) {
    console.error("Fetch attendance stats error:", err);
    // Silent error for attendance stats fetch
  }
};

const getAttendanceStats = (
  tournamentId: string,
): TournamentAttendanceStats | undefined => {
  return attendanceStats.value.get(tournamentId);
};

const {
  getTournamentSponsorMoney,
  getTournamentStadiumCost,
  getTournamentFundContribution,
  getTournamentAdditionalCosts,
  getTournamentAdditionalCostsTotal,
  calculateTournamentNet,
  getCostEstimateInfo,
  calculateCostPerPlayer,
  getEstimateAdditionalCost,
  calculateDisplayEstimateNet,
  calculateDisplayEstimateCostForCount,
  shouldShowMaxCostRange,
  calculateDisplayEstimateCost,
} = useTournamentCostEstimate({ getTournamentById, getAttendanceStats });

const {
  oldTournaments,
  oldTournamentIndex,
  oldTournamentDateFilter,
  oldTournamentDateDraft,
  showOldTournamentDateModal,
  completedTournamentDates,
  oldTournamentCalendarLoading,
  oldTournamentWeekdays,
  filteredOldTournaments,
  selectedOldTournament,
  oldTournamentCalendarLabel,
  oldTournamentCalendarDays,
  openOldTournamentDateModal,
  changeOldTournamentCalendarMonth,
  loadOldTournaments,
  navigateOldTournament,
  applyOldTournamentDateFilter,
  clearOldTournamentDateFilter,
  formatOldTournamentFilterDate,
} = useOldTournaments({
  weeklyTournaments: () => weeklyTournaments.value,
  loadAttendanceData: (tournaments) => loadAttendanceData(tournaments),
});

const {
  showPinnedPollModal,
  pinnedPoll,
  pinnedPollSelectedOptionIds,
  pinnedPollSaving,
  loadPinnedPoll,
  submitPinnedPollVote,
} = usePinnedPoll();

const getAttendancePercentage = (tournamentId: string): number => {
  const stats = attendanceStats.value.get(tournamentId);
  if (!stats || stats.totalPlayers === 0) return 0;
  return Math.round(
    (getHighestFieldAttendanceCount(tournamentId) / stats.totalPlayers) * 100,
  );
};

const getHighestFieldAttendanceCount = (tournamentId: string): number => {
  const stats = attendanceStats.value.get(tournamentId);
  if (!stats) return 0;
  return Math.max(
    stats.field5Count ?? stats.attendingCount,
    stats.field7Count ?? stats.attendingCount,
  );
};

// Modal functions
const fetchAttendanceDetails = async (
  tournamentId: string,
  updateAttendanceModal = true,
): Promise<void> => {
  if (attendanceDetailsLoadingIds.value.has(tournamentId)) {
    await attendanceDetailsRequests.get(tournamentId);
    if (updateAttendanceModal) {
      attendanceModalData.value =
        attendanceDetailsMap.value.get(tournamentId) || [];
    }
    return;
  }
  let completeRequest!: () => void;
  const requestComplete = new Promise<void>((resolve) => {
    completeRequest = resolve;
  });
  attendanceDetailsRequests.set(tournamentId, requestComplete);
  try {
    attendanceDetailsLoadingIds.value = new Set(
      attendanceDetailsLoadingIds.value,
    ).add(tournamentId);
    if (updateAttendanceModal) attendanceModalLoading.value = true;
    const response = await apiClient.get<TournamentAttendanceDetails[]>(
      `/tournaments/${tournamentId}/attendance-details`,
    );
    if (response.success && response.data) {
      if (updateAttendanceModal) attendanceModalData.value = response.data;
      // Store in map for betting count calculation
      attendanceDetailsMap.value.set(tournamentId, response.data);
      // Only the viewer's own dodge usage is exposed, so the button can be
      // disabled once they have spent it.
      dodgedTournamentIds.value = new Set(
        (response as any).meta?.viewerHasDodged
          ? [...dodgedTournamentIds.value, tournamentId]
          : [...dodgedTournamentIds.value].filter((id) => id !== tournamentId),
      );
      const currentPlayerId = getCurrentPlayerId();
      const incomingChallenge = response.data.find(
        (attendance: any) =>
          attendance.playerId === currentPlayerId &&
          attendance.challenge?.direction === "RECEIVED" &&
          attendance.challenge?.status === "PENDING",
      );
      const incomingChallengeData = incomingChallenge?.challenge;
      const challengeKey = incomingChallengeData
        ? `${tournamentId}:${incomingChallengeData.id}`
        : null;
      if (
        incomingChallenge &&
        challengeKey &&
        !showChallengeModal.value &&
        !autoOpenedIncomingChallengeIds.has(challengeKey)
      ) {
        autoOpenedIncomingChallengeIds.add(challengeKey);
        openChallengeModal(tournamentId, {
          ...incomingChallenge.player,
          challenge: incomingChallengeData,
        });
      }

      // Friend invites need the same treatment: the receiver has no card of
      // their own showing the invite, so open it once when it first arrives.
      const incomingFriendInvite = response.data.find(
        (attendance: any) =>
          attendance.playerId === currentPlayerId &&
          attendance.friendInvite?.direction === "RECEIVED" &&
          attendance.friendInvite?.status === "PENDING",
      );
      const incomingFriendInviteData = incomingFriendInvite?.friendInvite;
      const friendInviteKey = incomingFriendInviteData
        ? `${tournamentId}:${incomingFriendInviteData.id}`
        : null;
      if (
        incomingFriendInvite &&
        incomingFriendInviteData &&
        friendInviteKey &&
        !showFriendInviteModal.value &&
        !autoOpenedIncomingFriendInviteIds.has(friendInviteKey)
      ) {
        const requester = response.data.find(
          (attendance: any) =>
            attendance.playerId ===
            incomingFriendInviteData.opponentPlayerId,
        );
        if (requester?.player) {
          autoOpenedIncomingFriendInviteIds.add(friendInviteKey);
          openFriendInviteModal(tournamentId, {
            ...requester.player,
            friendInvite: incomingFriendInviteData,
          });
        }
      }
    }
  } catch (err: any) {
    console.error("Fetch attendance details error:", err);
    if (updateAttendanceModal) {
      toast.error("Không thể tải chi tiết điểm danh");
      attendanceModalData.value = [];
    }
  } finally {
    if (updateAttendanceModal) attendanceModalLoading.value = false;
    const loadingIds = new Set(attendanceDetailsLoadingIds.value);
    loadingIds.delete(tournamentId);
    attendanceDetailsLoadingIds.value = loadingIds;
    completeRequest();
    attendanceDetailsRequests.delete(tournamentId);
  }
};

const closeFieldRegistrationModal = (): void => {
  showFieldRegistrationModal.value = false;
  fieldRegistrationTournamentId.value = null;
  pendingSwapRequest.value = null;
  fieldRegistrationAddOnly.value = false;
  fieldRegistrationExistingField5.value = false;
  fieldRegistrationExistingField7.value = false;
};

const confirmFieldRegistration = async (): Promise<void> => {
  const tournamentId = fieldRegistrationTournamentId.value;
  if (
    !tournamentId ||
    !canConfirmFieldRegistration.value ||
    attendanceLoading.value.has(tournamentId)
  )
    return;
  try {
    attendanceLoading.value.add(tournamentId);
    if (pendingSwapRequest.value) {
      const response = await apiClient.acceptSwapRequest(
        tournamentId,
        pendingSwapRequest.value.id,
        registrationField5.value,
        registrationField7.value,
      );
      if (!response.success || !response.data)
        throw new Error(response.error || "Không thể xác nhận swap");
      attendanceMap.value.set(
        tournamentId,
        response.data as TournamentPlayerAttendance,
      );
      await Promise.all([
        fetchAttendanceStats(tournamentId),
        fetchAttendanceDetails(tournamentId),
        fetchIncomingSwapRequests(tournamentId),
      ]);
      closeFieldRegistrationModal();
      toast.success("Đã swap cầu thủ thành công");
      return;
    }
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${tournamentId}/attendance`,
      {
        status: "ATTEND",
        field5: registrationField5.value,
        field7: registrationField7.value,
      },
    );
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể đăng ký tham gia");
    const addedFieldAfterDeadline = fieldRegistrationAddOnly.value;
    attendanceMap.value.set(tournamentId, response.data);
    await Promise.all([
      fetchAttendanceStats(tournamentId),
      fetchAttendanceDetails(tournamentId),
    ]);
    closeFieldRegistrationModal();
    toast.success(
      addedFieldAfterDeadline ? "Đã thêm sân đăng ký" : "Đã đăng ký tham gia",
    );
  } catch (err: any) {
    toast.error(
      err.response?.data?.error || err.message || "Không thể đăng ký tham gia",
    );
  } finally {
    attendanceLoading.value.delete(tournamentId);
  }
};

const openAttendanceModal = async (
  tournamentId: string,
  type: "attending" | "not-attending" | "betting" | "water" | "pending",
  // Matches the tab order: Sân 7 is listed first, so it is also the default.
  field: "FIELD_5" | "FIELD_7" = "FIELD_7",
  exclusiveField = false,
): Promise<void> => {
  attendanceModalType.value = type;
  if (type === "pending") {
    attendanceModalTitle.value = "Điểm danh cầu thủ";
  } else if (type === "attending") {
    attendanceModalTitle.value = "Cầu thủ tham gia";
  } else if (type === "not-attending") {
    attendanceModalTitle.value = "Cầu thủ không tham gia";
  } else if (type === "betting") {
    attendanceModalTitle.value = "Cầu thủ chọn Ngôi sao hy vọng";
  } else if (type === "water") {
    attendanceModalTitle.value = "Cầu thủ uống nước";
  }
  showAttendanceModal.value = true;
  attendanceModalData.value = []; // Clear previous data
  attendancePlayerNameFilter.value = "";
  attendancePlayerTierFilter.value = null;
  attendanceSortByTier.value = false;
  attendanceFieldTab.value = field;
  attendanceExclusiveField.value = exclusiveField;
  if (type === "attending" && exclusiveField) {
    attendanceModalTitle.value = "Cầu thủ tham gia chỉ 1 loại sân";
  }
  attendanceModalTournamentId.value = tournamentId;
  selectedPendingPlayerIds.value = new Set();

  await fetchAttendanceDetails(tournamentId);
};

/** Open the shared player-profile panel for someone in the attendance list. */
const openAttendancePlayerProfile = (playerId: string): void => {
  if (!playerId) return;
  selectedProfilePlayerId.value = playerId;
  showPlayerProfileModal.value = true;
};

const closePlayerProfileModal = (): void => {
  showPlayerProfileModal.value = false;
  selectedProfilePlayerId.value = null;
};

const closeAttendanceModal = (): void => {
  showAttendanceModal.value = false;
  attendanceModalData.value = [];
  attendanceModalLoading.value = false;
  attendancePlayerNameFilter.value = "";
  attendancePlayerTierFilter.value = null;
  attendanceSortByTier.value = false;
  attendanceModalTournamentId.value = null;
  attendanceExclusiveField.value = false;
  selectedPendingPlayerIds.value = new Set();
};

const getFilteredModalData = (): TournamentAttendanceDetails[] => {
  const matchesName = (item: TournamentAttendanceDetails) =>
    item.player.name
      .toLowerCase()
      .includes(attendancePlayerNameFilter.value.trim().toLowerCase());
  const sortPlayers = (
    a: TournamentAttendanceDetails,
    b: TournamentAttendanceDetails,
  ) =>
    attendanceSortByTier.value
      ? a.player.tier - b.player.tier ||
        a.player.name.localeCompare(b.player.name, "vi")
      : a.player.name.localeCompare(b.player.name, "vi");
  if (attendanceModalType.value === "pending") {
    return attendanceModalData.value
      .filter(
        (item) => item.status !== "ATTEND" && item.status !== "NOT_ATTEND",
      )
      .filter(matchesName)
      .filter(
        (item) =>
          attendancePlayerTierFilter.value === null ||
          item.player.tier === attendancePlayerTierFilter.value,
      )
      .sort(sortPlayers);
  }
  if (attendanceModalType.value === "betting") {
    return attendanceModalData.value
      .filter(
        (item) =>
          item.bet === true &&
          isAttendingSelectedPitch(
            attendanceModalTournamentId.value || "",
            item,
          ),
      )
      .filter(matchesName)
      .sort(sortPlayers);
  } else if (attendanceModalType.value === "water") {
    return attendanceModalData.value
      .filter((item) => item.status === "ATTEND" && item.withWater === true)
      .filter(matchesName)
      .sort(sortPlayers);
  } else {
    // Filter by status for attending/not-attending players
    let targetStatus: string;
    if (attendanceModalType.value === "attending") {
      targetStatus = "ATTEND";
    } else if (attendanceModalType.value === "not-attending") {
      targetStatus = "NOT_ATTEND";
    }

    return attendanceModalData.value
      .filter((item) => item.status === targetStatus)
      .filter((item) => {
        if (attendanceModalType.value !== "attending") return true;
        const registeredForSelectedField =
          attendanceFieldTab.value === "FIELD_5"
            ? item.field5 !== false
            : item.field7 !== false;
        if (!attendanceExclusiveField.value) return registeredForSelectedField;
        return (
          registeredForSelectedField &&
          (attendanceFieldTab.value === "FIELD_5"
            ? item.field7 === false
            : item.field5 === false)
        );
      })
      .filter(matchesName)
      .sort(sortPlayers);
  }
};

// Team generation functions
const getMinimumPlayersForField = (field: "FIELD_5" | "FIELD_7"): number =>
  field === "FIELD_5" ? 12 : 16;

const getFieldAttendanceCount = (
  tournamentId: string,
  field: "FIELD_5" | "FIELD_7",
): number => {
  const stats = attendanceStats.value.get(tournamentId);
  if (!stats) return 0;
  return field === "FIELD_5"
    ? (stats.field5Count ?? 0)
    : (stats.field7Count ?? 0);
};

const getDisplayedAttendanceCount = (tournament: Tournament): number =>
  tournament.pitchType
    ? getFieldAttendanceCount(tournament.id, tournament.pitchType)
    : getHighestFieldAttendanceCount(tournament.id);

const getDisplayedAttendancePercentage = (tournament: Tournament): number => {
  const fallbackTotal = getAttendanceStats(tournament.id)?.totalPlayers || 0;
  const total = tournament.maxAttendance || fallbackTotal;
  if (total === 0) return 0;
  return Math.min(
    100,
    Math.round((getDisplayedAttendanceCount(tournament) / total) * 100),
  );
};

const isDisplayedAttendanceFull = (tournament: Tournament): boolean =>
  getDisplayedAttendancePercentage(tournament) >= 100;

const getAttendanceFireCount = (tournament: Tournament): number =>
  Math.max(1, Math.ceil(getDisplayedAttendancePercentage(tournament) / 3));

const getTeamPreviewPlayers = (
  tournamentId: string,
  field: "FIELD_5" | "FIELD_7",
): any[] => {
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const tournament = weeklyTournaments.value.find(
    (item) => item.id === tournamentId,
  );
  const includeWaitlist = tournament?.pitchType === field;
  const players = details
    .filter(
      (attendance: any) =>
        (attendance.status === "ATTEND" &&
          (field === "FIELD_5"
            ? attendance.field5 !== false
            : attendance.field7 !== false)) ||
        (includeWaitlist && Boolean(attendance.swapWaitlistPosition)),
    )
    .map((attendance: any) => ({
      ...attendance.player,
      addedByUsername: attendance.addedBy?.username || null,
      friendOwnerName: attendance.player.friendOwner?.player?.name || null,
      swapPending: Boolean(attendance.swapPending),
      swapWaitlistPosition: attendance.swapWaitlistPosition || null,
      swappedWithName: attendance.swappedWithName || null,
      challenge: attendance.challenge || null,
      friendInvite: attendance.friendInvite || null,
      registeredAt: attendance.registeredAt || null,
    }));
  const hasPrimaryGoalkeeper = players.some((player: any) =>
    isGoalkeeper(player.position),
  );
  return players.sort((first: any, second: any) => {
    if (teamPreviewSortByTier.value) {
      const firstIsGoalkeeper = isGoalkeeper(first.position);
      const secondIsGoalkeeper = isGoalkeeper(second.position);
      if (firstIsGoalkeeper !== secondIsGoalkeeper)
        return firstIsGoalkeeper ? -1 : 1;
      if (!hasPrimaryGoalkeeper) {
        const firstIsSecondaryGoalkeeper = isGoalkeeper(first.positionSecond);
        const secondIsSecondaryGoalkeeper = isGoalkeeper(second.positionSecond);
        if (firstIsSecondaryGoalkeeper !== secondIsSecondaryGoalkeeper)
          return firstIsSecondaryGoalkeeper ? -1 : 1;
      }
      return (
        first.tier - second.tier ||
        String(first.registeredAt || "").localeCompare(
          String(second.registeredAt || ""),
        ) ||
        first.name.localeCompare(second.name, "vi")
      );
    }
    const firstRegisteredAt = first.registeredAt
      ? new Date(first.registeredAt).getTime()
      : Number.MAX_SAFE_INTEGER;
    const secondRegisteredAt = second.registeredAt
      ? new Date(second.registeredAt).getTime()
      : Number.MAX_SAFE_INTEGER;
    return (
      firstRegisteredAt - secondRegisteredAt ||
      first.name.localeCompare(second.name, "vi")
    );
  });
};

const activeChallengePairs = computed<
  Array<{ id: string; requester: any; target: any }>
>(() => {
  const tournamentId = challengePairsTournamentId.value;
  if (!tournamentId) return [];
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  return details
    .filter(
      (attendance: any) =>
        attendance.challenge?.status === "ACCEPTED" &&
        attendance.challenge?.direction === "SENT",
    )
    .map((attendance: any) => ({
      id: attendance.challenge.id,
      requester: attendance.player,
      target: details.find(
        (candidate: any) =>
          candidate.playerId === attendance.challenge.opponentPlayerId,
      )?.player,
    }))
    .filter((pair: any) => pair.requester && pair.target) as Array<{
    id: string;
    requester: any;
    target: any;
  }>;
});
const activeFriendInvitePairs = computed<
  Array<{ id: string; requester: any; target: any }>
>(() => {
  const tournamentId = friendInvitePairsTournamentId.value;
  const details = tournamentId
    ? attendanceDetailsMap.value.get(tournamentId) || []
    : [];
  return details
    .filter(
      (item: any) =>
        item.friendInvite?.status === "ACCEPTED" &&
        item.friendInvite?.direction === "SENT",
    )
    .map((item: any) => ({
      id: item.friendInvite.id,
      requester: item.player,
      target: details.find(
        (candidate: any) =>
          candidate.playerId === item.friendInvite.opponentPlayerId,
      )?.player,
    }))
    .filter((pair: any) => pair.target);
});
const openFriendInvitePairsModal = async (
  tournamentId: string,
): Promise<void> => {
  friendInvitePairsTournamentId.value = tournamentId;
  showFriendInvitePairsModal.value = true;
  await fetchAttendanceDetails(tournamentId, false);
};

const openChallengePairsModal = async (tournamentId: string): Promise<void> => {
  challengePairsTournamentId.value = tournamentId;
  showChallengePairsModal.value = true;
  await fetchAttendanceDetails(tournamentId, false);
};

const getCurrentPlayerId = (): string | null =>
  authStore.currentUser?.player?.id || authStore.currentUser?.playerId || null;
const isCurrentUsersFriend = (player: any): boolean =>
  Boolean(
    player.friendOwnerId && player.friendOwnerId === authStore.currentUser?.id,
  );
// A half tier belongs to the whole tier below it, so 2.5 pairs with Tier 1-2.
const isSameChallengeTierRange = (
  firstTier: number,
  secondTier: number,
): boolean => isLowTier(firstTier) === isLowTier(secondTier);
const isPendingOutgoingChallengeTarget = (
  tournamentId: string,
  player: any,
): boolean => {
  const currentPlayerId = getCurrentPlayerId();
  if (!currentPlayerId || player.id === currentPlayerId) return false;
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const self: any = details.find(
    (item: any) => item.playerId === currentPlayerId,
  );
  return Boolean(
    self?.challenge?.direction === "SENT" &&
    self.challenge?.status === "PENDING" &&
    player.challenge?.direction === "RECEIVED" &&
    player.challenge?.status === "PENDING",
  );
};
// The recipient of a pending friend invite must still see something: the invite
// is only visible on the requester's card, so the receiver needs the same icon
// and a way to accept it. Without this both players fall through the "no active
// invite" guard and nobody can act on the invite.
const isCurrentUsersAcceptedChallenge = (
  tournamentId: string,
  player: any,
): boolean => {
  const currentPlayerId = getCurrentPlayerId();
  if (!currentPlayerId) return false;
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const self: any = details.find(
    (item: any) => item.playerId === currentPlayerId,
  );
  if (self?.challenge?.status !== "ACCEPTED") return false;
  return (
    player.id === currentPlayerId ||
    self.challenge.opponentPlayerId === player.id
  );
};
const getAcceptedBattleOpponentName = (
  tournamentId: string,
  playerId: string,
): string | null => {
  if (hidesSideGames(getTournamentById(tournamentId))) return null;
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const playerDetail = details.find((item: any) => item.playerId === playerId);
  const challenge = playerDetail?.challenge;
  if (challenge?.status !== "ACCEPTED") return null;
  // "Né cầu thủ" is private to its requester, so other viewers must not see the
  // battle badge reveal who was dodged.
  if (challenge.isUnilateral && getCurrentPlayerId() !== playerId) return null;

  return (
    details.find((item: any) => item.playerId === challenge.opponentPlayerId)
      ?.player?.name || "đối thủ"
  );
};
/**
 * Whether the viewer is the requester of a one-sided "Né cầu thủ" pairing.
 *
 * The API only returns a unilateral challenge to its requester, so this never
 * becomes true for the target; the label is therefore safe to show.
 */
const isUnilateralChallengePair = (
  tournamentId: string,
  playerId: string,
): boolean => {
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const playerDetail = details.find((item: any) => item.playerId === playerId);
  return Boolean(
    playerDetail?.challenge?.status === "ACCEPTED" &&
    playerDetail.challenge.isUnilateral,
  );
};
const getAcceptedBattlePairNumber = (
  tournamentId: string,
  playerId: string,
): number | null => {
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const pairs = Array.from(
    new Set(
      details.flatMap((detail: any) =>
        detail.challenge?.status === "ACCEPTED" &&
        detail.challenge?.opponentPlayerId &&
        // Hide a unilateral pair from everyone except its requester.
        (!detail.challenge.isUnilateral ||
          getCurrentPlayerId() === detail.playerId)
          ? [
              [detail.playerId, detail.challenge.opponentPlayerId]
                .sort()
                .join(":"),
            ]
          : [],
      ),
    ),
  ).sort();
  const pairIndex = pairs.findIndex((pair) =>
    pair.split(":").includes(playerId),
  );
  return pairIndex >= 0 ? pairIndex + 1 : null;
};
const canShowChallengeIcon = (
  tournamentId: string,
  field: "FIELD_5" | "FIELD_7",
  player: any,
): boolean => {
  if (hidesSideGames(getTournamentById(tournamentId))) return false;
  const currentPlayerId = getCurrentPlayerId();
  if (!currentPlayerId) return false;
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const self = details.find((item: any) => item.playerId === currentPlayerId);
  if (
    !self ||
    self.status !== "ATTEND" ||
    (field === "FIELD_5" ? !self.field5 : !self.field7)
  )
    return false;
  if (player.id === currentPlayerId)
    return (
      player.challenge?.direction === "RECEIVED" &&
      player.challenge?.status === "PENDING"
    );
  if (isPendingOutgoingChallengeTarget(tournamentId, player)) return true;
  return (
    !player.friendOwnerName &&
    !self.challenge &&
    !player.challenge &&
    isSameChallengeTierRange(self.player.tier, player.tier)
  );
};
const canShowFriendInviteIcon = (
  tournamentId: string,
  field: "FIELD_5" | "FIELD_7",
  player: any,
): boolean => {
  if (hidesFriendInvites(getTournamentById(tournamentId))) return false;
  const currentPlayerId = getCurrentPlayerId();
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const self: any = details.find(
    (item: any) => item.playerId === currentPlayerId,
  );
  return sideGamesCanShowFriendInvitePin({
    currentPlayerId,
    field,
    self,
    selfTier: self?.player?.tier ?? 0,
    player,
  });
};
const getFriendInvitePinState = (
  tournamentId: string,
  player: any,
): "INCOMING" | "OUTGOING" | "UNILATERAL" | "AVAILABLE" => {
  const currentPlayerId = getCurrentPlayerId();
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const self: any = details.find(
    (item: any) => item.playerId === currentPlayerId,
  );
  return friendInvitePinState({ currentPlayerId, self, player });
};
/**
 * Presentation for the friend-invite pin.
 *
 * A one-sided invite is already accepted and hidden from its target, so the
 * requester gets its own label instead of the "waiting" state.
 */
const getFriendInvitePinMeta = (
  tournamentId: string,
  player: any,
): { className: string; title: string; glyph: string } => {
  const state = getFriendInvitePinState(tournamentId, player);
  if (state === "INCOMING")
    return {
      className:
        "inline-flex h-5 w-5 shrink-0 animate-pulse items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white",
      title: "Lời mời rủ bạn đang chờ bạn chấp nhận",
      glyph: "!",
    };
  if (state === "OUTGOING")
    return {
      className: "animate-pulse",
      title: "Đang chờ chấp nhận rủ bạn",
      glyph: "🤝",
    };
  if (state === "UNILATERAL")
    return {
      className: "animate-pulse text-emerald-700",
      title: "Bạn đã đơn phương rủ bạn này",
      glyph: "🤝",
    };
  return { className: "", title: "Rủ bạn", glyph: "🤝" };
};
const openFriendInviteModal = (tournamentId: string, player: any): void => {
  if (hidesFriendInvites(getTournamentById(tournamentId))) return;
  friendInviteTournamentId.value = tournamentId;
  friendInviteTarget.value = player;
  const self: any = (attendanceDetailsMap.value.get(tournamentId) || []).find(
    (item: any) => item.playerId === getCurrentPlayerId(),
  );
  friendInviteReceived.value =
    self?.friendInvite?.status === "PENDING" &&
    self.friendInvite?.direction === "RECEIVED";
  friendInvitePendingOutgoing.value =
    self?.friendInvite?.status === "PENDING" &&
    self.friendInvite?.direction === "SENT";
  // A one-sided invite is created ACCEPTED and only ever returned to its
  // requester, so this flag is safe to drive the "already invited" copy.
  friendInviteUnilateral.value = Boolean(
    self?.friendInvite?.isUnilateral &&
    self.friendInvite?.status === "ACCEPTED" &&
    self.friendInvite?.opponentPlayerId === player.id,
  );
  showFriendInviteModal.value = true;
};
const cancelFriendInvite = async (): Promise<void> => {
  if (!friendInviteTournamentId.value || friendInviteSaving.value) return;
  try {
    friendInviteSaving.value = true;
    await apiClient.delete(
      `/tournaments/${friendInviteTournamentId.value}/friend-invites`,
    );
    showFriendInviteModal.value = false;
    await fetchAttendanceDetails(friendInviteTournamentId.value, false);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || "Không thể hủy lời mời rủ bạn",
    );
  } finally {
    friendInviteSaving.value = false;
  }
};
const submitFriendInvite = async (): Promise<void> => {
  if (!friendInviteTournamentId.value || !friendInviteTarget.value) return;
  try {
    friendInviteSaving.value = true;
    const self: any = (
      attendanceDetailsMap.value.get(friendInviteTournamentId.value) || []
    ).find((item: any) => item.playerId === getCurrentPlayerId());
    if (friendInviteReceived.value && self?.friendInvite?.id)
      await apiClient.put(
        `/tournaments/${friendInviteTournamentId.value}/friend-invites/${self.friendInvite.id}/accept`,
      );
    else
      await apiClient.post(
        `/tournaments/${friendInviteTournamentId.value}/friend-invites`,
        { targetPlayerId: friendInviteTarget.value.id },
      );
    showFriendInviteModal.value = false;
    await fetchAttendanceDetails(friendInviteTournamentId.value, false);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || "Không thể xử lý lời mời rủ bạn",
    );
  } finally {
    friendInviteSaving.value = false;
  }
};

const submitUnilateralFriendInvite = async (): Promise<void> => {
  if (!friendInviteTournamentId.value || !friendInviteTarget.value) return;
  try {
    friendInviteSaving.value = true;
    await apiClient.post(
      `/tournaments/${friendInviteTournamentId.value}/friend-invites/unilateral`,
      { targetPlayerId: friendInviteTarget.value.id },
    );
    showFriendInviteModal.value = false;
    await fetchAttendanceDetails(friendInviteTournamentId.value, false);
    toast.success("Đã đơn phương rủ bạn (bị trừ 20.000 ₫ khi kết thúc giải)");
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || "Không thể tạo Đơn phương rủ bạn",
    );
  } finally {
    friendInviteSaving.value = false;
  }
};

const openChallengeModal = (tournamentId: string, player: any): void => {
  if (hidesSideGames(getTournamentById(tournamentId))) return;
  challengeTournamentId.value = tournamentId;
  const currentPlayerId = getCurrentPlayerId();
  const details = attendanceDetailsMap.value.get(tournamentId) || [];
  const self = details.find((item: any) => item.playerId === currentPlayerId);
  const currentChallenge = self?.challenge;
  const opponent = currentChallenge?.opponentPlayerId
    ? details.find(
        (item: any) => item.playerId === currentChallenge.opponentPlayerId,
      )?.player
    : null;
  challengeTarget.value = opponent || player;
  challengeId.value = currentChallenge?.id || player.challenge?.id || null;
  challengeReceived.value =
    currentChallenge?.direction === "RECEIVED" &&
    currentChallenge.status === "PENDING";
  challengePendingOutgoing.value = isPendingOutgoingChallengeTarget(
    tournamentId,
    player,
  );
  challengeAccepted.value = isCurrentUsersAcceptedChallenge(
    tournamentId,
    player,
  );
  challengeUnilateral.value = isUnilateralChallengePair(tournamentId, player.id);
  showChallengeModal.value = true;
};

const submitChallenge = async (): Promise<void> => {
  if (
    !challengeTournamentId.value ||
    !challengeTarget.value ||
    (challengeReceived.value && !challengeId.value) ||
    challengeSaving.value
  )
    return;
  try {
    challengeSaving.value = true;
    const response = challengeReceived.value
      ? await apiClient.acceptTournamentChallenge(
          challengeTournamentId.value,
          challengeId.value || "",
        )
      : await apiClient.createTournamentChallenge(
          challengeTournamentId.value,
          challengeTarget.value.id,
        );
    if (!response.success)
      throw new Error(response.error || "Không thể cập nhật lời mời thách đấu");
    showChallengeModal.value = false;
    await fetchAttendanceDetails(challengeTournamentId.value);
    toast.success(
      challengeReceived.value
        ? "Đã chấp nhận thách đấu"
        : "Đã gửi lời mời thách đấu",
    );
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể cập nhật lời mời thách đấu",
    );
  } finally {
    challengeSaving.value = false;
  }
};

const submitUnilateralChallenge = async (): Promise<void> => {
  if (
    !challengeTournamentId.value ||
    !challengeTarget.value ||
    challengeSaving.value
  )
    return;
  try {
    challengeSaving.value = true;
    const response = await apiClient.createUnilateralTournamentChallenge(
      challengeTournamentId.value,
      challengeTarget.value.id,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể tạo Né cầu thủ");
    showChallengeModal.value = false;
    await fetchAttendanceDetails(challengeTournamentId.value);
    toast.success("Đã né cầu thủ (bị trừ 10.000 ₫ khi kết thúc giải)");
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || error.message || "Không thể tạo Né cầu thủ",
    );
  } finally {
    challengeSaving.value = false;
  }
};

const cancelChallenge = async (): Promise<void> => {
  if (!challengeTournamentId.value || challengeSaving.value) return;
  try {
    challengeSaving.value = true;
    const response = await apiClient.cancelTournamentChallenge(
      challengeTournamentId.value,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể hủy thách đấu");
    showChallengeModal.value = false;
    await fetchAttendanceDetails(challengeTournamentId.value);
    toast.success("Đã hủy thách đấu");
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || error.message || "Không thể hủy thách đấu",
    );
  } finally {
    challengeSaving.value = false;
  }
};

const canGenerateTeams = (
  tournamentId: string,
  field?: "FIELD_5" | "FIELD_7",
): boolean => {
  if (field)
    return (
      getFieldAttendanceCount(tournamentId, field) >=
      getMinimumPlayersForField(field)
    );
  return ["FIELD_5", "FIELD_7"].some((candidate) =>
    canGenerateTeams(tournamentId, candidate as "FIELD_5" | "FIELD_7"),
  );
};

const getTeamCount = (tournamentId: string): number => {
  const stats = attendanceStats.value.get(tournamentId);
  if (!stats) return 0;

  const playerCount = getFieldAttendanceCount(
    tournamentId,
    selectedTeamField.value,
  );
  if (playerCount < 15) return 2;
  if (playerCount < 20) return 3;
  return 4;
};

// Helper function to get teams with players from tournament data
const getTournamentTeams = (tournament: Tournament): any[] => {
  if (!tournament.teams) return [];

  // Create a map of team players from tournamentTeamPlayers
  const teamPlayersMap = new Map<string, any[]>();
  const attendanceDetails = attendanceDetailsMap.value.get(tournament.id) || [];

  if (tournament.tournamentTeamPlayers) {
    tournament.tournamentTeamPlayers.forEach((ttp: any) => {
      if (!teamPlayersMap.has(ttp.teamId)) {
        teamPlayersMap.set(ttp.teamId, []);
      }
      const attendance = attendanceDetails.find(
        (item: any) => item.playerId === ttp.player.id,
      );
      teamPlayersMap.get(ttp.teamId)!.push({
        ...ttp.player,
        addedByUsername: attendance?.addedBy?.username || null,
        friendOwnerName:
          (attendance as any)?.player?.friendOwner?.player?.name || null,
      });
    });
  }

  // Tournament teams come as { team: { id, name, logo, score } } structure
  return tournament.teams.map((tournamentTeam: any) => {
    const team = tournamentTeam.team || tournamentTeam;
    return {
      id: team.id,
      name: team.name,
      logo: team.logo,
      players: (() => {
        const players = [...(teamPlayersMap.get(team.id) || [])];
        const hasPrimaryGoalkeeper = players.some((player: any) =>
          isGoalkeeper(player.position),
        );
        return players.sort((first, second) => {
          const firstIsGoalkeeper = isGoalkeeper(first.position);
          const secondIsGoalkeeper = isGoalkeeper(second.position);
          if (firstIsGoalkeeper !== secondIsGoalkeeper)
            return firstIsGoalkeeper ? -1 : 1;
          // If the team lacks a primary GK, make its secondary GK visibly lead
          // the list as the designated goalkeeper for that team.
          if (!hasPrimaryGoalkeeper) {
            const firstIsSecondaryGoalkeeper = isGoalkeeper(
              first.positionSecond,
            );
            const secondIsSecondaryGoalkeeper = isGoalkeeper(
              second.positionSecond,
            );
            if (firstIsSecondaryGoalkeeper !== secondIsSecondaryGoalkeeper)
              return firstIsSecondaryGoalkeeper ? -1 : 1;
          }
          return (
            first.tier - second.tier ||
            first.name.localeCompare(second.name, "vi")
          );
        });
      })(),
      score: team.score || 0,
      stats: team.stats || {
        gamesPlayed: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      },
    };
  });
};

const leagueStandings = (tournament: Tournament): any[] => {
  const standings = getTournamentTeams(tournament).map((team: any) => ({
    ...team,
    stats: { gamesPlayed: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
  }));
  const byTeamId = new Map(standings.map((team: any) => [team.id, team]));
  (tournament.matches || []).filter((match: any) => match.status === 'COMPLETED' && match.homeScore !== null && match.awayScore !== null).forEach((match: any) => {
    const home = byTeamId.get(match.homeTeam?.id);
    const away = byTeamId.get(match.awayTeam?.id);
    if (!home || !away) return;
    const homeScore = Number(match.homeScore);
    const awayScore = Number(match.awayScore);
    home.stats.gamesPlayed += 1; away.stats.gamesPlayed += 1;
    home.stats.goalsFor += homeScore; home.stats.goalsAgainst += awayScore;
    away.stats.goalsFor += awayScore; away.stats.goalsAgainst += homeScore;
    if (homeScore > awayScore) { home.stats.wins += 1; home.stats.points += 3; away.stats.losses += 1; }
    else if (awayScore > homeScore) { away.stats.wins += 1; away.stats.points += 3; home.stats.losses += 1; }
    else { home.stats.draws += 1; away.stats.draws += 1; home.stats.points += 1; away.stats.points += 1; }
  });
  return standings.sort((first, second) => {
    const firstStats = first.stats;
    const secondStats = second.stats;
    const firstDiff = firstStats.goalsFor - firstStats.goalsAgainst;
    const secondDiff = secondStats.goalsFor - secondStats.goalsAgainst;
    return (
      (secondStats.points || 0) - (firstStats.points || 0) ||
      secondDiff - firstDiff ||
      (secondStats.goalsFor || 0) - (firstStats.goalsFor || 0)
    );
  });
};

const isTournamentWinnerTeam = (tournament: Tournament, team: any): boolean => {
  if (tournament.winner?.id) return tournament.winner.id === team.id;
  const teams = getTournamentTeams(tournament);
  if (tournament.status !== "COMPLETED" || teams.length < 2) return false;
  const highestScore = Math.max(
    ...teams.map((item) => Number(item.score || 0)),
  );
  return (
    Number(team.score || 0) === highestScore &&
    teams.filter((item) => Number(item.score || 0) === highestScore).length ===
      1
  );
};

const isTournamentLoserTeam = (tournament: Tournament, team: any): boolean => {
  if (tournament.loser?.id) return tournament.loser.id === team.id;
  const teams = getTournamentTeams(tournament);
  if (tournament.status !== "COMPLETED" || teams.length < 2) return false;
  const lowestScore = Math.min(...teams.map((item) => Number(item.score || 0)));
  return (
    Number(team.score || 0) === lowestScore &&
    teams.filter((item) => Number(item.score || 0) === lowestScore).length === 1
  );
};

const {
  showDeadmatchModal,
  showDeadmatchHistoryModal,
  deadmatchHistoryLoading,
  deadmatchHistoryPairs,
  deadmatchLoading,
  deadmatchSaving,
  deadmatchTeams,
  currentDeadmatchEntry,
  canManageDeadmatch,
  getDeadmatchTeamEntries,
  getDeadmatchOpponentName,
  openDeadmatchModal,
  openDeadmatchHistoryModal,
  joinDeadmatch,
  cancelDeadmatch,
} = useDeadmatches({ getCurrentPlayerId, getTournamentTeams });

const challengeBattlePairs = computed(() => {
  const tournament = challengeBattleTournament.value;
  if (!tournament) return [];

  const details = attendanceDetailsMap.value.get(tournament.id) || [];
  const detailsByPlayerId = new Map(
    details.map((detail: any) => [detail.playerId, detail]),
  );
  const playersTeam = new Map<string, any>();
  for (const team of getTournamentTeams(tournament)) {
    for (const player of team.players || []) {
      playersTeam.set(player.id, team);
    }
  }

  const handledPairs = new Set<string>();
  return details.flatMap((detail: any) => {
    const challenge = detail.challenge;
    if (challenge?.status !== "ACCEPTED" || !challenge.opponentPlayerId)
      return [];
    const pairId = [detail.playerId, challenge.opponentPlayerId]
      .sort()
      .join(":");
    if (handledPairs.has(pairId)) return [];
    handledPairs.add(pairId);

    const opponent = detailsByPlayerId.get(challenge.opponentPlayerId);
    const firstTeam = playersTeam.get(detail.playerId);
    const secondTeam = playersTeam.get(challenge.opponentPlayerId);
    if (!opponent?.player || !firstTeam || !secondTeam) return [];

    const firstScore = firstTeam.score || 0;
    const secondScore = secondTeam.score || 0;
    /*
     * A "Né cầu thủ" pair only exists on the requester's side, so `detail` is
     * always the requester here. Its fee is fixed at -10.000 and the target is
     * unaffected, instead of the usual win/lose stake.
     */
    const isUnilateral = Boolean(challenge.isUnilateral);
    const firstAmount = isUnilateral
      ? -10000
      : firstScore === secondScore
        ? 0
        : firstScore > secondScore
          ? 10000
          : -10000;
    const secondAmount = isUnilateral ? 0 : -firstAmount;
    return [
      {
        id: pairId,
        first: {
          player: detail.player,
          teamName: firstTeam.name,
          score: firstScore,
          amount: firstAmount,
        },
        second: {
          player: opponent.player,
          teamName: secondTeam.name,
          score: secondScore,
          amount: secondAmount,
        },
        isUnilateral,
        result: isUnilateral
          ? `${detail.player.name} né cầu thủ`
          : firstScore === secondScore
            ? "Hòa"
            : firstScore > secondScore
              ? `${detail.player.name} thắng`
              : `${opponent.player.name} thắng`,
      },
    ];
  });
});

const openChallengeBattleDetailsModal = async (
  tournament: Tournament,
): Promise<void> => {
  challengeBattleTournament.value = tournament;
  showChallengeBattleDetailsModal.value = true;
  challengeBattleDetailsLoading.value = true;
  try {
    await fetchAttendanceDetails(tournament.id, false);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể tải chi tiết Battle",
    );
  } finally {
    challengeBattleDetailsLoading.value = false;
  }
};


const getCurrentPlayerTeam = (tournament: Tournament): any | null => {
  const playerId = getCurrentPlayerId();
  if (!playerId) return null;
  return (
    getTournamentTeams(tournament).find((team) =>
      team.players.some((player: any) => player.id === playerId),
    ) || null
  );
};

const canOpenDeadmatch = (tournament: Tournament, team: any): boolean => {
  const currentTeam = getCurrentPlayerTeam(tournament);
  return Boolean(
    !hidesSideGames(tournament) &&
    currentTeam &&
    currentTeam.id !== team.id &&
    getTournamentTeams(tournament).length > 1 &&
    tournament.status !== "COMPLETED",
  );
};

const getPositionLabel = (position: string): string =>
  ({
    GK: "GK",
    DEF: "DEF",
    MID: "MID",
    FWD: "FWD",
    Goalkeeper: "GK",
    Defender: "DEF",
    Midfielder: "MID",
    Forward: "FWD",
  })[position] || position;

const isGoalkeeper = (position: string): boolean =>
  position === "GK" || position === "Goalkeeper";

const teamGridClass = (teamCount: number): string => {
  if (teamCount <= 2) return "grid-cols-1 md:grid-cols-2 mx-auto max-w-5xl";
  if (teamCount === 3)
    return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mx-auto max-w-7xl";
  return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
};

const isTeamGoalkeeper = (players: any[], player: any): boolean =>
  isGoalkeeper(player.position) ||
  (!players.some((teamPlayer) => isGoalkeeper(teamPlayer.position)) &&
    isGoalkeeper(player.positionSecond));

const getLiveTeamBorderClass = (index: number): string =>
  [
    "border-green-300",
    "border-orange-300",
    "border-blue-300",
    "border-gray-300",
  ][index] || "border-gray-300";
const getLiveTeamNumberClass = (index: number): string =>
  ["bg-green-600", "bg-orange-500", "bg-blue-600", "bg-gray-500"][index] ||
  "bg-gray-500";
const getLiveTeamTextClass = (index: number): string =>
  ["text-green-700", "text-orange-700", "text-blue-700", "text-gray-700"][
    index
  ] || "text-gray-700";
const getTeamShirtLabel = (index: number): string =>
  ["Áo xanh lá", "Áo cam", "Áo xanh dương", "Áo trắng"][index] || "Áo trắng";

// Canonical display order for a split team: goalkeeper first, then Tier
// ascending, then name. Used both when the split starts and after the final
// swaps so the finished list never shows a weaker player above a stronger one.
const sortSplitTeamPlayers = (team: any[]): any[] =>
  [...team].sort((first, second) => {
    const firstIsGoalkeeper = isGoalkeeper(first.position);
    const secondIsGoalkeeper = isGoalkeeper(second.position);
    if (firstIsGoalkeeper !== secondIsGoalkeeper)
      return firstIsGoalkeeper ? -1 : 1;
    return (
      first.tier - second.tier ||
      String(first.name).localeCompare(String(second.name), "vi")
    );
  });
const getLivePlayerStatsInsight = (player: any): string => {
  const stats = livePlayerStatsInsights.value[player.id];
  if (
    !stats ||
    (!stats.wins && !stats.losses && !stats.contribution && !stats.attendance)
  )
    return "chưa có dữ liệu Stats từ các giải đã hoàn thành";
  return `Thắng ${stats.wins} · thua ${stats.losses} · tham gia ${stats.attendance} giải`;
};
const loadLivePlayerStatsInsights = async (): Promise<void> => {
  if (Object.keys(livePlayerStatsInsights.value).length) return;
  try {
    const response = await apiClient.getPlayerLeaderboard();
    const metrics = (response.data as any)?.metrics;
    if (Array.isArray(metrics))
      livePlayerStatsInsights.value = metrics.reduce(
        (
          result: Record<
            string,
            {
              wins: number;
              losses: number;
              contribution: number;
              attendance: number;
            }
          >,
          metric: any,
        ) => {
          result[metric.playerId] = {
            wins: Number(metric.wins) || 0,
            losses: Number(metric.losses) || 0,
            contribution: Number(metric.contribution) || 0,
            attendance: Number(metric.attendance) || 0,
          };
          return result;
        },
        {},
      );
  } catch {
    /* Animation remains available if Stats cannot be loaded. */
  }
};
const liveSplitProgressGroups = computed(() => {
  const visible = (filter: (player: any) => boolean) =>
    liveSplitAllPlayers.value.filter(
      (player) =>
        filter(player) &&
        !liveSplitDepartingPlayerIds.value.has(player.id) &&
        !liveSplitProcessedPlayerIds.value.has(player.id),
    );
  return [
    {
      label: "GK",
      step: 1,
      span: 1,
      players: visible((player) => isGoalkeeper(player.position)),
    },
    {
      label: "Tier 1–2",
      step: 2,
      span: 1,
      players: visible(
        (player) => !isGoalkeeper(player.position) && isLowTier(player.tier),
      ),
    },
    {
      label: "Tier 3–4",
      step: 3,
      span: 2,
      players: visible(
        (player) =>
          !isGoalkeeper(player.position) &&
          tierGroup(player.tier) >= 3 &&
          tierGroup(player.tier) <= 4,
      ),
    },
    {
      label: "Tier 5–6",
      step: 4,
      span: 1,
      players: visible(
        (player) => !isGoalkeeper(player.position) && tierGroup(player.tier) >= 5,
      ),
    },
  ];
});
const setLiveTierGroupRef = (
  label: string,
  element: HTMLElement | null,
): void => {
  liveTierGroupRefs.value[label] = element;
};
const setLiveTeamRef = (index: number, element: HTMLElement | null): void => {
  liveTeamRefs.value[index] = element;
};

const smoothScrollLiveProgressTo = (
  element: HTMLElement | null,
  alignment: "start" | "center" = "start",
): Promise<void> => {
  const container = liveTeamSplitContentRef.value;
  if (!element || !container || window.innerWidth >= 1024)
    return Promise.resolve();
  const offset =
    element.getBoundingClientRect().top - container.getBoundingClientRect().top;
  const target =
    alignment === "center"
      ? offset - (container.clientHeight - element.clientHeight) / 2
      : offset - 8;
  const from = container.scrollTop;
  const to = Math.max(
    0,
    Math.min(container.scrollHeight - container.clientHeight, from + target),
  );
  const distance = to - from;
  if (Math.abs(distance) < 2) return Promise.resolve();
  const duration = Math.min(550, Math.max(275, Math.abs(distance) * 0.625));
  const start = performance.now();
  return new Promise((resolve) => {
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      container.scrollTop = from + distance * eased;
      if (progress < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
};

const animateLiveAiThought = async (
  thought: string,
  pause: (milliseconds: number) => Promise<unknown>,
): Promise<void> => {
  const words = thought.match(/[^\s]+|\n/g) || [];
  const target =
    window.innerWidth < 1024 ? liveMobileAiWords : liveDesktopAiWords;
  target.value = [];
  const interval = Math.max(20, Math.floor(1000 / Math.max(words.length, 1)));
  for (const word of words) {
    target.value = [...target.value, word];
    await pause(interval);
  }
};
const closeLiveTeamSplitModal = (): void => {
  if (!liveTeamSplitDone.value) return;
  showLiveTeamSplitModal.value = false;
  if (livePreviewMode.value) showLivePreviewResultModal.value = true;
};

const openTeamCountModal = (tournamentId: string): void => {
  if (!canGenerateTeams(tournamentId) || teamGenerationLoading.value) return;
  selectedTeamField.value = canGenerateTeams(tournamentId, "FIELD_5")
    ? "FIELD_5"
    : "FIELD_7";
  selectedTeamCount.value = getTeamCount(tournamentId) as 2 | 3 | 4;
  teamCountModalTournamentId.value = tournamentId;
  showTeamCountModal.value = true;
};

const closeTeamCountModal = (): void => {
  showTeamCountModal.value = false;
  teamCountModalTournamentId.value = null;
};

/** Refresh after the AI modal has persisted a split. */
const handleAiTeamsApplied = async (): Promise<void> => {
  showAiTeamSplitModal.value = false;
  await fetchData();
};

/**
 * Open the shared AI split modal for the tournament selected in the team-count
 * dialog.
 *
 * @param apply true for the real split (offers "Áp dụng"), false for the test.
 */
const openAiTeamSplit = async (apply: boolean): Promise<void> => {
  const tournamentId = teamCountModalTournamentId.value;
  if (
    !tournamentId ||
    teamGenerationLoading.value ||
    !canGenerateTeams(tournamentId, selectedTeamField.value)
  )
    return;

  try {
    teamGenerationLoading.value = true;
    if (!attendanceDetailsMap.value.has(tournamentId))
      await fetchAttendanceDetails(tournamentId);

    // The AI endpoint builds the same roster the preview uses, so send the ids
    // and let the auth pair-filters come from the server.
    aiTeamSplitPlayerIds.value = getTeamPreviewPlayers(
      tournamentId,
      selectedTeamField.value,
    ).map((player: any) => player.id);
    aiTeamSplitBattlePairs.value = [];

    aiTeamSplitApplyTournamentId.value = apply ? tournamentId : null;
    aiTeamSplitApplyField.value = apply ? selectedTeamField.value : null;
    // The AI split must honour the pairs already accepted for this tournament,
    // so the id is sent even in preview mode; `apply` only controls writing.
    aiTeamSplitTournamentId.value = tournamentId;
    closeTeamCountModal();
    showAiTeamSplitModal.value = true;
  } catch (err: any) {
    toast.error(err.response?.data?.error || 'Không thể mở AI chia team');
  } finally {
    teamGenerationLoading.value = false;
  }
};

const playLiveTeamSplit = async (
  finalTeams: Array<{ players?: any[] }>,
  swaps: Array<{ firstId: string; secondId: string }> = [],
  repeatTeammateSwaps: Array<{ firstId: string; secondId: string }> = [],
): Promise<void> => {
  const pause = (milliseconds: number) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));
  const teams = finalTeams.map((team) => [...(team.players || [])]);
  [...repeatTeammateSwaps].reverse().forEach((swap) => {
    const firstTeam = teams.findIndex((team) =>
      team.some((player) => player.id === swap.firstId),
    );
    const secondTeam = teams.findIndex((team) =>
      team.some((player) => player.id === swap.secondId),
    );
    if (firstTeam < 0 || secondTeam < 0 || firstTeam === secondTeam) return;
    const firstIndex = teams[firstTeam].findIndex(
      (player) => player.id === swap.firstId,
    );
    const secondIndex = teams[secondTeam].findIndex(
      (player) => player.id === swap.secondId,
    );
    [teams[firstTeam][firstIndex], teams[secondTeam][secondIndex]] = [
      teams[secondTeam][secondIndex],
      teams[firstTeam][firstIndex],
    ];
  });
  await loadLivePlayerStatsInsights();
  liveTeamSplitTeams.value = teams.map(() => []);
  liveSplitAllPlayers.value = teams.flat();
  liveSplitDepartingPlayerIds.value = new Set();
  liveSplitProcessedPlayerIds.value = new Set();
  liveMobileAiWords.value = [];
  liveDesktopAiWords.value = [];
  liveTeamSplitDone.value = false;
  liveTeamSplitStage.value = 1;
  liveTeamSplitTitle.value = "Phân loại theo Tier";
  liveTeamSplitDescription.value =
    "Tách cầu thủ thành các nhóm để chuẩn bị chia đội.";
  liveTeamSplitThought.value = "AI đang rà soát danh sách cầu thủ tham gia...";
  showLiveTeamSplitModal.value = true;
  await nextTick();

  const groups = [
    {
      title: "Đang phân chia GK",
      description: "Ưu tiên phân bổ thủ môn cho các đội.",
      filter: (player: any) => isGoalkeeper(player.position),
    },
    {
      title: "Rải đều Tier 1–2",
      description: "Rải đều các cầu thủ Tier 1 và Tier 2.",
      filter: (player: any) =>
        !isGoalkeeper(player.position) && isLowTier(player.tier),
    },
    {
      title: "Cân bằng Tier 3–4",
      description: "Bổ sung nhóm Tier trung bình để cân bằng đội.",
      filter: (player: any) =>
        !isGoalkeeper(player.position) &&
        tierGroup(player.tier) >= 3 &&
        tierGroup(player.tier) <= 4,
    },
    {
      title: "Cân bằng Tier 5–6",
      description: "Hoàn thiện đội hình và tối ưu Tier trung bình.",
      filter: (player: any) =>
        !isGoalkeeper(player.position) && tierGroup(player.tier) >= 5,
    },
  ];

  for (let groupIndex = 0; groupIndex < groups.length; groupIndex += 1) {
    const group = groups[groupIndex];
    liveTeamSplitStage.value = groupIndex + 1;
    liveTeamSplitTitle.value = group.title;
    liveTeamSplitDescription.value = group.description;
    const perTeam = teams.map((team) => team.filter(group.filter));
    const rounds = Math.max(0, ...perTeam.map((team) => team.length));
    for (let round = 0; round < rounds; round += 1) {
      const assignments = perTeam
        .map((team, teamIndex) => ({ player: team[round], teamIndex }))
        .filter((item) => item.player);
      if (!assignments.length) continue;
      const thought = assignments
        .map(
          ({ player, teamIndex }) =>
            `🤖 ${player.name}: ${getLivePlayerStatsInsight(player)} → Team ${teamIndex + 1}`,
        )
        .join("\n");
      liveTeamSplitThought.value = thought;
      liveAiSequence.value += 1;
      await liveTeamSplitModalRef.value?.scrollToAiThought();
      await pause(1000);
      await animateLiveAiThought(thought, pause);
      await pause(1500);
      const tierGroupLabel = ["GK", "Tier 1–2", "Tier 3–4", "Tier 5–6"][
        groupIndex
      ];
      if (tierGroupLabel) {
        await liveTeamSplitModalRef.value?.scrollToElement(
          liveTierGroupRefs.value[tierGroupLabel],
          "center",
        );
        await pause(1000);
      }
      liveSplitDepartingPlayerIds.value = new Set(
        assignments.map(({ player }) => player.id),
      );
      await nextTick();
      await pause(1000);
      if (window.innerWidth < 1024) {
        await liveTeamSplitModalRef.value?.scrollToElement(
          liveTeamRefs.value[0],
          "start",
        );
        await pause(1000);
      }
      const next = liveTeamSplitTeams.value.map((team) => [...team]);
      assignments.forEach(({ player, teamIndex }) =>
        next[teamIndex].push(player),
      );
      liveTeamSplitTeams.value = next;
      liveSplitProcessedPlayerIds.value = new Set([
        ...liveSplitProcessedPlayerIds.value,
        ...assignments.map(({ player }) => player.id),
      ]);
      liveSplitDepartingPlayerIds.value = new Set();
      await nextTick();
      await pause(350);
    }
    if (groupIndex === 2) {
      const available = new Set(
        liveTeamSplitTeams.value.flat().map((player) => player.id),
      );
      for (const swap of swaps.filter(
        (item) => available.has(item.firstId) && available.has(item.secondId),
      )) {
        const firstTeam = liveTeamSplitTeams.value.findIndex((team) =>
          team.some((player) => player.id === swap.firstId),
        );
        const secondTeam = liveTeamSplitTeams.value.findIndex((team) =>
          team.some((player) => player.id === swap.secondId),
        );
        if (firstTeam < 0 || secondTeam < 0 || firstTeam === secondTeam)
          continue;
        const first = liveTeamSplitTeams.value[firstTeam].find(
          (player) => player.id === swap.firstId,
        );
        const second = liveTeamSplitTeams.value[secondTeam].find(
          (player) => player.id === swap.secondId,
        );
        if (!first || !second) continue;
        liveTeamSplitStage.value = 4;
        liveTeamSplitTitle.value = "Cân bằng Tier tạm thời";
        const thought = `🤖 Cân bằng Tier: ${first.name} (T${first.tier}, Team ${firstTeam + 1}) ↔ ${second.name} (T${second.tier}, Team ${secondTeam + 1})`;
        liveTeamSplitThought.value = thought;
        liveAiSequence.value += 1;
        await liveTeamSplitModalRef.value?.scrollToAiThought();
        await pause(1000);
        await animateLiveAiThought(thought, pause);
        await pause(1500);
        const next = liveTeamSplitTeams.value.map((team) => [...team]);
        next[firstTeam] = next[firstTeam].map((player) =>
          player.id === first.id ? second : player,
        );
        next[secondTeam] = next[secondTeam].map((player) =>
          player.id === second.id ? first : player,
        );
        liveTeamSplitTeams.value = next;
        await nextTick();
        await pause(1000);
      }
    }
  }
  for (const swap of repeatTeammateSwaps) {
    const firstTeam = liveTeamSplitTeams.value.findIndex((team) =>
      team.some((player) => player.id === swap.firstId),
    );
    const secondTeam = liveTeamSplitTeams.value.findIndex((team) =>
      team.some((player) => player.id === swap.secondId),
    );
    if (firstTeam < 0 || secondTeam < 0 || firstTeam === secondTeam) continue;
    const first = liveTeamSplitTeams.value[firstTeam].find(
      (player) => player.id === swap.firstId,
    );
    const second = liveTeamSplitTeams.value[secondTeam].find(
      (player) => player.id === swap.secondId,
    );
    if (!first || !second) continue;
    liveTeamSplitStage.value = 5;
    liveTeamSplitTitle.value = "Tránh đồng đội trùng tuần trước";
    const thought = `🤖 ${first.name} và ${second.name}: đổi đội để mỗi người không chung quá 1 đồng đội từ tuần trước`;
    liveTeamSplitThought.value = thought;
    liveAiSequence.value += 1;
    await liveTeamSplitModalRef.value?.scrollToAiThought();
    await pause(1000);
    await animateLiveAiThought(thought, pause);
    await pause(1500);
    const next = liveTeamSplitTeams.value.map((team) => [...team]);
    next[firstTeam] = next[firstTeam].map((player) =>
      player.id === first.id ? second : player,
    );
    next[secondTeam] = next[secondTeam].map((player) =>
      player.id === second.id ? first : player,
    );
    liveTeamSplitTeams.value = next;
    await nextTick();
    await pause(1000);
  }
  liveTeamSplitStage.value = 6;
  liveTeamSplitTitle.value = "Chốt kết quả";
  liveTeamSplitDescription.value = "Đội hình đã được lưu cho giải đấu.";
  liveTeamSplitThought.value = "AI đã hoàn tất chia đội cân bằng.";
  liveMobileAiWords.value = [
    "🤖",
    "AI",
    "đã",
    "hoàn",
    "tất",
    "chia",
    "đội",
    "cân",
    "bằng.",
  ];
  liveDesktopAiWords.value = [...liveMobileAiWords.value];
  // The final swaps move players between teams, so each team must be sorted
  // again: GK first, then Tier ascending. Without this a Tier 4 can appear
  // above a Tier 3 in the finished list.
  liveTeamSplitTeams.value = liveTeamSplitTeams.value.map((team) =>
    sortSplitTeamPlayers(team),
  );
  await nextTick();
  liveTeamSplitDone.value = true;
};
// The date preselected in the "Tạo mới" modal: the nearest Monday that runs in
// the future and does not already have a tournament. If the nearest Monday is
// taken (or already passed), move to the following Monday.
const suggestedTournamentDate = computed(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const candidate = new Date(nextMonday.value);
  const takenDates = new Set(
    weeklyTournaments.value
      .filter((tournament) => tournament.status !== "DELETED")
      .map((tournament) => toLocalDateKey(new Date(tournament.startDate))),
  );
  // Skip any Monday that is in the past or already has a tournament.
  for (let week = 0; week < 104; week += 1) {
    if (candidate.getTime() >= today.getTime() && !takenDates.has(toLocalDateKey(candidate))) {
      return new Date(candidate);
    }
    candidate.setDate(candidate.getDate() + 7);
  }
  return new Date(nextMonday.value);
});

const handleCreateNew = () => {
  // Always open the date picker; the create action itself validates the date.
  newTournamentDate.value = toLocalDateKey(suggestedTournamentDate.value);
  showCreateTournamentModal.value = true;
};

const closeCreateTournamentModal = () => {
  showCreateTournamentModal.value = false;
  newTournamentDate.value = "";
};

const createWeeklyTournamentFromSelectedDate = async () => {
  if (!newTournamentDate.value) return;
  await createWeeklyTournament(new Date(`${newTournamentDate.value}T00:00:00`));
};

// Create new weekly tournament
const createWeeklyTournament = async (tournamentDay: Date) => {
  if (loading.value) return;
  // The only real constraint is that a date can host one tournament. The date
  // is validated here, so the picker can open even while another tournament is
  // ongoing and the user may still schedule a later week.
  if (
    weeklyTournaments.value.some(
      (tournament) =>
        tournament.status !== "DELETED" &&
        toLocalDateKey(new Date(tournament.startDate)) ===
          toLocalDateKey(tournamentDay),
    )
  ) {
    toast.error("Ngày đã chọn đã có giải đấu. Vui lòng chọn ngày khác.");
    return;
  }

  try {
    loading.value = true;

    // Create dates in local time
    const startDate = new Date(tournamentDay);
    startDate.setHours(19, 0, 0, 0); // 7:00 PM local time

    const endDate = new Date(startDate.getTime() + 90 * 60_000);

    // Convert to ISO strings to preserve the exact time we want
    const startDateISO = startDate.toISOString();
    const endDateISO = endDate.toISOString();

    const tournamentData: CreateTournamentRequest = {
      name: `Giải hằng tuần - ${formatDate(startDate)}`,
      type: "WEEKLY" as const,
      status: "UPCOMING" as const,
      startDate: startDateISO,
      endDate: endDateISO,
    };
    tournamentData.cancellationDeadline =
      getDefaultCancellationDeadline(startDate).toISOString();

    await tournamentsStore.addTournament(tournamentData);
    closeCreateTournamentModal();
    await fetchData();
    toast.success("Đã tạo giải hằng tuần!");
  } catch (err: any) {
    console.error("Create weekly tournament error:", err);
    toast.error(err.response?.data?.error || "Không thể tạo giải hằng tuần");
  } finally {
    loading.value = false;
  }
};

const editTournament = (tournament: Tournament) => {
  // Navigate to regular tournaments page with edit functionality
  // Since we're reusing tournament functionality
  // You can implement this based on your tournament editing needs
};

const startTournament = async (tournamentId: string) => {
  try {
    const response = await apiClient.put(`/tournaments/${tournamentId}`, {
      status: "ONGOING",
    });

    if (response.success) {
      toast.success("Đã bắt đầu giải đấu!");
      await fetchData();
    } else {
      toast.error("Không thể bắt đầu giải đấu");
    }
  } catch (err: any) {
    console.error("Start tournament error:", err);
    toast.error(err.response?.data?.error || "Không thể bắt đầu giải đấu");
  }
};

const openScoresModal = async (tournamentId: string) => {
  scoresTournamentId.value = tournamentId;
  showScoresModal.value = true;

  // Initialize scores for all teams
  const tournament = weeklyTournaments.value.find((t) => t.id === tournamentId);
  if (tournament) {
    const teams = getTournamentTeams(tournament);
    teamScores.value.clear();

    // Use team scores directly from tournament data
    teams.forEach((team) => {
      teamScores.value.set(team.id, team.score || 0);
    });
  }
};

const getTeamScore = (teamId: string): number => {
  return teamScores.value.get(teamId) || 0;
};

const increaseScore = (teamId: string) => {
  const currentScore = teamScores.value.get(teamId) || 0;
  teamScores.value.set(teamId, currentScore + 1);
};

const decreaseScore = (teamId: string) => {
  const currentScore = teamScores.value.get(teamId) || 0;
  if (currentScore > 0) {
    teamScores.value.set(teamId, currentScore - 1);
  }
};

const saveScores = async () => {
  if (!scoresTournamentId.value) return;

  try {
    // Prepare scores data for API call - convert Map to object
    const scores: Record<string, number> = {};
    teamScores.value.forEach((score, teamId) => {
      scores[teamId] = score;
    });

    // Call the API to update tournament scores
    const response = await apiClient.updateTournamentScores(
      scoresTournamentId.value,
      scores,
    );

    if (response.success) {
      toast.success("Đã lưu điểm số!");

      // Update local tournament data immediately with new scores for instant UI feedback
      const tournament = weeklyTournaments.value.find(
        (t) => t.id === scoresTournamentId.value,
      );
      if (tournament?.teams) {
        tournament.teams.forEach((team) => {
          if (scores[team.id] !== undefined) {
            (team as any).score = scores[team.id];
          }
        });
      }

      // Refresh modal scores to reflect the changes
      if (scoresTournamentId.value) {
        await refreshModalScores(scoresTournamentId.value);
      }

      showScoresModal.value = false;
      scoresTournamentId.value = null;

      // Also refresh tournament data from backend to ensure consistency
      setTimeout(() => {
        tournamentsStore.fetchTournaments();
      }, 100);
    } else {
      throw new Error(response.error || "Không thể lưu điểm số");
    }
  } catch (err: any) {
    console.error("Save scores error:", err);
    toast.error(
      err.response?.data?.error || err.message || "Không thể lưu điểm số",
    );
  }
};

// Helper function to refresh modal scores
const refreshModalScores = async (tournamentId: string) => {
  // Refresh scores from tournament data instead of API call
  const tournament = weeklyTournaments.value.find((t) => t.id === tournamentId);
  if (tournament) {
    const teams = getTournamentTeams(tournament);
    teams.forEach((team) => {
      teamScores.value.set(team.id, team.score || 0);
    });
  }
};

const endTournament = async (tournamentId: string) => {
  // Check if tournament can be ended
  if (!canEndTournament(tournamentId)) {
    const statusMessage = getTournamentEndStatusMessage(tournamentId);
    toast.error(`Không thể kết thúc giải đấu: ${statusMessage}`);
    return;
  }

  endTournamentId.value = tournamentId;
  cancelledGkDiscountPlayerIds.value = new Set();

  // Auto-select the team with the highest score as winner and lowest score as loser
  const tournament = weeklyTournaments.value.find((t) => t.id === tournamentId);
  if (tournament) {
    const teams = getTournamentTeams(tournament);
    if (teams.length > 0) {
      const rankedTeams = tournament.format === "LEAGUE" ? leagueStandings(tournament) : teams;
      const highestScoreTeam = tournament.format === "LEAGUE" ? rankedTeams[0] : getHighestScoreTeam(teams);
      const lowestScoreTeam = tournament.format === "LEAGUE" ? rankedTeams[rankedTeams.length - 1] : getLowestScoreTeam(teams);

      selectedWinningTeam.value = highestScoreTeam;
      selectedLosingTeam.value = lowestScoreTeam;
    }
  }

  showEndTournamentModal.value = true;
};

const confirmEndTournament = async () => {
  if (!endTournamentId.value || endTournamentSaving.value) return;

  try {
    endTournamentSaving.value = true;
    // No need to send winnerId - backend will auto-select based on scores
    const response = await apiClient.put(
      `/tournaments/${endTournamentId.value}/end`,
      {
        cancelledGkDiscountPlayerIds: [...cancelledGkDiscountPlayerIds.value],
      },
    );

    if (response.success) {
      const data = response.data as any;
      let message = "Đã kết thúc giải đấu!";

      if (data.winner) {
        message += ` Đội thắng: ${data.winner.name} (${data.winner.score} điểm).`;
      }

      if (data.loser) {
        message += ` Đội thua: ${data.loser.name} (${data.loser.score} điểm).`;
      }

      if (data.playersUpdated > 0) {
        message += ` Đã cập nhật tiền cho ${data.playersUpdated} cầu thủ.`;
      }

      if (data.totalAdded > 0) {
        message += ` Tổng tiền cộng: ${data.totalAdded.toLocaleString("vi-VN")} ₫.`;
      }

      if (data.totalDeducted > 0) {
        message += ` Tổng tiền trừ: ${data.totalDeducted.toLocaleString("vi-VN")} ₫.`;
      }

      toast.success(message);
      await fetchData();
    } else {
      toast.error("Không thể kết thúc giải đấu");
    }
  } catch (err: any) {
    console.error("End tournament error:", err);
    toast.error(err.response?.data?.error || "Không thể kết thúc giải đấu");
  } finally {
    endTournamentSaving.value = false;
    showEndTournamentModal.value = false;
    endTournamentId.value = null;
    selectedWinningTeam.value = null;
    selectedLosingTeam.value = null;
    cancelledGkDiscountPlayerIds.value = new Set();
  }
};

const toggleTournamentProtection = async (tournament: Tournament) => {
  if (tournamentProtectionSaving.value) return;
  tournamentProtectionSaving.value = true;
  try {
    const response = await apiClient.setTournamentProtection(
      tournament.id,
      !tournament.isProtected,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể cập nhật Protect giải đấu");
    tournament.isProtected = !tournament.isProtected;
    toast.success(
      tournament.isProtected ? "Đã Protect giải đấu" : "Đã bỏ Protect giải đấu",
    );
  } catch (error: any) {
    toast.error(error.message || "Không thể cập nhật Protect giải đấu");
  } finally {
    tournamentProtectionSaving.value = false;
  }
};

const deleteTournament = async (id: string) => {
  // Find the tournament to show detailed confirmation
  const tournament =
    weeklyTournaments.value.find((t) => t.id === id) ||
    oldTournaments.value.find((t) => t.id === id);

  if (!tournament) {
    toast.error("Không tìm thấy giải đấu");
    return;
  }

  deleteTournamentData.value = tournament;
  deleteTournamentReason.value = "";
  showDeleteTournamentModal.value = true;
};

const closeDeleteTournamentModal = (): void => {
  showDeleteTournamentModal.value = false;
  deleteTournamentData.value = null;
  deleteTournamentReason.value = "";
};

const confirmDeleteTournament = async () => {
  if (!deleteTournamentData.value || !deleteTournamentReason.value.trim())
    return;

  try {
    await tournamentsStore.deleteTournament(
      deleteTournamentData.value.id,
      deleteTournamentReason.value.trim(),
    );

    await fetchData();
    toast.success(
      "Đã chuyển giải đấu sang trạng thái DELETED và không tính tiền.",
    );
  } catch (err: any) {
    console.error("Delete tournament error:", err);
    toast.error(err.response?.data?.error || "Không thể xóa giải đấu");
  } finally {
    closeDeleteTournamentModal();
  }
};

const confirmPermanentDeleteTournament = async () => {
  if (!deleteTournamentData.value || permanentDeleteSaving.value) return;

  permanentDeleteSaving.value = true;
  try {
    await apiClient.delete(
      `/tournaments/${deleteTournamentData.value.id}/permanent`,
    );
    await fetchData();
    toast.success("Đã xóa vĩnh viễn giải đấu và toàn bộ dữ liệu liên quan.");
    closeDeleteTournamentModal();
  } catch (err: any) {
    console.error("Permanently delete tournament error:", err);
    toast.error(
      err.response?.data?.error || "Không thể xóa vĩnh viễn giải đấu",
    );
  } finally {
    permanentDeleteSaving.value = false;
  }
};

// Clear Teams functions
const openClearTeamsModal = (tournamentId: string) => {
  clearTeamsModalTournamentId.value = tournamentId;
  showClearTeamsModal.value = true;
};

const closeClearTeamsModal = () => {
  showClearTeamsModal.value = false;
  clearTeamsModalTournamentId.value = null;
};

const confirmClearTeams = async () => {
  if (!clearTeamsModalTournamentId.value) return;

  try {
    const response = await apiClient.put(
      `/tournaments/${clearTeamsModalTournamentId.value}/clear-teams`,
    );

    if (response.success) {
      toast.success("Đã xóa toàn bộ đội!");
      await fetchData();
    } else {
      toast.error("Không thể xóa đội");
    }
  } catch (err: any) {
    console.error("Clear teams error:", err);
    toast.error(err.response?.data?.error || "Không thể xóa đội");
  } finally {
    showClearTeamsModal.value = false;
    clearTeamsModalTournamentId.value = null;
  }
};

const openStadiumCostModal = (tournament: Tournament) => {
  stadiumCostTournament.value = tournament;
  stadiumCostForm.value = getTournamentStadiumCost(tournament);
  showStadiumCostModal.value = true;
};

const loadAttendanceData = async (tournaments: Tournament[]): Promise<void> => {
  const tournamentIds = [
    ...new Set(tournaments.map((tournament) => tournament.id)),
  ];
  await Promise.all([
    ...tournamentIds.map((id) => fetchAttendance(id)),
    ...tournamentIds.map((id) => fetchAttendanceStats(id)),
    ...tournamentIds.map((id) => fetchAttendanceDetails(id)),
    ...tournamentIds.map((id) => fetchIncomingSwapRequests(id)),
    ...tournamentIds.map((id) => systemStore.fetchAdditionalCosts(id)),
  ]);
};

const handleFilterChange = async (filter: string): Promise<void> => {
  activeFilter.value = filter;
  if (filter === "Giải đấu cũ" && selectedOldTournament.value) {
    await loadAttendanceData([selectedOldTournament.value]);
  }
};

const togglePendingPlayer = (playerId: string): void => {
  const selected = new Set(selectedPendingPlayerIds.value);
  if (selected.has(playerId)) selected.delete(playerId);
  else selected.add(playerId);
  selectedPendingPlayerIds.value = selected;
};

const toggleAllPendingPlayers = (): void => {
  const pendingPlayerIds = getFilteredModalData().map((item) => item.player.id);
  const allSelected =
    pendingPlayerIds.length > 0 &&
    pendingPlayerIds.every((playerId) =>
      selectedPendingPlayerIds.value.has(playerId),
    );
  const selected = new Set(selectedPendingPlayerIds.value);
  if (allSelected)
    pendingPlayerIds.forEach((playerId) => selected.delete(playerId));
  else pendingPlayerIds.forEach((playerId) => selected.add(playerId));
  selectedPendingPlayerIds.value = selected;
};

const registerSelectedPlayers = async (): Promise<void> => {
  const tournamentId = attendanceModalTournamentId.value;
  const playerIds = [...selectedPendingPlayerIds.value];
  if (!tournamentId || playerIds.length === 0 || batchAttendanceSaving.value)
    return;

  try {
    batchAttendanceSaving.value = true;
    const response = await apiClient.put<{
      updatedCount: number;
      playerIds: string[];
    }>(`/tournaments/${tournamentId}/attendance/batch`, { playerIds });
    if (!response.success)
      throw new Error(response.error || "Không thể đăng ký cầu thủ");

    const updatedPlayerIds = new Set(response.data?.playerIds || []);
    attendanceModalData.value = attendanceModalData.value.map((item) =>
      updatedPlayerIds.has(item.player.id)
        ? { ...item, status: "ATTEND", field5: true, field7: true }
        : item,
    );
    attendanceDetailsMap.value.set(tournamentId, attendanceModalData.value);
    selectedPendingPlayerIds.value = new Set();
    await fetchAttendanceStats(tournamentId);
    toast.success(`Đã đăng ký ${response.data?.updatedCount || 0} cầu thủ`);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể đăng ký cầu thủ",
    );
  } finally {
    batchAttendanceSaving.value = false;
  }
};

const closeStadiumCostModal = () => {
  showStadiumCostModal.value = false;
  stadiumCostTournament.value = null;
  stadiumCostForm.value = null;
};

const openSponsorMoneyModal = (tournament: Tournament) => {
  sponsorMoneyTournament.value = tournament;
  selectedSponsorMoney.value = getTournamentSponsorMoney(tournament);
  showSponsorMoneyModal.value = true;
};

const closeSponsorMoneyModal = () => {
  showSponsorMoneyModal.value = false;
  sponsorMoneyTournament.value = null;
};

const saveSponsorMoney = async () => {
  if (!sponsorMoneyTournament.value || sponsorMoneySaving.value) return;
  try {
    sponsorMoneySaving.value = true;
    const response = await apiClient.updateTournament(
      sponsorMoneyTournament.value.id,
      { sponsorMoney: selectedSponsorMoney.value },
    );
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể lưu tiền tài trợ");
    const tournament = weeklyTournaments.value.find(
      (item) => item.id === sponsorMoneyTournament.value?.id,
    );
    if (tournament)
      tournament.sponsorMoney = (response.data as Tournament).sponsorMoney;
    toast.success("Đã cập nhật tiền tài trợ");
    closeSponsorMoneyModal();
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể lưu tiền tài trợ",
    );
  } finally {
    sponsorMoneySaving.value = false;
  }
};

const saveStadiumCost = async () => {
  if (
    !stadiumCostTournament.value ||
    stadiumCostForm.value === null ||
    stadiumCostForm.value < 0 ||
    stadiumCostSaving.value
  )
    return;

  try {
    stadiumCostSaving.value = true;
    const response = await apiClient.updateTournament(
      stadiumCostTournament.value.id,
      {
        stadiumCost: Math.round(stadiumCostForm.value),
      },
    );
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể lưu chi phí sân");

    const tournament = weeklyTournaments.value.find(
      (item) => item.id === stadiumCostTournament.value?.id,
    );
    if (tournament)
      tournament.stadiumCost = (response.data as Tournament).stadiumCost;
    toast.success("Đã cập nhật chi phí sân");
    closeStadiumCostModal();
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể lưu chi phí sân",
    );
  } finally {
    stadiumCostSaving.value = false;
  }
};

const openTournamentTimeModal = (tournament: Tournament) => {
  const date = new Date(tournament.startDate);
  selectedTournamentTime.value = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  const endDate = tournament.endDate ? new Date(tournament.endDate) : null;
  const durationMinutes =
    endDate && endDate.getTime() > date.getTime()
      ? Math.round((endDate.getTime() - date.getTime()) / 60_000)
      : 90;
  selectedTournamentDuration.value = durationMinutes >= 105 ? 120 : 90;
  timeTournament.value = tournament;
  showTournamentTimeModal.value = true;
};

const closeTournamentTimeModal = () => {
  showTournamentTimeModal.value = false;
  timeTournament.value = null;
};

const adjustTournamentTime = (minutesToAdjust: number): void => {
  const [hours, minutes] = selectedTournamentTime.value.split(":").map(Number);
  const totalMinutes =
    (((hours * 60 + minutes + minutesToAdjust) % 1440) + 1440) % 1440;
  selectedTournamentTime.value = `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
};

const saveTournamentTime = async () => {
  if (!timeTournament.value || tournamentTimeSaving.value) return;

  try {
    tournamentTimeSaving.value = true;
    const [hours, minutes] = selectedTournamentTime.value
      .split(":")
      .map(Number);
    const startDate = new Date(timeTournament.value.startDate);
    startDate.setHours(hours, minutes, 0, 0);
    const endDate = new Date(
      startDate.getTime() + selectedTournamentDuration.value * 60_000,
    );
    const response = await apiClient.updateTournament(timeTournament.value.id, {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    });
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể lưu giờ thi đấu");

    const tournament = weeklyTournaments.value.find(
      (item) => item.id === timeTournament.value?.id,
    );
    if (tournament) {
      // Update the badge immediately, then reconcile with the canonical
      // tournament payload so both start and end time stay in sync.
      tournament.startDate =
        (response.data as Tournament).startDate || startDate.toISOString();
      tournament.endDate =
        (response.data as Tournament).endDate || endDate.toISOString();
    }
    await tournamentsStore.fetchTournaments();
    toast.success("Đã cập nhật giờ thi đấu");
    closeTournamentTimeModal();
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể lưu giờ thi đấu",
    );
  } finally {
    tournamentTimeSaving.value = false;
  }
};

const getDefaultCancellationDeadline = (startDate: string | Date): Date => {
  const deadline = new Date(startDate);
  const startTime = deadline.getTime();
  const daysSinceThursday = (deadline.getDay() - 4 + 7) % 7;
  deadline.setDate(deadline.getDate() - daysSinceThursday);
  deadline.setHours(14, 0, 0, 0);
  if (deadline.getTime() >= startTime) deadline.setDate(deadline.getDate() - 7);
  return deadline;
};

const openCancellationDeadlineModal = (tournament: Tournament) => {
  cancellationDeadlineTournament.value = tournament;
  const defaultDeadline = getDefaultCancellationDeadline(tournament.startDate);
  const deadline = tournament.cancellationDeadline
    ? new Date(tournament.cancellationDeadline)
    : defaultDeadline.getTime() > Date.now()
      ? defaultDeadline
      : null;
  selectedCancellationDeadline.value = deadline
    ? toDateTimeLocalValue(deadline)
    : "";
  currentTimestamp.value = Date.now();
  showCancellationDeadlineModal.value = true;
};

const closeCancellationDeadlineModal = () => {
  showCancellationDeadlineModal.value = false;
  cancellationDeadlineTournament.value = null;
  selectedCancellationDeadline.value = "";
};

const saveCancellationDeadline = async () => {
  if (
    !cancellationDeadlineTournament.value ||
    !selectedCancellationDeadline.value ||
    cancellationDeadlineSaving.value
  )
    return;
  const deadline = new Date(selectedCancellationDeadline.value);
  const startDate = new Date(cancellationDeadlineTournament.value.startDate);
  if (
    Number.isNaN(deadline.getTime()) ||
    deadline.getTime() <= Date.now() ||
    deadline.getTime() >= startDate.getTime()
  ) {
    toast.error(
      "Thời gian chốt hủy phải sau thời điểm hiện tại và trước giờ diễn ra giải đấu",
    );
    return;
  }
  try {
    cancellationDeadlineSaving.value = true;
    const response = await apiClient.updateTournament(
      cancellationDeadlineTournament.value.id,
      {
        cancellationDeadline: deadline.toISOString(),
      },
    );
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể lưu thời gian chốt hủy");
    const tournament = weeklyTournaments.value.find(
      (item) => item.id === cancellationDeadlineTournament.value?.id,
    );
    if (tournament)
      tournament.cancellationDeadline =
        (response.data as Tournament).cancellationDeadline ?? null;
    toast.success("Đã cập nhật thời gian chốt hủy");
    closeCancellationDeadlineModal();
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể lưu thời gian chốt hủy",
    );
  } finally {
    cancellationDeadlineSaving.value = false;
  }
};

const openFundContributionModal = (tournament: Tournament) => {
  fundContributionTournament.value = tournament;
  fundContributionForm.value = getTournamentFundContribution(tournament);
  showFundContributionModal.value = true;
};

const openPitchTypeModal = (tournament: Tournament) => {
  pitchTypeTournament.value = tournament;
  const field5Count = getFieldAttendanceCount(tournament.id, "FIELD_5");
  const field7Count = getFieldAttendanceCount(tournament.id, "FIELD_7");
  selectedPitchType.value = field5Count > field7Count ? "FIELD_5" : "FIELD_7";
  showPitchTypeModal.value = true;
};

const savePitchType = async () => {
  if (!pitchTypeTournament.value) return;
  try {
    const response = await apiClient.updateTournament(
      pitchTypeTournament.value.id,
      { pitchType: selectedPitchType.value },
    );
    if (!response.success)
      throw new Error(response.error || "Không thể cập nhật sân");
    showPitchTypeModal.value = false;
    await fetchData();
    toast.success("Đã chọn sân");
  } catch (error: any) {
    toast.error(error.message || "Không thể cập nhật sân");
  }
};

const openMaxAttendanceModal = (tournament: Tournament) => {
  maxAttendanceTournament.value = tournament;
  selectedMaxAttendance.value = tournament.maxAttendance ?? null;
  showMaxAttendanceModal.value = true;
};

const closeMaxAttendanceModal = () => {
  showMaxAttendanceModal.value = false;
  maxAttendanceTournament.value = null;
  selectedMaxAttendance.value = null;
};

const saveMaxAttendance = async () => {
  if (!maxAttendanceTournament.value || maxAttendanceSaving.value) return;
  try {
    maxAttendanceSaving.value = true;
    const response = await apiClient.updateTournament(
      maxAttendanceTournament.value.id,
      { maxAttendance: selectedMaxAttendance.value },
    );
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể lưu số lượng cầu thủ");
    const tournament = weeklyTournaments.value.find(
      (item) => item.id === maxAttendanceTournament.value?.id,
    );
    if (tournament)
      tournament.maxAttendance =
        (response.data as Tournament).maxAttendance ?? null;
    toast.success(
      selectedMaxAttendance.value
        ? `Đã giới hạn tối đa ${selectedMaxAttendance.value} cầu thủ`
        : "Đã bỏ giới hạn số lượng cầu thủ",
    );
    closeMaxAttendanceModal();
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể lưu số lượng cầu thủ",
    );
  } finally {
    maxAttendanceSaving.value = false;
  }
};

const openTournamentFormatModal = (tournament: Tournament): void => {
  tournamentFormatTournament.value = tournament;
  selectedTournamentFormat.value = tournament.format || "SCORE";
  showTournamentFormatModal.value = true;
};

const closeTournamentFormatModal = (): void => {
  showTournamentFormatModal.value = false;
  tournamentFormatTournament.value = null;
};

const saveTournamentFormat = async (): Promise<void> => {
  if (!tournamentFormatTournament.value || tournamentFormatSaving.value) return;
  tournamentFormatSaving.value = true;
  try {
    const response = await apiClient.updateTournament(
      tournamentFormatTournament.value.id,
      { format: selectedTournamentFormat.value },
    );
    if (!response.success)
      throw new Error(response.error || "Không thể cập nhật thể thức");
    await fetchData();
    closeTournamentFormatModal();
    toast.success(`Đã chọn thể thức ${selectedTournamentFormat.value}`);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể cập nhật thể thức",
    );
  } finally {
    tournamentFormatSaving.value = false;
  }
};

const closeFundContributionModal = () => {
  showFundContributionModal.value = false;
  fundContributionTournament.value = null;
  fundContributionForm.value = null;
};

const saveFundContribution = async () => {
  if (
    !fundContributionTournament.value ||
    fundContributionForm.value === null ||
    fundContributionForm.value < 0 ||
    fundContributionSaving.value
  )
    return;

  try {
    fundContributionSaving.value = true;
    const response = await apiClient.updateTournament(
      fundContributionTournament.value.id,
      {
        fundContribution: Math.round(fundContributionForm.value),
      },
    );
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể lưu số tiền trích quỹ");

    const tournament = weeklyTournaments.value.find(
      (item) => item.id === fundContributionTournament.value?.id,
    );
    if (tournament)
      tournament.fundContribution =
        (response.data as Tournament).fundContribution || 0;
    toast.success("Đã cập nhật số tiền trích quỹ");
    closeFundContributionModal();
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể lưu số tiền trích quỹ",
    );
  } finally {
    fundContributionSaving.value = false;
  }
};

// Additional Cost functions
const openAdditionalCostModal = async (tournament: Tournament) => {
  if (tournament.selfFunded) {
    toast.error("Giải tự túc không hỗ trợ chi phí phát sinh");
    return;
  }
  selectedTournamentForCosts.value = tournament;
  showAdditionalCostModal.value = true;
  editingCostId.value = null;
  additionalCostForm.value = {
    description: "",
    amount: null,
  };
  // Fetch additional costs for this tournament
  await systemStore.fetchAdditionalCosts(tournament.id);
  if (currentAdditionalCosts.value.length === 0) {
    additionalCostForm.value.description = "Tiền Nước";
  }
};

const toggleSelfFunded = async (tournament: Tournament) => {
  if (selfFundedSaving.value || tournament.isProtected) {
    if (tournament.isProtected)
      toast.error("Giải đấu đã Protect, không thể thay đổi chế độ quỹ");
    return;
  }

  try {
    selfFundedSaving.value = true;
    const response = await apiClient.updateTournament(tournament.id, {
      selfFunded: !tournament.selfFunded,
    });
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể cập nhật chế độ tự túc");

    const updatedTournament = response.data as Tournament;
    Object.assign(tournament, updatedTournament);
    await Promise.all([
      systemStore.fetchAdditionalCosts(tournament.id),
      fetchAttendance(tournament.id),
      fetchAttendanceDetails(tournament.id),
      fetchAttendanceStats(tournament.id),
    ]);
    toast.success(
      updatedTournament.selfFunded
        ? "Đã bật Tự túc: Sponsor, nước, Ngôi sao hy vọng và chi phí phát sinh đã được tắt"
        : "Đã tắt chế độ Tự túc",
    );
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể cập nhật chế độ tự túc",
    );
  } finally {
    selfFundedSaving.value = false;
  }
};

const toggleTournamentTest = async (tournament: Tournament): Promise<void> => {
  if (testTournamentSaving.value || tournament.isProtected) {
    if (tournament.isProtected)
      toast.error("Giải đấu đã Protect, không thể thay đổi Test giải");
    return;
  }
  try {
    testTournamentSaving.value = true;
    const response = await apiClient.updateTournament(tournament.id, {
      isTest: !tournament.isTest,
    });
    if (!response.success || !response.data)
      throw new Error(response.error || "Không thể cập nhật Test giải");
    Object.assign(tournament, response.data as Tournament);
    toast.success(
      tournament.isTest
        ? "Đã bật Test giải: chỉ admin thấy giải này"
        : "Đã tắt Test giải",
    );
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể cập nhật Test giải",
    );
  } finally {
    testTournamentSaving.value = false;
  }
};

const closeAdditionalCostModal = () => {
  showAdditionalCostModal.value = false;
  selectedTournamentForCosts.value = null;
  editingCostId.value = null;
  additionalCostForm.value = {
    description: "",
    amount: null,
  };
};

const editAdditionalCost = (cost: any) => {
  additionalCostForm.value = {
    description: cost.description,
    amount: cost.amount,
  };
  editingCostId.value = cost.id;
};

const cancelEdit = () => {
  additionalCostForm.value = {
    description: "",
    amount: null,
  };
  editingCostId.value = null;
};

const saveAdditionalCost = async () => {
  if (!selectedTournamentForCosts.value || additionalCostLoading.value) return;

  // Client-side validation
  if (additionalCostForm.value.description.trim().length < 3) {
    toast.error("Mô tả phải có ít nhất 3 ký tự");
    return;
  }

  if (
    !additionalCostForm.value.amount ||
    additionalCostForm.value.amount <= 0
  ) {
    toast.error("Số tiền phải lớn hơn 0");
    return;
  }

  try {
    additionalCostLoading.value = true;

    const costData = {
      description: additionalCostForm.value.description.trim(),
      amount: additionalCostForm.value.amount,
    };

    let response;
    if (editingCostId.value) {
      // Edit existing cost
      response = await systemStore.updateAdditionalCost(
        editingCostId.value,
        costData,
      );
      if (response) {
        toast.success("Đã cập nhật chi phí phát sinh");
      }
    } else {
      // Add new cost
      response = await systemStore.createAdditionalCost({
        tournamentId: selectedTournamentForCosts.value.id,
        ...costData,
      });
      if (response) {
        toast.success("Đã thêm chi phí phát sinh");
      }
    }

    if (response) {
      // Reset form
      additionalCostForm.value = {
        description: "",
        amount: null,
      };
      editingCostId.value = null;
      // Refresh the costs
      await systemStore.fetchAdditionalCosts(
        selectedTournamentForCosts.value.id,
      );
    }
  } catch (err: any) {
    console.error("Save additional cost error:", err);
    toast.error(err.response?.data?.error || "Không thể lưu chi phí phát sinh");
  } finally {
    additionalCostLoading.value = false;
  }
};

const deleteAdditionalCost = async (costId: string) => {
  deleteCostId.value = costId;
  showDeleteCostModal.value = true;
};

const confirmDeleteCost = async () => {
  if (!deleteCostId.value) return;

  try {
    const success = await systemStore.deleteAdditionalCost(deleteCostId.value);
    if (success) {
      toast.success("Đã xóa chi phí phát sinh");
      // Refresh the costs if we have a selected tournament
      if (selectedTournamentForCosts.value) {
        await systemStore.fetchAdditionalCosts(
          selectedTournamentForCosts.value.id,
        );
      }
    }
  } catch (err: any) {
    console.error("Delete additional cost error:", err);
    toast.error(err.response?.data?.error || "Không thể xóa chi phí phát sinh");
  } finally {
    showDeleteCostModal.value = false;
    deleteCostId.value = null;
  }
};

// Helper function to extract team number from team name
const getTeamNumber = (teamName: string): string => {
  // Extract number from team name like "Team 1 - 2025-07-21" => "1"
  const match = teamName.match(/Team (\d+)/);
  return match ? match[1] : teamName.charAt(teamName.length - 1);
};

const displayTeamName = (teamName: string): string => {
  const generatedTeamName = teamName.match(/^(Team\s+\d+)/i);
  return generatedTeamName?.[1] || teamName.replace(/\s*\([^)]*\)\s*$/, "");
};

const getTeamJerseyLabel = (teamName: string): string =>
  ({
    "1": "Áo xanh lá",
    "2": "Áo cam",
    "3": "Áo xanh dương",
    "4": "Áo trắng",
  })[getTeamNumber(teamName)] || "";

const getTeamNumberClass = (teamName: string): string =>
  ({
    "1": "bg-green-600 text-white",
    "2": "bg-orange-500 text-white",
    "3": "bg-blue-600 text-white",
    "4": "border border-gray-300 bg-white text-gray-900",
  })[getTeamNumber(teamName)] || "bg-primary-600 text-white";

const getTeamCardClass = (teamName: string): string =>
  ({
    "1": "border-green-300",
    "2": "border-orange-300",
    "3": "border-blue-300",
    "4": "border-gray-300",
  })[getTeamNumber(teamName)] || "border-primary-200";

const getTeamTextClass = (teamName: string): string =>
  ({
    "1": "text-green-700",
    "2": "text-orange-700",
    "3": "text-blue-700",
    "4": "text-gray-700",
  })[getTeamNumber(teamName)] || "text-primary-700";

// Helper function to get the team with the highest score
const getHighestScoreTeam = (teams: any[]): any | null => {
  if (!teams || teams.length === 0) return null;
  return teams.reduce((highest, current) => {
    const currentScore = current.score || 0;
    const highestScore = highest.score || 0;
    return currentScore > highestScore ? current : highest;
  });
};

// Helper function to get sorted teams by score (highest to lowest)
const getSortedTeamsByScore = (teams: any[]): any[] => {
  if (!teams || teams.length === 0) return [];
  return [...teams].sort((a, b) => (b.score || 0) - (a.score || 0));
};

// Helper function to get the team with the lowest score
const getLowestScoreTeam = (teams: any[]): any | null => {
  if (!teams || teams.length === 0) return null;
  return teams.reduce((lowest, current) => {
    const currentScore = current.score || 0;
    const lowestScore = lowest.score || 0;
    return currentScore < lowestScore ? current : lowest;
  });
};

// Helper function to calculate betting win amount based on number of teams
// Helper function to get betting count from attendance details
const isAttendingSelectedPitch = (
  tournamentId: string,
  attendance: Pick<
    TournamentAttendanceDetails,
    "status" | "field5" | "field7" | "notOnField"
  >,
): boolean => {
  if (attendance.status !== "ATTEND") return false;
  const pitchType = getTournamentById(tournamentId)?.pitchType;
  return pitchType === "FIELD_5"
    ? Boolean(attendance.field5)
    : pitchType === "FIELD_7"
      ? Boolean(attendance.field7)
      : true;
};

const getBettingCount = (tournamentId: string): number => {
  const details = attendanceDetailsMap.value.get(tournamentId);
  if (!details || !Array.isArray(details) || !details.length) return 0;
  return details.filter(
    (detail: any) =>
      detail.bet === true && isAttendingSelectedPitch(tournamentId, detail),
  ).length;
};

const getWaterCount = (tournamentId: string): number => {
  const details = attendanceDetailsMap.value.get(tournamentId);
  return Array.isArray(details)
    ? details.filter(
        (detail: any) =>
          detail.status === "ATTEND" && detail.withWater === true,
      ).length
    : 0;
};

// Helper function to calculate betting win amount based on number of teams
const getBettingWinAmount = (): number => 20000;
const getBettingLossAmount = (): number => 10000;

// Helper function to get attendance status for a player in a tournament
const getAttendanceStatus = (
  tournamentId: string,
  playerId: string,
): string => {
  const details = attendanceDetailsMap.value.get(tournamentId);
  if (!details || !Array.isArray(details)) return "NULL";

  const playerAttendance = details.find((d: any) => d.playerId === playerId);
  return playerAttendance?.status || "NULL";
};

// Check if tournament can be ended (clear winner and loser)
const canEndTournament = (tournamentId: string): boolean => {
  const tournament = weeklyTournaments.value.find((t) => t.id === tournamentId);
  if (!tournament || tournament.status !== "ONGOING") return false;

  if (tournament.format === "LEAGUE") {
    return Boolean(tournament.matches?.length) && tournament.matches!.every(
      (match: any) => match.status === "COMPLETED",
    );
  }

  const teams = getTournamentTeams(tournament);
  if (teams.length < 2) return false;

  // Get all unique scores
  const scores = teams.map((team) => team.score || 0);
  const uniqueScores = [...new Set(scores)].sort((a, b) => b - a); // Sort descending

  if (uniqueScores.length < 2) return false; // All teams have same score

  const highestScore = uniqueScores[0];
  const lowestScore = uniqueScores[uniqueScores.length - 1];

  // Count teams with highest score
  const teamsWithHighestScore = teams.filter(
    (team) => (team.score || 0) === highestScore,
  );
  // Count teams with lowest score
  const teamsWithLowestScore = teams.filter(
    (team) => (team.score || 0) === lowestScore,
  );

  // Can end only if there's exactly one team with highest score and one with lowest score
  return (
    teamsWithHighestScore.length === 1 && teamsWithLowestScore.length === 1
  );
};

// Get tournament end status message
const getTournamentEndStatusMessage = (tournamentId: string): string => {
  const tournament = weeklyTournaments.value.find((t) => t.id === tournamentId);
  if (!tournament || tournament.status !== "ONGOING") return "";

  if (tournament.format === "LEAGUE") {
    const remaining = (tournament.matches || []).filter(
      (match: any) => match.status !== "COMPLETED",
    ).length;
    return remaining ? `Còn ${remaining} trận chưa kết thúc` : "";
  }

  const teams = getTournamentTeams(tournament);
  if (teams.length < 2) return "Cần ít nhất 2 đội";

  const scores = teams.map((team) => team.score || 0);
  const uniqueScores = [...new Set(scores)].sort((a, b) => b - a);

  if (uniqueScores.length < 2) return "Tất cả đội có cùng điểm số";

  const highestScore = uniqueScores[0];
  const lowestScore = uniqueScores[uniqueScores.length - 1];

  const teamsWithHighestScore = teams.filter(
    (team) => (team.score || 0) === highestScore,
  );
  const teamsWithLowestScore = teams.filter(
    (team) => (team.score || 0) === lowestScore,
  );

  if (teamsWithHighestScore.length > 1) {
    return `${teamsWithHighestScore.length} đội đồng điểm cao nhất (${highestScore})`;
  }

  if (teamsWithLowestScore.length > 1) {
    return `${teamsWithLowestScore.length} đội đồng điểm thấp nhất (${lowestScore})`;
  }

  return ""; // Can end tournament
};

const loadPendingRegistrationTopUps = async (): Promise<void> => {
  try {
    const response = await apiClient.getMyPendingMoneyTopUps();
    if (!response.success) throw new Error("Không thể tải tiền nạp chờ duyệt");

    const data = (response.data || {}) as { totalPending?: number };
    pendingRegistrationTopUpAmount.value = Number(data.totalPending || 0);
  } catch {
    // Keep the registration rule conservative if pending top-ups cannot load.
    pendingRegistrationTopUpAmount.value = 0;
  }
};

const refreshPendingRegistrationTopUps = (): void => {
  void (async () => {
    await loadPendingRegistrationTopUps();

    // A rejected pending top-up can make the server remove the player from an
    // upcoming tournament. Refresh attendance too, so the CTA immediately
    // switches back to “Tham gia” and exposes the payment action.
    const activeTournaments = weeklyTournaments.value.filter(
      (tournament) => tournament.status !== "COMPLETED",
    );
    await Promise.all(
      activeTournaments.flatMap((tournament) => [
        fetchAttendance(tournament.id),
        fetchAttendanceStats(tournament.id),
        fetchAttendanceDetails(tournament.id, false),
        fetchIncomingSwapRequests(tournament.id),
      ]),
    );
  })();
};

// Fetch all data
const fetchData = async () => {
  try {
    await Promise.all([
      tournamentsStore.fetchTournaments(),
      teamsStore.fetchTeams(),
      systemStore.fetchSystemSettings(),
      loadPendingRegistrationTopUps(),
    ]);
    await loadOldTournaments();

    const liveMatchIds = weeklyTournaments.value
      .filter(
        (tournament) =>
          tournament.format === "LEAGUE" && tournament.status === "ONGOING",
      )
      .flatMap((tournament: any) => tournament.matches || [])
      .filter((match: any) => match.status === "LIVE")
      .map((match: any) => match.id);
    if (liveMatchIds.length) {
      expandedLeagueMatchIds.value = new Set([
        ...expandedLeagueMatchIds.value,
        ...liveMatchIds,
      ]);
      await Promise.all(liveMatchIds.map((matchId) => loadLeagueMatchDetail(matchId)));
      if (window.innerWidth < 768) {
        await nextTick();
        await smoothScrollToLeagueMatch(liveMatchIds[0]);
      }
    }

    // Only load attendance for the currently displayed tournament on first render.
    // Historical tournaments are loaded on demand when the user opens that tab.
    await loadAttendanceData(
      weeklyTournaments.value.filter(
        (tournament) => tournament.status !== "COMPLETED",
      ),
    );
  } catch (err: any) {
    console.error("Fetch data error:", err);
    toast.error(err.response?.data?.error || "Không thể tải dữ liệu");
  }
};

let challengePollTimer: number | undefined;
let challengePollInFlight = false;

/*
 * Automatic weekly registration.
 *
 * The server decides who to register (opted-in players with a non-negative
 * balance); this page only prompts it regularly so a player whose balance
 * becomes positive while the page is open still gets registered.
 */
let autoRegisterPollTimer: number | undefined;
let autoRegisterPollInFlight = false;

const runAutoRegistrationForVisibleTournaments = async (): Promise<void> => {
  if (autoRegisterPollInFlight || document.visibilityState === "hidden") return;
  autoRegisterPollInFlight = true;
  try {
    /*
     * Only future weekly tournaments are candidates: registering for a
     * tournament that already started (or ended) would be meaningless and the
     * server rejects it anyway.
     */
    const targets = weeklyTournaments.value.filter(
      (tournament) =>
        ["UPCOMING", "ONGOING"].includes(tournament.status)
        && new Date(tournament.startDate).getTime() > Date.now(),
    );

    let added = false;
    for (const tournament of targets) {
      const response = await apiClient.runAutoRegistration(tournament.id);
      if (response.success && (response.data as any)?.registered?.length) {
        added = true;
      }
    }

    // Refresh so a newly auto-registered player appears without a manual reload.
    if (added) await fetchData();
  } catch {
    // Automatic registration must never interrupt normal use of the page.
  } finally {
    autoRegisterPollInFlight = false;
  }
};

const pollIncomingChallenges = async (): Promise<void> => {
  if (
    challengePollInFlight ||
    document.visibilityState === "hidden" ||
    !(authStore.currentUser?.playerId || authStore.currentUser?.player?.id)
  ) {
    return;
  }
  const openChallengeTournamentIds = weeklyTournaments.value
    .filter(
      (tournament) =>
        tournament.status === "UPCOMING" && !tournament.teams.length,
    )
    .map((tournament) => tournament.id);
  if (!openChallengeTournamentIds.length) return;

  challengePollInFlight = true;
  try {
    await Promise.all(
      openChallengeTournamentIds.map((tournamentId) =>
        fetchAttendanceDetails(tournamentId, false),
      ),
    );
  } finally {
    challengePollInFlight = false;
  }
};

const handleChallengeVisibilityChange = (): void => {
  if (document.visibilityState === "visible") void pollIncomingChallenges();
};

onMounted(async () => {
  await fetchData();
  void loadPinnedPoll();
  document.addEventListener(
    "visibilitychange",
    handleChallengeVisibilityChange,
  );
  window.addEventListener(
    "pending-money-top-ups-changed",
    refreshPendingRegistrationTopUps,
  );
  challengePollTimer = window.setInterval(
    () => void pollIncomingChallenges(),
    5_000,
  );
  // Check fairly often: a balance can flip positive at any moment (an approved
  // top-up, a refund), and the player expects to be registered shortly after.
  void runAutoRegistrationForVisibleTournaments();
  autoRegisterPollTimer = window.setInterval(
    () => void runAutoRegistrationForVisibleTournaments(),
    20_000,
  );
});

const cancellationDeadlineTimer = window.setInterval(() => {
  currentTimestamp.value = Date.now();
}, 30_000);

onBeforeUnmount(() => {
  window.clearInterval(cancellationDeadlineTimer);
  if (challengePollTimer) window.clearInterval(challengePollTimer);
  if (autoRegisterPollTimer) window.clearInterval(autoRegisterPollTimer);
  document.removeEventListener(
    "visibilitychange",
    handleChallengeVisibilityChange,
  );
  window.removeEventListener(
    "pending-money-top-ups-changed",
    refreshPendingRegistrationTopUps,
  );
});

// Water-related functions
const getUserWaterStatus = (tournamentId: string): boolean => {
  const attendance = attendanceMap.value.get(tournamentId);
  return attendance?.withWater || false;
};

// Bet-related functions
const getUserBetStatus = (tournamentId: string): boolean => {
  const attendance = attendanceMap.value.get(tournamentId);
  return attendance?.bet || false;
};

const getUserAttendanceStatus = (tournamentId: string): string => {
  const attendance = attendanceMap.value.get(tournamentId);
  if (!attendance || (attendance as any).status === "NO_PLAYER")
    return "NO_PLAYER";
  return attendance.status || "NULL";
};

const isCurrentUserPlayer = (playerId: string): boolean => {
  const currentPlayerId =
    authStore.currentUser?.player?.id || authStore.currentUser?.playerId;
  return Boolean(currentPlayerId && currentPlayerId === playerId);
};

const toggleWater = async (tournamentId: string): Promise<void> => {
  if (waterLoading.value.has(tournamentId)) return;

  const currentAttendance = attendanceMap.value.get(tournamentId);

  // Only allow water toggle if user is attending
  if (!currentAttendance || currentAttendance.status !== "ATTEND") {
    return;
  }

  try {
    waterLoading.value.add(tournamentId);

    const newWaterStatus = !currentAttendance.withWater;

    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${tournamentId}/attendance`,
      {
        status: currentAttendance.status,
        withWater: newWaterStatus,
      },
    );

    if (response.success && response.data) {
      attendanceMap.value.set(tournamentId, response.data);
      toast.success(newWaterStatus ? "Đã chọn nước!" : "Đã bỏ chọn nước!");
    }
  } catch (err: any) {
    console.error("Toggle water error:", err);
    toast.error(
      err.response?.data?.error || "Không thể cập nhật lựa chọn nước",
    );
  } finally {
    waterLoading.value.delete(tournamentId);
  }
};

const toggleBet = async (tournamentId: string): Promise<void> => {
  if (betLoading.value.has(tournamentId)) return;

  const currentAttendance = attendanceMap.value.get(tournamentId);

  // Only allow bet toggle if user is attending
  if (!currentAttendance || currentAttendance.status !== "ATTEND") {
    return;
  }

  try {
    betLoading.value.add(tournamentId);

    const newBetStatus = !currentAttendance.bet;

    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${tournamentId}/attendance`,
      { toggleBet: true },
    );

    if (response.success && response.data) {
      attendanceMap.value.set(tournamentId, response.data);

      // Refresh attendance details to update betting count
      await fetchAttendanceDetails(tournamentId);

      toast.success(
        newBetStatus
          ? "Đã chọn Ngôi sao hy vọng!"
          : "Đã bỏ chọn Ngôi sao hy vọng!",
      );
    }
  } catch (err: any) {
    console.error("Toggle bet error:", err);
    toast.error(
      err.response?.data?.error || "Không thể cập nhật Ngôi sao hy vọng",
    );
  } finally {
    betLoading.value.delete(tournamentId);
  }
};

const togglePlayerWater = async (
  attendance: TournamentAttendanceDetails,
): Promise<void> => {
  if (playerWaterLoading.value.has(attendance.player.id)) return;

  // Only allow water toggle for attending players
  if (attendance.status !== "ATTEND") {
    return;
  }

  try {
    playerWaterLoading.value.add(attendance.player.id);

    const newWaterStatus = !attendance.withWater;

    // Use admin endpoint to update any player's attendance
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${attendance.tournamentId}/attendance/${attendance.player.id}`,
      {
        status: attendance.status,
        withWater: newWaterStatus,
      },
    );

    if (response.success && response.data) {
      // Update the attendance in the modal data
      const index = attendanceModalData.value.findIndex(
        (a) => a.id === attendance.id,
      );
      if (index !== -1) {
        attendanceModalData.value[index] = {
          ...attendanceModalData.value[index],
          withWater: newWaterStatus,
        };
      }

      // Also update the main attendance map if it's the current user
      if (authStore.currentUser?.player?.id === attendance.player.id) {
        attendanceMap.value.set(attendance.tournamentId, response.data);
      }

      toast.success(
        `${attendance.player.name}: ${newWaterStatus ? "Đã chọn nước!" : "Đã bỏ chọn nước!"}`,
      );
    }
  } catch (err: any) {
    console.error("Toggle player water error:", err);
    toast.error(
      err.response?.data?.error || "Không thể cập nhật lựa chọn nước",
    );
  } finally {
    playerWaterLoading.value.delete(attendance.player.id);
  }
};

const canUserToggleBet = (tournament: Tournament): boolean => {
  return (
    ["UPCOMING", "ONGOING"].includes(tournament.status) &&
    new Date(tournament.startDate).getTime() > Date.now()
  );
};

const isPlayerBetting = (tournamentId: string, playerId: string): boolean => {
  if (!supportsWaterAndBet(getTournamentById(tournamentId))) return false;
  const details = attendanceDetailsMap.value.get(tournamentId);
  return (
    Array.isArray(details) &&
    details.some(
      (detail: any) => detail.playerId === playerId && detail.bet === true,
    )
  );
};

const isPlayerWithWater = (tournamentId: string, playerId: string): boolean => {
  const details = attendanceDetailsMap.value.get(tournamentId);
  return (
    Array.isArray(details) &&
    details.some(
      (detail: any) =>
        detail.playerId === playerId && detail.withWater === true,
    )
  );
};

const markPlayerAttending = async (
  attendance: TournamentAttendanceDetails,
): Promise<void> => {
  if (playerAttendanceLoading.value.has(attendance.player.id)) return;
  try {
    playerAttendanceLoading.value.add(attendance.player.id);
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${attendance.tournamentId}/attendance/${attendance.player.id}`,
      { status: "ATTEND" },
    );
    if (!response.success)
      throw new Error(response.error || "Không thể cập nhật điểm danh");
    const index = attendanceModalData.value.findIndex(
      (item) => item.id === attendance.id,
    );
    if (index !== -1)
      attendanceModalData.value[index] = {
        ...attendanceModalData.value[index],
        status: "ATTEND",
      };
    attendanceDetailsMap.value.set(
      attendance.tournamentId,
      attendanceModalData.value,
    );
    await fetchAttendanceStats(attendance.tournamentId);
    toast.success(`${attendance.player.name} đã tham gia`);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể cập nhật điểm danh",
    );
  } finally {
    playerAttendanceLoading.value.delete(attendance.player.id);
  }
};

const cancelPlayerAttendance = async (
  attendance: TournamentAttendanceDetails,
): Promise<void> => {
  if (playerAttendanceLoading.value.has(attendance.player.id)) return;
  try {
    const loadingIds = new Set(playerAttendanceLoading.value);
    loadingIds.add(attendance.player.id);
    playerAttendanceLoading.value = loadingIds;
    const field5 =
      attendanceFieldTab.value === "FIELD_5"
        ? false
        : attendance.field5 !== false;
    const field7 =
      attendanceFieldTab.value === "FIELD_7"
        ? false
        : attendance.field7 !== false;
    const remainsRegistered = field5 || field7;
    const payload: {
      status: "ATTEND" | "NULL";
      field5: boolean;
      field7: boolean;
      withWater?: boolean;
      bet?: boolean;
    } = {
      status: remainsRegistered ? "ATTEND" : "NULL",
      field5,
      field7,
    };
    if (!isSelfFundedTournament(attendance.tournamentId)) {
      payload.withWater = remainsRegistered ? attendance.withWater : false;
      payload.bet = remainsRegistered ? attendance.bet : false;
    }
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${attendance.tournamentId}/attendance/${attendance.player.id}`,
      payload,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể hủy tham gia");
    const index = attendanceModalData.value.findIndex(
      (item) => item.id === attendance.id,
    );
    if (index !== -1)
      attendanceModalData.value[index] = {
        ...attendanceModalData.value[index],
        status: remainsRegistered ? "ATTEND" : "NULL",
        field5,
        field7,
        withWater: remainsRegistered ? attendance.withWater : false,
        bet: remainsRegistered ? attendance.bet : false,
      };
    attendanceDetailsMap.value.set(
      attendance.tournamentId,
      attendanceModalData.value,
    );
    await fetchAttendanceStats(attendance.tournamentId);
    toast.success(
      `Đã hủy ${attendanceFieldTab.value === "FIELD_5" ? "Sân 5" : "Sân 7"} của ${attendance.player.name}`,
    );
  } catch (error: any) {
    toast.error(
      error.response?.data?.error || error.message || "Không thể hủy tham gia",
    );
  } finally {
    const loadingIds = new Set(playerAttendanceLoading.value);
    loadingIds.delete(attendance.player.id);
    playerAttendanceLoading.value = loadingIds;
  }
};

const cancelFriendAttendance = async (
  attendance: TournamentAttendanceDetails,
): Promise<void> => {
  if (playerAttendanceLoading.value.has(attendance.player.id)) return;
  try {
    playerAttendanceLoading.value = new Set(playerAttendanceLoading.value).add(
      attendance.player.id,
    );
    const response = await apiClient.cancelFriendTournamentAttendance(
      attendance.tournamentId,
      attendance.player.id,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể hủy tham gia cho bạn");
    await Promise.all([
      fetchAttendanceStats(attendance.tournamentId),
      fetchAttendanceDetails(attendance.tournamentId),
    ]);
    toast.success(`Đã hủy tham gia cho ${attendance.player.name}`);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể hủy tham gia cho bạn",
    );
  } finally {
    const loadingIds = new Set(playerAttendanceLoading.value);
    loadingIds.delete(attendance.player.id);
    playerAttendanceLoading.value = loadingIds;
  }
};

const cancelFriendAttendanceByPlayer = async (
  tournamentId: string,
  player: any,
): Promise<void> => {
  try {
    const response = await apiClient.cancelFriendTournamentAttendance(
      tournamentId,
      player.id,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể hủy tham gia cho bạn");
    await Promise.all([
      fetchAttendanceStats(tournamentId),
      fetchAttendanceDetails(tournamentId),
    ]);
    toast.success(`Đã hủy tham gia cho ${player.name}`);
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể hủy tham gia cho bạn",
    );
  }
};

const togglePlayerNotOnField = async (
  attendance: TournamentAttendanceDetails,
): Promise<void> => {
  if (playerAttendanceLoading.value.has(attendance.player.id)) return;
  try {
    playerAttendanceLoading.value = new Set(playerAttendanceLoading.value).add(
      attendance.player.id,
    );
    const response = await apiClient.put<TournamentPlayerAttendance>(
      `/tournaments/${attendance.tournamentId}/attendance/${attendance.player.id}`,
      { status: "ATTEND", notOnField: !attendance.notOnField },
    );
    if (!response.success)
      throw new Error(response.error || "Không thể cập nhật điểm danh");
    const index = attendanceModalData.value.findIndex(
      (item) => item.id === attendance.id,
    );
    if (index !== -1)
      attendanceModalData.value[index] = {
        ...attendanceModalData.value[index],
        notOnField: !attendance.notOnField,
        withWater: attendance.withWater,
        bet: attendance.bet,
      };
    attendanceDetailsMap.value.set(
      attendance.tournamentId,
      attendanceModalData.value,
    );
    await fetchAttendanceStats(attendance.tournamentId);
    toast.success(
      attendance.notOnField
        ? `${attendance.player.name} đã được xác nhận lên sân`
        : `${attendance.player.name} đã được đánh dấu không lên sân`,
    );
  } catch (error: any) {
    toast.error(
      error.response?.data?.error ||
        error.message ||
        "Không thể cập nhật điểm danh",
    );
  } finally {
    const loadingIds = new Set(playerAttendanceLoading.value);
    loadingIds.delete(attendance.player.id);
    playerAttendanceLoading.value = loadingIds;
  }
};

const isGkTournamentDiscountCancelled = (playerId: string): boolean =>
  cancelledGkDiscountPlayerIds.value.has(playerId);

const toggleGkTournamentDiscount = (playerId: string): void => {
  const updatedCancelledIds = new Set(cancelledGkDiscountPlayerIds.value);
  if (updatedCancelledIds.has(playerId)) updatedCancelledIds.delete(playerId);
  else updatedCancelledIds.add(playerId);
  cancelledGkDiscountPlayerIds.value = updatedCancelledIds;
};

const openTournamentMoneyHistory = async (
  tournament: Tournament,
  player?: { id: string; name: string },
): Promise<void> => {
  selectedMoneyHistoryTournament.value = tournament;
  selectedMoneyHistoryPlayer.value = player || null;
  tournamentMoneyHistory.value = [];
  showTournamentMoneyHistoryModal.value = true;
  tournamentMoneyHistoryLoading.value = true;
  try {
    const response = await apiClient.getTournamentMoneyHistory(tournament.id);
    if (!response.success)
      throw new Error(response.error || "Không thể tải biến động tiền");
    const history = (response.data || []) as TournamentMoneyHistoryItem[];
    const currentPlayerId =
      authStore.currentUser?.player?.id || authStore.currentUser?.playerId;
    const sortedHistory = currentPlayerId
      ? [...history].sort(
          (first, second) =>
            Number(second.player.id === currentPlayerId) -
            Number(first.player.id === currentPlayerId),
        )
      : history;
    tournamentMoneyHistory.value = player
      ? sortedHistory.filter((item) => item.player.id === player.id)
      : sortedHistory;
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Không thể tải biến động tiền",
    );
  } finally {
    tournamentMoneyHistoryLoading.value = false;
  }
};

const openTournamentPlayerMoneyHistory = (
  tournament: Tournament,
  player: { id: string; name: string },
): Promise<void> => openTournamentMoneyHistory(tournament, player);

const openTournamentDebtTopUp = async (
  item: TournamentMoneyHistoryItem,
): Promise<void> => {
  let currentBalance = item.balanceAfter;
  try {
    const response = await apiClient.getPlayer(item.player.id);
    if (response.success && response.data)
      currentBalance = Number((response.data as any).money);
  } catch (error) {
    console.warn("Unable to refresh player balance before top-up:", error);
  }

  if (currentBalance >= 0) {
    toast.info("Số dư hiện tại không còn âm");
    return;
  }

  tournamentDebtAmount.value = Math.abs(currentBalance);
  selectedTournamentDebtTopUpAmount.value = tournamentDebtAmount.value;
  showTournamentDebtTopUpModal.value = true;
};

const openCurrentUserDebtTopUp = async (): Promise<void> => {
  const player = authStore.currentUser?.player;
  if (!player) return;

  let currentBalance = Number(player.money);
  try {
    const response = await apiClient.getPlayer(player.id);
    if (response.success && response.data)
      currentBalance = Number((response.data as any).money);
  } catch (error) {
    console.warn("Unable to refresh player balance before top-up:", error);
  }

  if (currentBalance >= 0) {
    toast.info("Số dư hiện tại không còn âm");
    return;
  }

  tournamentDebtAmount.value = Math.abs(currentBalance);
  selectedTournamentDebtTopUpAmount.value = tournamentDebtAmount.value;
  showTournamentDebtTopUpModal.value = true;
};

const submitTournamentDebtTopUp = async (): Promise<void> => {
  if (tournamentDebtTopUpSubmitting.value) return;
  if (
    !Number.isInteger(selectedTournamentDebtTopUpAmount.value) ||
    selectedTournamentDebtTopUpAmount.value <= 0
  ) {
    toast.error("Vui lòng nhập số tiền nạp hợp lệ");
    return;
  }
  tournamentDebtTopUpSubmitting.value = true;
  try {
    const response = await apiClient.createMoneyTopUp(
      selectedTournamentDebtTopUpAmount.value,
    );
    if (!response.success)
      throw new Error(response.error || "Không thể gửi yêu cầu nạp tiền");
    showTournamentDebtTopUpModal.value = false;
    await loadPendingRegistrationTopUps();
    window.dispatchEvent(new Event("pending-money-top-ups-changed"));
    toast.success("Yêu cầu nạp tiền đã được gửi và đang chờ duyệt");
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Không thể gửi yêu cầu nạp tiền",
    );
  } finally {
    tournamentDebtTopUpSubmitting.value = false;
  }
};

const getTournamentCostForPlayer = (
  tournamentId: string,
  player: any,
): number => {
  const baseCost = calculateCostPerPlayer(tournamentId);
  return isGoalkeeper(player.position) &&
    !isGkTournamentDiscountCancelled(player.id)
    ? Math.round(baseCost / 2)
    : baseCost;
};

// Helper function to get detailed money change breakdown for a player
const getDetailedMoneyChange = (
  tournamentId: string,
  team: any,
  player: any,
): {
  changes: Array<{ type: string; amount: number; description: string }>;
  total: number;
} => {
  if (!systemStore.currentSettings) return { changes: [], total: 0 };

  const tournament = weeklyTournaments.value.find((t) => t.id === tournamentId);
  if (!tournament) return { changes: [], total: 0 };
  if (tournament.selfFunded) return { changes: [], total: 0 };

  const changes: Array<{ type: string; amount: number; description: string }> =
    [];

  // Base tournament cost per player
  const costPerPlayer = getTournamentCostForPlayer(tournamentId, player);
  changes.push({
    type: "cost",
    amount: -costPerPlayer,
    description:
      isGoalkeeper(player.position) &&
      !isGkTournamentDiscountCancelled(player.id)
        ? "Chi phí giải đấu mỗi cầu thủ (GK giảm 50%)"
        : "Chi phí giải đấu mỗi cầu thủ",
  });

  // Check if player is betting
  const details = attendanceDetailsMap.value.get(tournamentId);
  const playerAttendance = Array.isArray(details)
    ? details.find((d: any) => d.playerId === player.id)
    : null;
  const isBetting = playerAttendance?.bet === true;
  const hasWater = playerAttendance?.withWater === true;

  if (
    playerAttendance?.notOnField &&
    (systemStore.currentSettings?.noShowPenalty ?? 0) > 0
  ) {
    changes.push({
      type: "no_show",
      amount: -(systemStore.currentSettings?.noShowPenalty ?? 0),
      description: "Phạt không lên sân",
    });
  }

  // Team result calculations
  const isWinnerTeam = selectedWinningTeam.value?.id === team.id;
  const isLoserTeam = selectedLosingTeam.value?.id === team.id;

  // Betting calculations
  if (isBetting) {
    if (isWinnerTeam) {
      // Betting winner
      const winAmount = getBettingWinAmount();
      changes.push({
        type: "betting_win",
        amount: winAmount,
        description: "Ngôi sao hy vọng thắng",
      });
    } else {
      // Betting loser
      changes.push({
        type: "betting_loss",
        amount: -getBettingLossAmount(),
        description: "Ngôi sao hy vọng thua",
      });
    }
  }

  if (isLoserTeam) {
    // Loser team penalty
    changes.push({
      type: "team_loss",
      amount: -10000,
      description: "Cầu thủ đội thua",
    });
  }

  // Battle (thách đấu) is settled from the two players' actual team scores.
  // Attendance details include the accepted challenge and its opponent ID.
  const acceptedBattle =
    playerAttendance?.challenge?.status === "ACCEPTED"
      ? playerAttendance.challenge
      : null;
  if (acceptedBattle?.opponentPlayerId) {
    const opponentTeam = getTournamentTeams(tournament).find((candidate: any) =>
      candidate.players?.some(
        (candidatePlayer: any) =>
          candidatePlayer.id === acceptedBattle.opponentPlayerId,
      ),
    );
    if (
      opponentTeam &&
      Number(team.score || 0) !== Number(opponentTeam.score || 0)
    ) {
      const wonBattle =
        Number(team.score || 0) > Number(opponentTeam.score || 0);
      changes.push({
        type: "battle",
        amount: wonBattle ? 10000 : -10000,
        description: wonBattle ? "Battle thắng" : "Battle thua",
      });
    }
  }

  // Water cost calculations
  if (hasWater && !isWinnerTeam) {
    // Winner team gets free water, others pay if they selected water
    const waterCost = 10000;
    changes.push({
      type: "water",
      amount: -waterCost,
      description: "Chi phí nước",
    });
  } else if (hasWater && isWinnerTeam) {
    changes.push({
      type: "water_free",
      amount: 0,
      description: "Miễn phí nước (đội thắng)",
    });
  }

  const total = changes.reduce((sum, change) => sum + change.amount, 0);

  return { changes, total };
};
</script>

<style scoped>
.live-team-chip-enter-active,
.live-team-chip-leave-active {
  transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.live-team-chip-enter-from {
  opacity: 0;
  transform: translateY(-18px) scale(0.78);
}
.live-team-chip-leave-to {
  opacity: 0;
  transform: translateY(18px) scale(0.78);
}
.live-split-chip-enter-active,
.live-split-chip-leave-active {
  transition: all 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.live-split-chip-leave-to {
  opacity: 0;
  transform: scale(0.65);
}
.live-ai-word-reveal {
  display: inline-block;
  margin-right: 0.25rem;
  animation: live-ai-word-reveal 0.22s ease-out both;
}
@keyframes live-ai-word-reveal {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
/* Reserve the battle-icon slot so every external attendance row aligns. */
@media (min-width: 1024px) {
  .bg-gray-50.p-2.text-sm:not(.old-tournament-player-row)
    > .flex.min-w-0.items-center {
    position: relative;
  }
  .bg-gray-50.p-2.text-sm:not(.old-tournament-player-row)
    > .flex.min-w-0.items-center::before {
    content: "";
    display: inline-block;
    width: 1.75rem;
    flex: 0 0 1.75rem;
  }
  .bg-gray-50.p-2.text-sm:not(.old-tournament-player-row)
    > .flex.min-w-0.items-center
    > button:first-child {
    position: absolute;
    left: 0;
  }
}
@media (max-width: 1023px) {
  .mobile-team-preview-player-content:not(:has(> button))
    .mobile-team-preview-avatar {
    margin-left: 1.75rem;
  }
}
@media (max-width: 767px) {
  /* Keep the two League match team cards side-by-side on mobile. */
  .league-match-team-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: calc(100% + 1rem);
    margin-left: -0.5rem;
  }
}
</style>





