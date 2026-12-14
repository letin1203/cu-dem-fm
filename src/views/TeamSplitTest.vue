<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <h1 class="text-2xl font-bold text-gray-900">Test chia team</h1>
    <p class="mt-1 text-sm text-gray-500">
      Mọi thao tác chỉ chạy trên trình duyệt, không lưu vào hệ thống.
    </p>
    <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section class="rounded-xl border bg-white p-4 shadow-sm">
        <div class="flex flex-wrap gap-2">
          <input
            v-model="query"
            class="form-input min-w-44 flex-1"
            placeholder="Tìm tên cầu thủ"
          /><button class="btn-secondary" @click="selectAllAvailable">
            Chọn hết
          </button><button class="btn-secondary" @click="showRandomModal = true">
            Chọn random
          </button><button class="btn-secondary" @click="openOldWeekPicker">
            Chọn tuần cũ
          </button>
        </div>
        <div v-if="loading" class="py-12 text-center text-gray-500">
          Đang tải cầu thủ...
        </div>
        <div v-else class="mt-5 space-y-5">
          <div v-for="group in groups" :key="group.label">
            <h2 class="mb-2 font-semibold text-gray-800">{{ group.label }}</h2>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="player in availablePlayers.filter(group.filter)"
                :key="player.id"
                class="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-2 py-1 text-sm transition-all duration-500 hover:border-primary-400 hover:bg-primary-50"
                @click="togglePlayer(player)"
              >
                <img
                  v-if="player.avatar"
                  :src="player.avatar"
                  class="h-6 w-6 rounded-full object-cover"
                /><span
                  v-else
                  class="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-xs"
                  >{{ player.name[0] }}</span
                >{{ player.name }}</button
              ><span
                v-if="!availablePlayers.filter(group.filter).length"
                class="text-sm text-gray-400"
                >Không có cầu thủ</span
              >
            </div>
          </div>
        </div>
      </section>
      <section class="rounded-xl border bg-white p-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-semibold text-gray-900">
              Cầu thủ đã chọn ({{ selectedPlayers.length }})
            </h2>
            <p class="text-xs text-gray-500">Sắp xếp Tier thấp đến cao</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="flex rounded-lg bg-gray-100 p-1">
              <button
                v-for="count in [2, 3, 4]"
                :key="count"
                class="rounded-md px-2 py-1 text-xs font-semibold"
                :class="
                  teamCount === count
                    ? 'bg-white text-primary-700 shadow'
                    : 'text-gray-600'
                "
                @click="teamCount = count"
              >
                {{ count }} Đội
              </button>
            </div>
            <button
              class="btn-primary order-2 w-full basis-full sm:order-none sm:w-auto sm:basis-auto"
              :disabled="selectedPlayers.length < 10"
              @click="splitTeams"
            >
              Chia team ngẫu nhiên</button
            ><button
              class="order-2 hidden w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-500/25 transition hover:from-fuchsia-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50 sm:order-none sm:w-auto lg:inline-flex"
              :disabled="selectedPlayers.length < 10"
              @click="openAiSplitModal"
            >
              🕷 AI chia team
            </button><button
              type="button"
              class="order-1 flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-lg text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 sm:order-none"
              :disabled="selectedPlayers.length < 2"
              title="Random các cặp Battle"
              @click="randomizeBattles"
            >
              ⚔️</button
            ><button
              type="button"
              class="order-1 flex h-9 w-9 items-center justify-center rounded-lg border border-yellow-300 bg-yellow-50 text-lg text-yellow-600 transition hover:bg-yellow-100 disabled:cursor-not-allowed disabled:opacity-50 sm:order-none"
              :disabled="!selectedPlayers.length"
              title="Random Ngôi sao hy vọng"
              @click="randomizeHopeStars"
            >
              ⭐</button
            ><button
              class="btn-secondary order-1 text-red-600 sm:order-none"
              :disabled="!selectedPlayers.length"
              @click="clearAll"
            >
              Xóa hết
            </button>
          </div>
        </div>
        <div class="relative mt-5 min-h-48 rounded-lg bg-gray-50 p-3">
          <div
            v-if="randomizing"
            class="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-primary-50/90 text-lg font-semibold text-primary-700 animate-pulse"
          >
            Đang chọn ngẫu nhiên...
          </div>
          <div
            v-if="!selectedPlayers.length"
            class="py-12 text-center text-gray-400"
          >
            Chưa chọn cầu thủ nào
          </div>
          <TransitionGroup
            v-else
            name="selected"
            tag="div"
            class="grid gap-2 sm:grid-cols-2"
            ><button
              v-for="(player, index) in selectedPlayers"
              :key="player.id"
              class="flex items-center gap-2 rounded-lg bg-white p-2 text-left shadow-sm transition-all duration-500 hover:bg-red-50"
              :style="{ transitionDelay: `${index * 500}ms` }"
              @click="togglePlayer(player)"
            >
              <img
                v-if="player.avatar"
                :src="player.avatar"
                class="h-8 w-8 rounded-full object-cover"
              /><span
                v-else
                class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200"
                >{{ player.name[0] }}</span
              ><span class="min-w-0 flex-1 truncate font-normal">{{
                player.name
              }}</span
              ><button
                v-if="battlePartnerById[player.id]"
                type="button"
                class="animate-pulse text-sm"
                :title="`Battle với ${battlePartnerById[player.id].name}`"
                @click.stop="showBattlePairsModal = true"
              >
                ⚔️</button
              ><span
                v-if="hopeStarPlayerIds.has(player.id)"
                class="text-sm"
                title="Ngôi sao hy vọng"
                >⭐</span
              ><span
                class="text-xs text-gray-500"
                :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''"
                >T{{ player.tier }}</span
              >
            </button></TransitionGroup
          >
        </div>
      </section>
    </div>
    <TeamSplitProgressModal ref="teamSplitProgressModalRef" v-if="showTeamSplitProgressModal" :model-value="true" :team-count="teamCount" :stage="teamSplitStep + 1" :title="teamSplitSteps[teamSplitStep]?.title || ''" :description="teamSplitSteps[teamSplitStep]?.description || ''" :is-assigning-goalkeeper="isAssigningGoalkeeper" :desktop-ai-words="desktopAiThoughtWords" :mobile-ai-words="mobileAiThoughtWords" :ai-sequence="aiThoughtSequence" max-width-class="max-w-6xl" :modal-style="teamSplitModalStyle">
          <template #groups>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
              <div
                v-for="group in splitProgressGroups"
                :key="group.label"
                :ref="(element) => setSplitTierGroupRef(group.label, element as HTMLElement | null)"
                class="rounded-lg border p-3"
                :class="[
                  teamSplitStep >= group.step
                    ? 'border-primary-300 bg-primary-50'
                    : 'border-gray-200 bg-gray-50 opacity-60',
                  group.span === 2 ? 'sm:col-span-2' : '',
                ]"
              >
                <p class="mb-3 text-center text-sm font-semibold text-gray-800">
                  {{ group.label }}
                </p>
                <TransitionGroup
                  name="split-chip"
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
                      >{{ player.name[0] }}</span
                    ><span
                      class="mt-1 block truncate text-[10px] font-medium"
                      >{{ player.name }}</span
                    >
                  </div></TransitionGroup
                >
              </div>
            </div>
          </template>
          <template #teams>
              <div
                class="grid gap-3"
                :class="
                  teamCount === 2
                    ? 'sm:grid-cols-2'
                    : teamCount === 3
                      ? 'sm:grid-cols-3'
                      : 'sm:grid-cols-4'
                "
              >
                <div
                  v-for="(team, index) in processingTeams"
                  :key="index"
                  :ref="(element) => setSplitTeamRef(index, element as HTMLElement | null)"
                  class="flex min-h-32 flex-col rounded-lg border bg-white p-3"
                  :class="teamClass(index)"
                >
                  <div class="mb-3 flex items-center gap-2"><span class="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white" :class="teamNumberClass(index)">{{ index + 1 }}</span><div><p class="text-sm font-semibold">Team {{ index + 1 }} <span class="font-medium" :class="teamTextClass(index)">- {{ teamShirt(index) }}</span></p><p class="text-xs text-gray-500">{{ team.length }} cầu thủ</p></div></div>
                  <TransitionGroup
                    name="team-chip"
                    tag="div"
                    class="space-y-1"
                    ><div
                      v-for="player in visibleProcessingTeamPlayers(team)"
                      :key="player.id"
                      class="flex items-center justify-between rounded p-1.5 text-xs"
                      :class="isGoalkeeper(player) ? 'border border-green-300 bg-green-100' : 'bg-gray-50'"
                    >
                      <div class="flex min-w-0 items-center"><img
                        v-if="player.avatar"
                        :src="player.avatar"
                        class="mr-1.5 h-6 w-6 rounded-full object-cover"
                      /><span
                        v-else
                        class="mr-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-xs"
                        >{{ player.name[0] }}</span
                      ><span class="truncate">{{ player.name }}</span><span v-if="battlePairNumberByPlayerId[player.id]" class="ml-1 shrink-0 text-xs text-red-600" :title="`Cặp Battle #${battlePairNumberByPlayerId[player.id]}`">⚔️ {{ battlePairNumberByPlayerId[player.id] }}</span><span v-if="hopeStarPlayerIds.has(player.id)" class="ml-1 shrink-0 text-sm" title="Ngôi sao hy vọng">⭐</span></div><span class="text-gray-600">{{ player.position }} · <span :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''">T{{ player.tier }}</span></span>
                    </div></TransitionGroup
                  >
                  <p
                    v-if="!team.length"
                    class="py-7 text-center text-xs text-gray-400"
                  >
                    Đang chờ
                  </p>
                  <div v-if="team.length" class="mt-auto flex justify-between border-t pt-2 text-[10px] text-gray-600"><span class="rounded border border-primary-300 bg-primary-50 px-1.5 py-0.5 font-bold text-primary-700">Tổng tier: {{ team.reduce((sum, player) => sum + player.tier, 0) }}</span><span class="rounded border border-red-300 bg-red-50 px-1.5 py-0.5 font-bold text-red-700">TB: {{ (team.reduce((sum, player) => sum + player.tier, 0) / team.length).toFixed(2) }}</span></div>
                </div>
              </div>
          </template>
          <template v-if="teamSplitComplete" #footer><div class="flex justify-end gap-3"><button type="button" class="btn-secondary" :disabled="teamSplitRunning" @click="splitTeams">Chia team lại</button><button type="button" class="btn-primary" @click="openTeamResultFromProgress">Kết quả chia team</button></div></template>
    </TeamSplitProgressModal>
    <Teleport to="body"
      ><div
        v-if="showRandomModal"
        class="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
      >
        <div class="w-full max-w-md rounded-xl bg-white shadow-xl">
          <div class="border-b p-5">
            <h2 class="text-lg font-semibold">Chọn option</h2>
            <p class="mt-1 text-sm text-gray-500">Số lượng cầu thủ</p>
          </div>
          <div class="grid grid-cols-4 gap-3 p-5">
            <button
              v-for="amount in randomOptions"
              :key="amount"
              class="rounded-lg border py-3 font-semibold"
              :class="
                randomCount === amount
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-gray-200'
              "
              @click="randomCount = amount"
            >
              {{ amount }}
            </button>
          </div>
          <div class="flex justify-end gap-3 border-t p-4">
            <button class="btn-secondary" @click="showRandomModal = false">
              Hủy</button
            ><button
              class="btn-primary"
              :disabled="!randomCount"
              @click="selectRandom"
            >
              Xác nhận
            </button>
          </div>
        </div>
      </div></Teleport
    >
    <!--
      Chọn cầu thủ từ một giải đấu cũ.
      Lịch inline đánh dấu những ngày đã có giải hoàn thành; chọn một ngày sẽ
      chọn toàn bộ cầu thủ đã điểm danh giải đó.
    -->
    <Teleport to="body">
      <div
        v-if="showOldWeekModal"
        class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
      >
        <div class="w-full max-w-md rounded-xl bg-white shadow-xl">
          <div class="border-b p-5">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 class="text-lg font-semibold">Chọn cầu thủ giải đấu cũ</h2>
                <p class="mt-1 text-sm text-gray-500">
                  Chọn ngày có giải đấu để chọn tất cả cầu thủ của giải đó.
                </p>
              </div>
              <button
                type="button"
                class="text-2xl leading-none text-gray-400 hover:text-gray-700"
                aria-label="Đóng"
                @click="closeOldWeekPicker"
              >
                ×
              </button>
            </div>
          </div>

          <div class="p-5">
            <div class="mb-3 flex items-center justify-between">
              <button
                type="button"
                class="rounded p-2 text-lg hover:bg-gray-100"
                aria-label="Tháng trước"
                :disabled="oldWeekCalendar.loading.value"
                @click="oldWeekCalendar.changeMonth(-1)"
              >
                ‹
              </button>
              <p class="text-center font-semibold capitalize text-gray-900">
                {{ oldWeekCalendar.label.value }}
              </p>
              <button
                type="button"
                class="rounded p-2 text-lg hover:bg-gray-100"
                aria-label="Tháng sau"
                :disabled="oldWeekCalendar.loading.value"
                @click="oldWeekCalendar.changeMonth(1)"
              >
                ›
              </button>
            </div>

            <div
              class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500"
            >
              <span v-for="weekday in oldWeekCalendar.weekdays" :key="weekday" class="py-1">
                {{ weekday }}
              </span>
            </div>

            <div class="mt-1 grid grid-cols-7 gap-1">
              <div
                v-for="(day, index) in oldWeekCalendar.days.value"
                :key="day ? toLocalDateKey(day) : `empty-${index}`"
                class="aspect-square"
              >
                <button
                  v-if="day"
                  type="button"
                  class="h-full w-full rounded-md text-sm transition-colors"
                  :class="
                    oldWeekCalendar.completedDates.value.has(toLocalDateKey(day))
                      ? 'font-bold text-primary-700 hover:bg-primary-600 hover:text-white'
                      : 'cursor-default text-gray-300'
                  "
                  :disabled="!oldWeekCalendar.completedDates.value.has(toLocalDateKey(day))"
                  :title="
                    oldWeekCalendar.completedDates.value.has(toLocalDateKey(day))
                      ? 'Chọn cầu thủ của giải này'
                      : undefined
                  "
                  @click="selectOldWeek(toLocalDateKey(day))"
                >
                  {{ day.getDate() }}
                </button>
              </div>
            </div>

            <p v-if="oldWeekCalendar.loading.value" class="mt-3 text-xs text-gray-500">
              Đang tải lịch…
            </p>
            <p v-else class="mt-3 text-xs text-gray-500">
              <strong class="text-primary-700">Ngày in đậm</strong> có giải đấu cũ.
            </p>
            <p v-if="oldWeekError" class="mt-2 text-xs text-red-600">{{ oldWeekError }}</p>
          </div>
        </div>
      </div>
    </Teleport>
    <Teleport to="body"
      ><div
        v-if="showTeamResultModal"
        class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      >
        <div
          class="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
        >
          <div class="flex items-center justify-between border-b p-5">
            <div>
              <h2 class="text-lg font-semibold">Kết quả chia team</h2>
              <p class="text-sm text-gray-500">
                {{ selectedPlayers.length }} cầu thủ · {{ teamCount }} đội
              </p>
            </div>
            <button
              class="text-2xl text-gray-400"
              @click="showTeamResultModal = false"
            >
              ×
            </button>
          </div>
          <div class="min-h-0 overflow-y-auto p-5">
            <div
              class="grid gap-4"
              :class="
                teamCount === 2
                  ? 'md:grid-cols-2'
                  : teamCount === 3
                    ? 'md:grid-cols-3'
                    : 'md:grid-cols-4'
              "
            >
              <div
                v-for="(team, index) in teams"
                :key="index"
                class="flex flex-col rounded-lg border bg-white/80 p-4"
                :class="teamClass(index)"
              >
                <div class="mb-3 flex items-center gap-3">
                  <span
                    class="flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold text-white"
                    :class="teamNumberClass(index)"
                    >{{ index + 1 }}</span
                  >
                  <div>
                    <h3 class="font-semibold">
                      Team {{ index + 1 }}
                      <span
                        class="text-sm font-medium"
                        :class="teamTextClass(index)"
                        >- {{ teamShirt(index) }}</span
                      >
                    </h3>
                    <p class="text-sm text-gray-500">
                      {{ team.length }} cầu thủ
                    </p>
                  </div>
                </div>
                <div class="space-y-2">
                  <div
                    v-for="player in team"
                    :key="player.id"
                    class="flex items-center justify-between rounded p-2 text-sm"
                    :class="[
                      player.position === 'GK' ||
                      player.position === 'Goalkeeper'
                        ? 'bg-green-100 ring-1 ring-green-300'
                        : 'bg-gray-50',
                    ]"
                  >
                    <div class="flex min-w-0 items-center">
                      <img
                        v-if="player.avatar"
                        :src="player.avatar"
                        class="mr-2 h-6 w-6 rounded-full object-cover"
                      /><span
                        v-else
                        class="mr-2 flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-xs"
                        >{{ player.name[0] }}</span
                      ><span class="truncate font-normal">{{
                        player.name
                      }}</span
                      ><span
                        v-if="battlePairNumberByPlayerId[player.id]"
                        class="ml-1 shrink-0 text-xs text-red-600"
                        :title="`Cặp Battle #${battlePairNumberByPlayerId[player.id]}`"
                        >⚔️ {{ battlePairNumberByPlayerId[player.id] }}</span
                      >
                      <span
                        v-if="hopeStarPlayerIds.has(player.id)"
                        class="ml-1 shrink-0 text-sm"
                        title="Ngôi sao hy vọng"
                        >⭐</span
                      >
                    </div>
                    <span
                      class="text-xs text-gray-600"
                      >{{ player.position }} ·
                      <span
                        :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''"
                        >T{{ player.tier }}</span
                      ></span
                    >
                  </div>
                </div>
                <div class="mt-auto pt-3 text-xs text-gray-600">
                  <div class="flex justify-between border-t pt-3">
                    <span
                      class="rounded-md border-2 border-primary-400 bg-primary-50 px-2 py-1 font-bold text-primary-700"
                      >Tổng tier:
                      {{ team.reduce((sum, p) => sum + p.tier, 0) }}</span
                    ><span
                      class="rounded-md border-2 border-red-400 bg-red-50 px-2 py-1 font-bold text-red-700"
                      >Trung bình:
                      {{
                        (
                          team.reduce((sum, p) => sum + p.tier, 0) / team.length
                        ).toFixed(2)
                      }}</span
                    >
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="flex justify-end gap-3 border-t p-4">
            <button class="btn-secondary" @click="openTestMoneyModal">
              Thử tính tiền
            </button>
            <button class="btn-primary" @click="showTeamResultModal = false">
              Đóng
            </button>
          </div>
        </div>
      </div></Teleport
    >
    <Teleport to="body">
      <div
        v-if="showBattlePairsModal"
        class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      >
        <div class="w-full max-w-lg rounded-xl bg-white shadow-xl">
          <div class="flex items-center justify-between border-b p-5">
            <div>
              <h2 class="text-lg font-semibold text-red-700">
                ⚔️ Các cặp Battle
              </h2>
              <p class="mt-1 text-sm text-gray-500">
                Các cầu thủ được ghép ngẫu nhiên để thách đấu.
              </p>
            </div>
            <button
              type="button"
              class="text-2xl text-gray-400 hover:text-gray-700"
              @click="showBattlePairsModal = false"
            >
              ×
            </button>
          </div>
          <div class="space-y-3 p-5">
            <div
              v-if="!battlePairs.length"
              class="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500"
            >
              Chưa có cặp Battle nào.
            </div>
            <div
              v-for="pair in battlePairs"
              :key="`${pair.firstId}-${pair.secondId}`"
              class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center rounded-lg border border-red-100 bg-red-50/50 p-3"
            >
              <span class="truncate text-left font-semibold text-gray-800"
                >{{
                  selected.find((player) => player.id === pair.firstId)?.name
                }}
                <span class="text-sm text-gray-500"
                  >T{{
                    selected.find((player) => player.id === pair.firstId)?.tier
                  }}</span
                ></span
              ><span class="justify-self-center px-4 text-lg">⚔️</span
              ><span class="truncate text-right font-semibold text-gray-800"
                ><span class="text-sm text-gray-500"
                  >T{{
                    selected.find((player) => player.id === pair.secondId)?.tier
                  }}</span
                >
                {{
                  selected.find((player) => player.id === pair.secondId)?.name
                }}</span
              >
            </div>
          </div>
          <div class="flex justify-end border-t p-4">
            <button
              type="button"
              class="btn-primary"
              @click="showBattlePairsModal = false"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </Teleport>
    <Teleport to="body">
      <div
        v-if="showTestMoneyModal"
        class="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      >
        <div
          class="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
        >
          <div class="flex items-center justify-between border-b p-5">
            <div>
              <h2 class="text-lg font-semibold text-gray-900">
                Chi tiết biến động tiền
              </h2>
              <p class="mt-1 text-sm text-gray-500">
                Mô phỏng trên trình duyệt, không lưu vào hệ thống.
              </p>
            </div>
            <button
              type="button"
              class="text-2xl text-gray-400 hover:text-gray-700"
              @click="showTestMoneyModal = false"
            >
              ×
            </button>
          </div>
          <div class="min-h-0 space-y-5 overflow-y-auto p-5">
            <div class="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <div
                v-for="(team, index) in teams"
                :key="index"
                class="rounded-lg border p-3"
                :class="
                  index === simulatedWinnerIndex
                    ? 'border-green-300 bg-green-50'
                    : index === simulatedLoserIndex
                      ? 'border-red-300 bg-red-50'
                      : 'border-gray-200'
                "
              >
                <div class="flex items-center justify-between font-semibold">
                  <span>Team {{ index + 1 }}</span
                  ><span>⚽ {{ simulatedScores[index] }}</span>
                </div>
                <p
                  class="mt-1 text-xs"
                  :class="
                    index === simulatedWinnerIndex
                      ? 'text-green-700'
                      : index === simulatedLoserIndex
                        ? 'text-red-700'
                        : 'text-gray-500'
                  "
                >
                  {{
                    index === simulatedWinnerIndex
                      ? "🏆 Đội thắng"
                      : index === simulatedLoserIndex
                        ? "😔 Đội thua"
                        : "Hòa thứ hạng giữa"
                  }}
                </p>
              </div>
            </div>
            <div
              class="rounded-lg border border-primary-200 bg-primary-50 p-4 text-xs text-primary-800"
            >
              <p class="mb-1 font-semibold">💰 Cách tính tiền mô phỏng</p>
              <ul class="list-disc space-y-1 pl-4">
                <li>Chi phí giải: -50.000 ₫ mỗi cầu thủ; GK giảm 50%.</li>
                <li>
                  Đội thua: -10.000 ₫; Ngôi sao hy vọng thắng +10.000 ₫, thua
                  -10.000 ₫.
                </li>
                <li>
                  Battle: cầu thủ thuộc đội có điểm cao hơn +10.000 ₫, điểm thấp
                  hơn -10.000 ₫.
                </li>
              </ul>
            </div>
            <div v-for="(team, teamIndex) in teams" :key="`money-${teamIndex}`">
              <h3 class="mb-2 font-semibold" :class="teamTextClass(teamIndex)">
                Team {{ teamIndex + 1 }}
              </h3>
              <div
                v-for="player in team"
                :key="player.id"
                class="mb-2 rounded-lg border border-gray-100 bg-gray-50 p-3"
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="flex min-w-0 items-center">
                    <img
                      v-if="player.avatar"
                      :src="player.avatar"
                      class="mr-2 h-7 w-7 rounded-full object-cover"
                    /><span
                      v-else
                      class="mr-2 flex h-7 w-7 items-center justify-center rounded-full bg-gray-200 text-xs"
                      >{{ player.name[0] }}</span
                    ><span class="truncate font-normal">{{ player.name }}</span>
                  </div>
                  <span class="text-xs text-gray-500"
                    >{{ player.position }} ·
                    <span
                      :class="isLowTier(player.tier) ? 'font-bold text-gray-900' : ''"
                      >T{{ player.tier }}</span
                    ></span
                  >
                </div>
                <div class="mt-2 space-y-1 border-t pt-2 text-xs">
                  <div
                    v-for="change in getTestMoneyChanges(player, teamIndex)
                      .changes"
                    :key="change.description"
                    class="flex justify-between gap-3"
                  >
                    <span class="text-gray-600">{{ change.description }}</span
                    ><span
                      :class="
                        change.amount >= 0 ? 'text-green-600' : 'text-red-600'
                      "
                      >{{ change.amount >= 0 ? "+" : ""
                      }}{{ change.amount.toLocaleString("vi-VN") }} ₫</span
                    >
                  </div>
                  <div class="flex justify-between border-t pt-1 font-semibold">
                    <span>Tổng thay đổi</span
                    ><span
                      :class="
                        getTestMoneyChanges(player, teamIndex).total >= 0
                          ? 'text-green-600'
                          : 'text-red-600'
                      "
                      >{{
                        getTestMoneyChanges(player, teamIndex).total >= 0
                          ? "+"
                          : ""
                      }}{{
                        getTestMoneyChanges(
                          player,
                          teamIndex,
                        ).total.toLocaleString("vi-VN")
                      }}
                      ₫</span
                    >
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="flex justify-end border-t p-4">
            <button
              type="button"
              class="btn-primary"
              @click="showTestMoneyModal = false"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>

  <AiTeamSplitModal
    v-if="showAiSplitModal"
    :player-ids="selectedPlayers.map((player) => player.id)"
    :battle-pairs="battlePairs"
    :initial-team-count="teamCount"
    @close="showAiSplitModal = false"
  />
</template>
<script setup lang="ts">
import TeamSplitProgressModal from '../components/TeamSplitProgressModal.vue';
import AiTeamSplitModal from '../components/ai/AiTeamSplitModal.vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { apiClient } from "../api/client";
import { useToast } from "vue-toastification";
import { toLocalDateKey, useTournamentCalendar } from "../composables/useTournamentCalendar";
import { isLowTier, tierGroup } from "../utils/tiers";

const toast = useToast();
type Player = {
  id: string;
  name: string;
  avatar?: string;
  position: string;
  positionSecond?: string | null;
  tier: number;
};
type PlayerStatsInsight = {
  wins: number;
  losses: number;
  contribution: number;
  attendance: number;
};
const players = ref<Player[]>([]),
  /** Giải đấu cũ, dùng cho bộ chọn "Chọn tuần cũ". */
  tournaments = ref<Array<{ id: string; name: string; status: string; startDate: string }>>([]),
  selected = ref<Player[]>([]),
  loading = ref(true),
  playerStatsInsights = ref<Record<string, PlayerStatsInsight>>({}),
  query = ref(""),
  showRandomModal = ref(false),
  showOldWeekModal = ref(false),
  oldWeekSelecting = ref(false),
  oldWeekError = ref(""),
  oldWeekCalendar = useTournamentCalendar(),
  randomCount = ref<number | null>(null),
  randomizing = ref(false),
  teams = ref<Player[][]>([]),
  teamCount = ref(3),
  showTeamSplitProgressModal = ref(false),
  teamSplitStep = ref(0),
  isAssigningGoalkeeper = ref(false),
  processingTeams = ref<Player[][]>([]),
  departingProcessingPlayerIds = ref<Set<string>>(new Set()),
  swappingProcessingPlayerIds = ref<Set<string>>(new Set()),
  teamSplitComplete = ref(false),
  teamSplitRunning = ref(false),
  aiThoughts = ref<Array<{ id: number; text: string }>>([]),
  mobileAiThoughtWords = ref<string[]>([]),
  mobileAiThoughtAnimating = ref(false),
  desktopAiThoughtWords = ref<string[]>([]),
  desktopAiThoughtAnimating = ref(false),
  aiThoughtSequence = ref(0),
  viewportWidth = ref(window.innerWidth),
  viewportHeight = ref(window.innerHeight),
  splitTierGroupRefs = ref<Record<string, HTMLElement | null>>({}),
  splitTeamRefs = ref<Record<number, HTMLElement | null>>({}),
  teamSplitProgressModalRef = ref<{ scrollToAiThought: () => Promise<void>; scrollToElement: (element: HTMLElement | null, alignment?: 'start' | 'center') => Promise<void> } | null>(null),
  teamSplitProgressContentRef = ref<HTMLElement | null>(null),
  aiThoughtBlockRef = ref<HTMLElement | null>(null),
  showTeamResultModal = ref(false),
  showBattlePairsModal = ref(false),
  showAiSplitModal = ref(false),
  showTestMoneyModal = ref(false),
  simulatedScores = ref<number[]>([]),
  battlePairs = ref<Array<{ firstId: string; secondId: string }>>([]),
  hopeStarPlayerIds = ref<Set<string>>(new Set());
const randomOptions = [20, 24, 27, 32];
const teamSplitSteps = [
  {
    title: "Phân loại theo Tier",
    description: "Tách cầu thủ thành các nhóm để chuẩn bị chia đội.",
  },
  {
    title: "Đang phân chia GK",
    description: "Ưu tiên phân bổ thủ môn cho các đội.",
  },
  {
    title: "Rải đều Tier 1–2",
    description: "Rải đều các cầu thủ Tier 1 và Tier 2.",
  },
  {
    title: "Cân bằng Tier 3–4",
    description: "Bổ sung nhóm Tier trung bình để cân bằng đội.",
  },
  {
    title: "Cân bằng Tier 5–6",
    description: "Hoàn thiện đội hình và tối ưu Tier trung bình.",
  },
  {
    title: "Chốt kết quả",
    description:
      "Đảm bảo các cặp Battle ở hai đội khác nhau rồi hiển thị kết quả.",
  },
];
const aiHealthReasons = [
  'đêm qua ngủ đủ giấc sau một tuần làm việc căng thẳng',
  'hôm kia thức tới 4 giờ sáng để hoàn thành việc cá nhân',
  'vừa đi massage cổ vai gáy nên cơ thể đang thư giãn',
  'đã ngồi xe đường dài cuối tuần nên lưng còn hơi mỏi',
  'mấy ngày qua uống đủ nước nên cơ thể có tín hiệu tốt',
  'vừa chuyển ca làm nên nhịp ngủ còn chưa ổn định',
  'đã dành một buổi nghỉ hoàn toàn để hồi phục năng lượng',
  'đang hơi nhức đầu vì thời tiết thay đổi liên tục',
  'tuần rồi phải tăng ca nhiều nên cần giữ sức',
  'vừa ăn khuya vài hôm liên tiếp nên dạ dày hơi nhạy cảm',
  'đã dậy sớm liên tục để đưa người thân đi học',
  'mới đổi gối ngủ nên cổ vai vẫn đang làm quen',
  'có một đêm ngủ chập chờn do mưa lớn',
  'vừa hoàn thành chuyến công tác ngắn nên còn mệt vì di chuyển',
  'đã đi bộ nhiều trong chuyến du lịch cuối tuần',
  'tuần qua ăn uống đúng bữa nên năng lượng khá đều',
  'vừa giảm cà phê buổi tối nên giấc ngủ đang cải thiện',
  'đang có dấu hiệu dị ứng nhẹ do không khí khô',
  'mới đi kiểm tra răng nên muốn tránh vận động quá sức',
  'đã tập giãn cơ đều đặn vào các buổi sáng trong tuần',
  'hôm qua phải bê đồ dọn nhà nên cánh tay hơi căng',
  'vừa tham gia tiệc gia đình muộn nên thời gian ngủ bị lệch',
  'mấy ngày nay làm việc trước màn hình lâu nên mắt khá mỏi',
  'đã nghỉ trưa đầy đủ nên tinh thần tỉnh táo hơn',
  'vừa bị cảm nhẹ và đang trong giai đoạn hồi phục',
  'cuối tuần qua có ngủ bù nên cơ thể đang lấy lại nhịp',
  'đang đau mỏi lưng nhẹ vì ngồi làm việc nhiều giờ',
  'hôm qua ăn khá nhiều đồ cay nên cần để ý dạ dày',
  'vừa đi bơi thư giãn nên cơ vai có chút mỏi',
  'đã hạn chế đồ ngọt trong tuần nên năng lượng ít dao động',
  'mấy hôm trước bị nghẹt mũi nhẹ do thay đổi thời tiết',
  'vừa đón khách ở nhà tới khuya nên chưa ngủ đủ',
  'đã có hai ngày làm việc từ xa nên giảm được việc di chuyển',
  'hôm qua phải leo nhiều cầu thang nên bắp chân hơi căng',
  'vừa đổi lịch sinh hoạt theo giờ mới nên cần thời gian thích nghi',
  'tuần này ăn nhiều rau hơn nên tiêu hóa khá ổn',
  'có một buổi đi vật lý trị liệu nhẹ cho đầu gối',
  'vừa dọn dẹp nhà cửa cả buổi nên cơ thể hơi uể oải',
  'đã nghe nhạc thư giãn trước khi ngủ nên tinh thần tốt hơn',
  'mấy ngày qua phải chăm con nhỏ nên giấc ngủ bị ngắt quãng',
  'vừa hoàn thành đợt khám sức khỏe định kỳ',
  'đang hơi khàn giọng sau vài ngày nói chuyện nhiều',
  'hôm kia uống ít nước vì bận họp liên tục',
  'vừa đi chợ và nấu ăn cả buổi nên đã tiêu hao khá nhiều sức',
  'đã dành thời gian thiền ngắn mỗi tối để giảm căng thẳng',
  'tuần qua ngủ sớm hơn thường lệ nên thể trạng được cải thiện',
  'mới trải qua một ngày kẹt xe lâu nên vai gáy hơi cứng',
  'đang dùng thuốc dị ứng nhẹ theo hướng dẫn bác sĩ',
  'vừa ăn tối muộn vì lịch làm việc thay đổi',
  'mấy hôm nay phải đi lại giữa nhiều địa điểm trong thành phố',
  'đã nghỉ ngơi tốt sau buổi tổng vệ sinh cuối tuần',
  'hôm qua dùng điều hòa lâu nên cổ họng hơi khô',
  'vừa có một đêm mất ngủ vì người thân bị ốm',
  'đang phục hồi sau khi bị căng cơ nhẹ ở cổ tay',
  'tuần này duy trì bữa sáng đều đặn nên năng lượng ổn định',
  'vừa đứng lâu khi tham dự sự kiện nên chân hơi mỏi',
  'mấy ngày trước có đau bụng nhẹ nhưng hiện đã ổn hơn',
  'đã giảm thời gian dùng điện thoại trước giờ ngủ',
  'hôm qua phải thức sớm để giải quyết thủ tục hành chính',
  'vừa thay đổi chế độ ăn nên cơ thể đang thích nghi',
  'đang hơi mệt vì nhiều ngày phải di chuyển bằng xe máy',
  'đã có một buổi ngâm chân nước ấm để thư giãn',
  'tuần qua uống nhiều nước trái cây nên cảm thấy dễ chịu hơn',
  'vừa làm việc trong phòng lạnh liên tục nên lưng hơi cứng',
  'mấy hôm nay ngủ ngon nhờ giữ giờ đi ngủ cố định',
  'đã phải giải quyết nhiều việc gia đình nên tinh thần hơi căng',
  'hôm kia ăn không đúng giờ vì họp kéo dài',
  'vừa có buổi châm cứu thư giãn theo lịch cá nhân',
  'đang hồi phục sau tình trạng đau họng nhẹ',
  'tuần trước có đi bộ công viên đều đặn sau giờ làm',
  'vừa trải qua đợt dị ứng thức ăn nhẹ nên đang chú ý dinh dưỡng',
  'mấy ngày qua được nghỉ trưa trọn vẹn nên đầu óc minh mẫn',
  'hôm qua dọn kho nên phần lưng dưới hơi căng',
  'đã ăn uống thanh đạm vài ngày nên cơ thể nhẹ nhàng hơn',
  'vừa về muộn do thăm người thân ở xa',
  'đang có chút đau vai sau khi ngồi họp dài',
  'tuần này giảm đồ uống có ga nên giấc ngủ sâu hơn',
  'mới chịu ảnh hưởng của thời tiết nóng ẩm nên dễ mất nước',
  'hôm kia phải thức khuya trông nhà có việc',
  'đã dành cuối tuần ở nhà nghỉ ngơi thay vì di chuyển',
  'vừa chăm sóc thú cưng bị ốm nên giấc ngủ có phần thiếu',
  'mấy ngày gần đây duy trì thói quen hít thở thư giãn',
  'đang hơi đau cổ do tư thế ngủ không quen',
  'hôm qua tham gia lớp nấu ăn nên phải đứng khá lâu',
  'vừa hoàn thành việc chuyển nhà nên cơ bắp còn mỏi',
  'đã tăng rau xanh trong bữa ăn tuần này',
  'tuần qua có một ngày nghỉ bệnh nên đang lấy lại thể lực',
  'mới đổi tuyến đường đi làm nên thời gian di chuyển dài hơn',
  'đang hạn chế thức ăn nhiều dầu mỡ để cơ thể nhẹ hơn',
  'hôm kia dùng máy tính quá lâu nên cổ tay hơi mỏi',
  'vừa có bữa ăn gia đình đầy đủ nên tinh thần thoải mái',
  'mấy hôm nay uống trà thảo mộc trước khi ngủ',
  'đang chú ý phục hồi vì bắp chân bị chuột rút nhẹ',
  'tuần trước tham gia hoạt động thiện nguyện cả ngày nên khá mệt',
  'vừa nghỉ một buổi sáng không dùng thiết bị điện tử',
  'hôm qua gặp mưa trên đường về nên hơi cảm lạnh',
  'đã sắp xếp lại công việc nên giảm được áp lực trong tuần',
  'mấy ngày qua phải thức dậy nhiều lần vì tiếng ồn',
  'vừa đi khám mắt nên đang để mắt nghỉ ngơi nhiều hơn',
  'đang hồi phục sau khi bị đau dạ dày nhẹ',
  'tuần này có thói quen kéo giãn lưng sau giờ làm',
  'hôm qua phụ gia đình chuyển đồ nên vai hơi nặng',
];
const getPlayerStatsInsight = (player: Player): string => {
  const stats = playerStatsInsights.value[player.id];
  if (!stats || (!stats.wins && !stats.losses && !stats.contribution && !stats.attendance)) {
    return 'chưa có dữ liệu Stats từ các giải đã hoàn thành';
  }
  return `Thắng ${stats.wins} · thua ${stats.losses} · tham gia ${stats.attendance} giải`;
};
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const availablePlayers = computed(() =>
  players.value.filter(
    (p) =>
      !selected.value.some((s) => s.id === p.id) &&
      (!query.value || normalize(p.name).includes(normalize(query.value))),
  ),
);
const groups = [
  { label: "Tier 1-2", filter: (p: Player) => isLowTier(p.tier) },
  { label: "Tier 3-4", filter: (p: Player) => tierGroup(p.tier) >= 3 && tierGroup(p.tier) <= 4 },
  { label: "Tier 5-6", filter: (p: Player) => tierGroup(p.tier) >= 5 },
];
const selectedPlayers = computed(() =>
  [...selected.value].sort(
    (a, b) => a.tier - b.tier || a.name.localeCompare(b.name, "vi"),
  ),
);
// Canonical display order for a split team: goalkeeper first, then Tier
// ascending, then name. Applied after the final swaps so the finished list
// never shows a weaker player above a stronger one.
const sortSplitTeamPlayers = (team: Player[]): Player[] =>
  [...team].sort(
    (a, b) =>
      (isGoalkeeper(b) ? 1 : 0) - (isGoalkeeper(a) ? 1 : 0) ||
      a.tier - b.tier ||
      a.name.localeCompare(b.name, "vi"),
  );
const teamSplitModalStyle = computed(() => {
  if (viewportWidth.value < 1024) return {};
  const maxPlayersPerTeam = Math.ceil(selectedPlayers.value.length / teamCount.value);
  const groupCounts = [
    selectedPlayers.value.filter((player) => isGoalkeeper(player)).length,
    selectedPlayers.value.filter((player) => !isGoalkeeper(player) && isLowTier(player.tier)).length,
    selectedPlayers.value.filter((player) => !isGoalkeeper(player) && tierGroup(player.tier) >= 3 && tierGroup(player.tier) <= 4).length,
    selectedPlayers.value.filter((player) => !isGoalkeeper(player) && tierGroup(player.tier) >= 5).length,
  ];
  // Tier 3-4 spans two of the five columns, so it fits twice as many per row.
  const tierRows = Math.max(
    1,
    Math.ceil(groupCounts[0] / 5),
    Math.ceil(groupCounts[1] / 5),
    Math.ceil(groupCounts[2] / 10),
    Math.ceil(groupCounts[3] / 5),
  );
  const estimatedHeight = 230 + tierRows * 62 + maxPlayersPerTeam * 35 + 120;
  return { height: `${Math.min(Math.max(540, estimatedHeight), Math.floor(viewportHeight.value * 0.9))}px` };
});
const assignedProcessingPlayerIds = computed(
  () => new Set(processingTeams.value.flat().map((player) => player.id)),
);
const visibleProcessingTeamPlayers = (team: Player[]) =>
  team.filter((player) => !swappingProcessingPlayerIds.value.has(player.id));
const isGoalkeeper = (player: Player) =>
  player.position === 'GK' || player.position === 'Goalkeeper';
const splitProgressGroups = computed(() => [
  {
    label: "GK",
    step: 1,
    span: 1,
    players: selectedPlayers.value.filter(
      (player) =>
        isGoalkeeper(player) &&
        !assignedProcessingPlayerIds.value.has(player.id) &&
        !departingProcessingPlayerIds.value.has(player.id),
    ),
  },
  {
    label: "Tier 1-2",
    step: 2,
    span: 1,
    players: selectedPlayers.value.filter(
      (player) =>
        !isGoalkeeper(player) &&
        isLowTier(player.tier) &&
        !assignedProcessingPlayerIds.value.has(player.id) &&
        !departingProcessingPlayerIds.value.has(player.id),
    ),
  },
  {
    label: "Tier 3-4",
    step: 3,
    span: 2,
    players: selectedPlayers.value.filter(
      (player) =>
        !isGoalkeeper(player) &&
        tierGroup(player.tier) >= 3 &&
        tierGroup(player.tier) <= 4 &&
        !assignedProcessingPlayerIds.value.has(player.id) &&
        !departingProcessingPlayerIds.value.has(player.id),
    ),
  },
  {
    label: "Tier 5-6",
    step: 4,
    span: 1,
    players: selectedPlayers.value.filter(
      (player) =>
        !isGoalkeeper(player) &&
        tierGroup(player.tier) >= 5 &&
        !assignedProcessingPlayerIds.value.has(player.id) &&
        !departingProcessingPlayerIds.value.has(player.id),
    ),
  },
]);
const battlePartnerById = computed<Record<string, Player>>(() => {
  const byId = new Map(selected.value.map((player) => [player.id, player]));
  return battlePairs.value.reduce<Record<string, Player>>((result, pair) => {
    const first = byId.get(pair.firstId);
    const second = byId.get(pair.secondId);
    if (first && second) {
      result[first.id] = second;
      result[second.id] = first;
    }
    return result;
  }, {});
});
const battlePairNumberByPlayerId = computed<Record<string, number>>(() =>
  battlePairs.value.reduce<Record<string, number>>((result, pair, index) => {
    result[pair.firstId] = index + 1;
    result[pair.secondId] = index + 1;
    return result;
  }, {}),
);
const simulatedWinnerIndex = computed(() =>
  simulatedScores.value.length
    ? simulatedScores.value.indexOf(Math.max(...simulatedScores.value))
    : -1,
);
const simulatedLoserIndex = computed(() =>
  simulatedScores.value.length
    ? simulatedScores.value.indexOf(Math.min(...simulatedScores.value))
    : -1,
);
const battleGroup = (player: Player) => (isLowTier(player.tier) ? 1 : 2);
function randomizeBattles() {
  const targetParticipants = Math.max(
    2,
    Math.floor(selected.value.length / 4 / 2) * 2,
  );
  const candidates = [...selected.value].sort(() => Math.random() - 0.5);
  const pairs: Array<{ firstId: string; secondId: string }> = [];
  const used = new Set<string>();
  for (const player of candidates) {
    if (used.size >= targetParticipants || used.has(player.id)) continue;
    const opponent = candidates.find(
      (candidate) =>
        !used.has(candidate.id) &&
        candidate.id !== player.id &&
        battleGroup(candidate) === battleGroup(player),
    );
    if (!opponent) continue;
    pairs.push({ firstId: player.id, secondId: opponent.id });
    used.add(player.id);
    used.add(opponent.id);
  }
  battlePairs.value = pairs;
}
function randomizeHopeStars() {
  if (!selected.value.length) return;
  const maximum = Math.max(1, Math.floor(selected.value.length / 4));
  const count = 1 + Math.floor(Math.random() * maximum);
  hopeStarPlayerIds.value = new Set(
    [...selected.value]
      .sort(() => Math.random() - 0.5)
      .slice(0, count)
      .map((player) => player.id),
  );
}
function addAiThought(text: string) {
  aiThoughtSequence.value += 1;
  aiThoughts.value = [...aiThoughts.value, { id: aiThoughtSequence.value, text }].slice(-4);
}
function openTestMoneyModal() {
  const ranking = teams.value
    .map((_, index) => index)
    .sort(() => Math.random() - 0.5);
  const scores = Array.from({ length: teams.value.length }, () => 0);
  // Make every score distinct so the simulation always has exactly one winner and loser.
  ranking.forEach((teamIndex, rank) => {
    scores[teamIndex] = (teams.value.length - rank) * 2;
  });
  simulatedScores.value = scores;
  showTestMoneyModal.value = true;
}
function getTestMoneyChanges(player: Player, teamIndex: number) {
  const changes: Array<{ description: string; amount: number }> = [];
  const goalkeeper =
    player.position === "GK" || player.position === "Goalkeeper";
  changes.push({
    description: goalkeeper
      ? "Chi phí giải đấu (GK giảm 50%)"
      : "Chi phí giải đấu",
    amount: goalkeeper ? -25000 : -50000,
  });
  if (teamIndex === simulatedLoserIndex.value)
    changes.push({ description: "Đội thua", amount: -10000 });
  if (hopeStarPlayerIds.value.has(player.id))
    changes.push({
      description: "Ngôi sao hy vọng",
      amount: teamIndex === simulatedWinnerIndex.value ? 10000 : -10000,
    });
  const pair = battlePairs.value.find(
    (item) => item.firstId === player.id || item.secondId === player.id,
  );
  if (pair) {
    const opponentId =
      pair.firstId === player.id ? pair.secondId : pair.firstId;
    const opponentTeamIndex = teams.value.findIndex((team) =>
      team.some((candidate) => candidate.id === opponentId),
    );
    if (opponentTeamIndex >= 0) {
      const amount =
        simulatedScores.value[teamIndex] >
        simulatedScores.value[opponentTeamIndex]
          ? 10000
          : -10000;
      changes.push({
        description: `Battle với ${selected.value.find((candidate) => candidate.id === opponentId)?.name || "đối thủ"}`,
        amount,
      });
    }
  }
  return {
    changes,
    total: changes.reduce((sum, change) => sum + change.amount, 0),
  };
}
function setSplitTierGroupRef(label: string, element: HTMLElement | null) {
  splitTierGroupRefs.value[label] = element;
}
function setSplitTeamRef(index: number, element: HTMLElement | null) {
  splitTeamRefs.value[index] = element;
}
async function scrollMobileToSplitElement(element: HTMLElement | null, pause: (milliseconds: number) => Promise<unknown>) {
  if (viewportWidth.value >= 1024 || !element) return;
  await teamSplitProgressModalRef.value?.scrollToElement(element, 'center');
  await pause(1000);
}

function smoothScrollProgressModalTo(element: HTMLElement, alignment: 'start' | 'center') {
  const container = teamSplitProgressContentRef.value;
  if (!container) {
    element.scrollIntoView({ behavior: 'smooth', block: alignment });
    return Promise.resolve();
  }

  const targetOffset = element.getBoundingClientRect().top - container.getBoundingClientRect().top;
  const alignedOffset = alignment === 'center'
    ? targetOffset - (container.clientHeight - element.clientHeight) / 2
    : targetOffset - 8;
  const from = container.scrollTop;
  const to = Math.max(0, Math.min(container.scrollHeight - container.clientHeight, from + alignedOffset));
  const distance = to - from;
  if (Math.abs(distance) < 2) return Promise.resolve();

  const duration = Math.min(550, Math.max(275, Math.abs(distance) * 0.625));
  const start = performance.now();
  const easeInOutCubic = (progress: number) => progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;

  return new Promise<void>((resolve) => {
    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      container.scrollTop = from + distance * easeInOutCubic(progress);
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

async function scrollMobileToAiThought(pause: (milliseconds: number) => Promise<unknown>) {
  const target = aiThoughtBlockRef.value;
  if (viewportWidth.value >= 1024 || !target) return;

  await teamSplitProgressModalRef.value?.scrollToAiThought();
  await pause(1000);
}

async function scrollMobileToFirstTeam(pause: (milliseconds: number) => Promise<unknown>) {
  if (viewportWidth.value >= 1024 || !splitTeamRefs.value[0]) return;
  await teamSplitProgressModalRef.value?.scrollToElement(splitTeamRefs.value[0], 'start');
  await pause(1000);
}

async function animateMobileAiThought(text: string, pause: (milliseconds: number) => Promise<unknown>) {
  if (viewportWidth.value >= 1024) return;

  const words = text.match(/[^\s]+|\n/g) || [];
  const interval = Math.max(20, Math.floor(1000 / Math.max(words.length, 1)));
  mobileAiThoughtWords.value = [];

  for (const word of words) {
    mobileAiThoughtWords.value = [...mobileAiThoughtWords.value, word];
    await pause(interval);
  }

  // Give the user a moment to read the completed thought before moving on.
  await pause(1500);
}

async function animateDesktopAiThought(text: string, pause: (milliseconds: number) => Promise<unknown>) {
  if (viewportWidth.value < 1024) return;

  const words = text.match(/[^\s]+|\n/g) || [];
  const interval = Math.max(20, Math.floor(1000 / Math.max(words.length, 1)));
  desktopAiThoughtWords.value = [];

  for (const word of words) {
    desktopAiThoughtWords.value = [...desktopAiThoughtWords.value, word];
    await pause(interval);
  }
}
function togglePlayer(player: Player) {
  const index = selected.value.findIndex((p) => p.id === player.id);
  if (index >= 0) selected.value.splice(index, 1);
  else selected.value.push(player);
  battlePairs.value = battlePairs.value.filter(
    (pair) => pair.firstId !== player.id && pair.secondId !== player.id,
  );
  hopeStarPlayerIds.value.delete(player.id);
  teams.value = [];
}
function selectAllAvailable() {
  selected.value = [...players.value].sort(
    (first, second) => first.tier - second.tier || first.name.localeCompare(second.name, 'vi'),
  );
  battlePairs.value = [];
  hopeStarPlayerIds.value = new Set();
  teams.value = [];
}
function clearAll() {
  selected.value = [];
  teams.value = [];
  battlePairs.value = [];
  hopeStarPlayerIds.value = new Set();
}
/**
 * Mở modal chọn tuần cũ.
 *
 * Lịch bắt đầu ở tháng của giải hoàn thành gần nhất (hoặc tháng hiện tại nếu
 * chưa có), để người dùng thấy ngay những ngày có thể chọn.
 */
async function openOldWeekPicker() {
  oldWeekError.value = "";
  showOldWeekModal.value = true;

  const latestCompleted = tournaments.value
    .filter((tournament) => ['COMPLETED', 'DELETED'].includes(tournament.status))
    .sort(
      (first, second) =>
        new Date(second.startDate).getTime() - new Date(first.startDate).getTime(),
    )[0];

  await oldWeekCalendar.focusMonth(
    latestCompleted ? new Date(latestCompleted.startDate) : new Date(),
  );
}

function closeOldWeekPicker() {
  showOldWeekModal.value = false;
}

/**
 * Chọn toàn bộ cầu thủ của giải diễn ra vào `dateKey`.
 *
 * Chỉ những cầu thủ có mặt trong danh sách của trang (còn hoạt động, không phải
 * cầu thủ của người khác) mới được chọn — giống điều kiện của "Chọn hết".
 */
async function selectOldWeek(dateKey: string) {
  if (oldWeekSelecting.value) return;
  oldWeekError.value = "";
  oldWeekSelecting.value = true;

  try {
    const tournament = tournaments.value.find(
      (item) =>
        ['COMPLETED', 'DELETED'].includes(item.status) &&
        toLocalDateKey(new Date(item.startDate)) === dateKey,
    );
    if (!tournament) {
      oldWeekError.value = "Không tìm thấy giải đấu cho ngày này.";
      return;
    }

    const response = await apiClient.get<Array<{ playerId: string; status: string }>>(
      `/tournaments/${tournament.id}/attendance-details`,
    );
    if (!response.success) {
      throw new Error(response.error || "Không thể tải danh sách cầu thủ");
    }

    const attendedIds = new Set(
      (response.data || [])
        .filter((row) => row.status === 'ATTEND')
        .map((row) => row.playerId),
    );

    // Chỉ lấy người có trong danh sách của trang, để không chọn nhầm cầu thủ
    // đã ngừng hoạt động hoặc không thể chia đội.
    const roster = players.value.filter((player) => attendedIds.has(player.id));
    if (!roster.length) {
      oldWeekError.value =
        "Giải này không có cầu thủ nào còn hoạt động trong danh sách hiện tại.";
      return;
    }

    selected.value = roster;
    teams.value = [];
    battlePairs.value = [];
    hopeStarPlayerIds.value = new Set();
    showOldWeekModal.value = false;
    const [year, month, day] = dateKey.split('-');
    const displayDate = `${day}/${month}/${year}`;
    toast.success(`Đã chọn ${roster.length} cầu thủ từ giải ${displayDate}`);
  } catch (error: any) {
    oldWeekError.value =
      error?.response?.data?.error ||
      error?.message ||
      "Không thể tải danh sách cầu thủ của giải";
  } finally {
    oldWeekSelecting.value = false;
  }
}

async function selectRandom() {
  if (!randomCount.value) return;
  const candidates = [...availablePlayers.value];
  showRandomModal.value = false;
  randomizing.value = true;
  teams.value = [];
  selected.value = [];
  battlePairs.value = [];
  hopeStarPlayerIds.value = new Set();
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const shuffled = candidates.sort(() => Math.random() - 0.5);
  selected.value = shuffled.slice(
    0,
    Math.min(randomCount.value, shuffled.length),
  );
  randomizing.value = false;
}
async function splitTeams() {
  if (selectedPlayers.value.length < 10 || teamSplitRunning.value) return;
  showTeamSplitProgressModal.value = true;
  showTeamResultModal.value = false;
  teamSplitStep.value = 0;
  isAssigningGoalkeeper.value = false;
  teamSplitComplete.value = false;
  teamSplitRunning.value = true;
  processingTeams.value = Array.from({ length: teamCount.value }, () => []);
  departingProcessingPlayerIds.value = new Set();
  swappingProcessingPlayerIds.value = new Set();
  aiThoughts.value = [];
  mobileAiThoughtWords.value = [];
  mobileAiThoughtAnimating.value = false;
  desktopAiThoughtWords.value = [];
  desktopAiThoughtAnimating.value = false;
  addAiThought('🤖 AI đang rà soát dữ liệu cầu thủ từ các giải đã hoàn thành...');
  try {
    const response = await apiClient.post("/tournaments/preview-teams", {
      playerIds: selectedPlayers.value.map((player) => player.id),
      teamCount: teamCount.value,
      battlePairs: battlePairs.value,
    });
    if (!response.success || !response.data) {
      showTeamSplitProgressModal.value = false;
      return;
    }
    const result = response.data as { teams: Array<{ players: Player[] }>; swaps?: Array<{ firstId: string; secondId: string }> };
    const finalTeams = result.teams
      .map((team) =>
      [...team.players].sort(
        (a, b) =>
          (b.position === "GK" || b.position === "Goalkeeper" ? 1 : 0) -
            (a.position === "GK" || a.position === "Goalkeeper" ? 1 : 0) ||
          a.tier - b.tier ||
          a.name.localeCompare(b.name, "vi"),
      ),
    );
    const pause = (milliseconds: number) =>
      new Promise((resolve) => setTimeout(resolve, milliseconds));
    const swapTeamsByPlayerIds = (sourceTeams: Player[][], firstId: string, secondId: string): Player[][] => {
      const nextTeams = sourceTeams.map((team) => [...team]);
      const locations = new Map<string, { team: number; player: number }>();
      nextTeams.forEach((team, teamIndex) => team.forEach((player, playerIndex) => {
        if (player.id === firstId || player.id === secondId) locations.set(player.id, { team: teamIndex, player: playerIndex });
      }));
      const first = locations.get(firstId);
      const second = locations.get(secondId);
      if (!first || !second) return sourceTeams;
      const swap = nextTeams[first.team][first.player];
      nextTeams[first.team][first.player] = nextTeams[second.team][second.player];
      nextTeams[second.team][second.player] = swap;
      return nextTeams;
    };
    const swaps = result.swaps || [];
    const preBalanceTeams = [...swaps].reverse().reduce(
      (currentTeams, swap) => swapTeamsByPlayerIds(currentTeams, swap.firstId, swap.secondId),
      finalTeams.map((team) => [...team]),
    );
    const stages = [
      (player: Player) => isGoalkeeper(player),
      (player: Player) => !isGoalkeeper(player) && isLowTier(player.tier),
      (player: Player) => !isGoalkeeper(player) && tierGroup(player.tier) >= 3 && tierGroup(player.tier) <= 4,
      (player: Player) => !isGoalkeeper(player) && tierGroup(player.tier) >= 5,
    ];
    const tierLabels = ['Đang phân chia GK', 'Tier 1-2', 'Tier 3-4', 'Tier 5-6'];
    for (let index = 0; index < stages.length; index++) {
      teamSplitStep.value = index + 1;
      const stagePlayers = preBalanceTeams.map((team) => team.filter(stages[index]));
      const rounds = Math.max(0, ...stagePlayers.map((team) => team.length));
      for (let round = 0; round < rounds; round++) {
        const assignments = stagePlayers
          .map((team, teamIndex) => ({ player: team[round], teamIndex }))
          .filter((assignment): assignment is { player: Player; teamIndex: number } => Boolean(assignment.player));
        if (!assignments.length) continue;
        isAssigningGoalkeeper.value = assignments.some(({ player }) => isGoalkeeper(player));
        {
          if (viewportWidth.value < 1024) {
            mobileAiThoughtAnimating.value = true;
            mobileAiThoughtWords.value = [];
          } else {
            desktopAiThoughtAnimating.value = true;
            desktopAiThoughtWords.value = [];
          }
          const assignmentsText = assignments.map(({ player, teamIndex }) => {
            return `🤖 ${player.name}: ${getPlayerStatsInsight(player)} → Team ${teamIndex + 1}`;
          }).join('\n');
          const thought = assignmentsText;
          addAiThought(thought);
          await scrollMobileToAiThought(pause);
          await animateMobileAiThought(thought, pause);
          await animateDesktopAiThought(thought, pause);
          await scrollMobileToSplitElement(splitTierGroupRefs.value[tierLabels[index]], pause);
          departingProcessingPlayerIds.value = new Set(assignments.map(({ player }) => player.id));
          await nextTick();
          await pause(1000);
          await scrollMobileToFirstTeam(pause);
          const nextTeams = processingTeams.value.map((team) => [...team]);
          assignments.forEach(({ player, teamIndex }) => nextTeams[teamIndex].push(player));
          processingTeams.value = nextTeams;
          departingProcessingPlayerIds.value = new Set();
          await nextTick();
          await pause(1000);
        }
      }
    }
    teamSplitStep.value = 5;
    isAssigningGoalkeeper.value = false;
    for (const swap of swaps) {
      const firstPlayer = selected.value.find((player) => player.id === swap.firstId);
      const secondPlayer = selected.value.find((player) => player.id === swap.secondId);
      const firstTeamIndex = processingTeams.value.findIndex((team) => team.some((player) => player.id === swap.firstId));
      const secondTeamIndex = processingTeams.value.findIndex((team) => team.some((player) => player.id === swap.secondId));
      const totalsBefore = processingTeams.value.map((team) => team.reduce((total, player) => total + player.tier, 0));
      const firstName = firstPlayer?.name || 'Cầu thủ';
      const secondName = secondPlayer?.name || 'cầu thủ khác';
      const thought = `🤖 Cân bằng Tier: ${firstName} (T${firstPlayer?.tier || '?'}, Team ${firstTeamIndex + 1}) ↔ ${secondName} (T${secondPlayer?.tier || '?'}, Team ${secondTeamIndex + 1}) · Tổng Tier trước: ${totalsBefore.map((total, index) => `T${index + 1} ${total}`).join(' | ')}`;
      if (viewportWidth.value < 1024) {
        mobileAiThoughtAnimating.value = true;
        mobileAiThoughtWords.value = [];
      } else {
        desktopAiThoughtAnimating.value = true;
        desktopAiThoughtWords.value = [];
      }
      addAiThought(thought);
      await scrollMobileToAiThought(pause);
      await animateMobileAiThought(thought, pause);
      await animateDesktopAiThought(thought, pause);
      await pause(1500);
      swappingProcessingPlayerIds.value = new Set([swap.firstId, swap.secondId]);
      await nextTick();
      await pause(1000);
      processingTeams.value = swapTeamsByPlayerIds(processingTeams.value, swap.firstId, swap.secondId);
      swappingProcessingPlayerIds.value = new Set();
      await nextTick();
      await pause(1000);
    }
    // The final swaps move players between teams, so re-sort each team:
    // GK first, then Tier ascending. Otherwise a Tier 4 can sit above a
    // Tier 3 in the finished list.
    processingTeams.value = processingTeams.value.map((team) =>
      sortSplitTeamPlayers(team),
    );
    teams.value = finalTeams.map((team) => sortSplitTeamPlayers(team));
    teamSplitStep.value = 6;
    teamSplitComplete.value = true;
    await nextTick();
    await scrollMobileToFirstTeam(pause);
  } finally {
    teamSplitRunning.value = false;
  }
}
function openAiSplitModal() {
  if (selectedPlayers.value.length < 10) return;
  showAiSplitModal.value = true;
}
function openTeamResultFromProgress() {
  showTeamSplitProgressModal.value = false;
  showTeamResultModal.value = true;
}
const teamClass = (index: number) =>
  [
    "border-green-300",
    "border-orange-300",
    "border-blue-300",
    "border-gray-300",
  ][index] || "border-gray-300";
const teamNumberClass = (index: number) =>
  ["bg-green-600", "bg-orange-500", "bg-blue-600", "bg-gray-500"][index] ||
  "bg-gray-500";
const teamTextClass = (index: number) =>
  ["text-green-700", "text-orange-700", "text-blue-700", "text-gray-700"][
    index
  ] || "text-gray-700";
const teamShirt = (index: number) =>
  ["Áo xanh lá", "Áo cam", "Áo xanh dương", "Áo trắng"][index] || "Áo trắng";
const updateViewport = () => {
  viewportWidth.value = window.innerWidth;
  viewportHeight.value = window.innerHeight;
};
onMounted(async () => {
  window.addEventListener('resize', updateViewport);
  try {
    const [response, leaderboardResponse, tournamentsResponse] = await Promise.all([
      apiClient.getPlayers({ page: 1, limit: 200 }),
      apiClient.getPlayerLeaderboard(),
      // Danh sách giải để bộ chọn "Chọn tuần cũ" biết ngày nào có giải.
      apiClient.getTournaments({ limit: 200 }),
    ]);
    const data = response.data as any;
    tournaments.value = ((tournamentsResponse.data as any)?.tournaments || []).map(
      (item: any) => ({
        id: item.id,
        name: item.name,
        status: item.status,
        startDate: item.startDate,
      }),
    );
    players.value = (data?.players || []).filter(
      (p: any) => p.isActive !== false && !p.friendOwnerId,
    );
    const metrics = (leaderboardResponse.data as any)?.metrics;
    if (Array.isArray(metrics)) {
      playerStatsInsights.value = metrics.reduce<Record<string, PlayerStatsInsight>>(
        (result, metric: any) => {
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
    }
  } finally {
    loading.value = false;
  }
});
onBeforeUnmount(() => window.removeEventListener('resize', updateViewport));
</script>
<style scoped>
.selected-enter-active,
.selected-leave-active {
  transition: all 0.25s ease;
}
.selected-enter-from {
  opacity: 0;
  transform: translateY(-18px) scale(0.9);
}
.selected-leave-to {
  opacity: 0;
  transform: translateY(18px) scale(0.9);
}
.split-chip-enter-active,
.split-chip-leave-active,
.team-chip-enter-active,
.team-chip-leave-active {
  transition: all 0.275s cubic-bezier(0.22, 1, 0.36, 1);
}
.split-chip-enter-from {
  opacity: 0;
  transform: scale(0.55);
}
.team-chip-enter-from {
  opacity: 0;
  transform: translateY(-22px) scale(0.7);
}
.team-chip-leave-to {
  opacity: 0;
  transform: translateY(22px) scale(0.7);
}
.split-chip-leave-to {
  opacity: 0;
  transform: translateY(22px) scale(0.7);
}
.ai-thought-enter-active,
.ai-thought-leave-active {
  transition: all 0.325s ease;
}
.ai-thought-enter-from {
  opacity: 0;
  transform: translateY(24px);
}
.ai-thought-leave-to {
  opacity: 0;
  transform: translateY(-24px);
}
.ai-word-reveal {
  display: inline-block;
  margin-right: 0.25rem;
  animation: ai-word-reveal 0.22s ease-out both;
}
@keyframes ai-word-reveal {
  from {
    opacity: 0;
    transform: translateX(-6px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
@media (max-width: 1023px) {
  .split-chip-enter-active,
  .split-chip-leave-active,
  .team-chip-enter-active,
  .team-chip-leave-active {
    transition-duration: 2s;
  }
}
@media (min-width: 1024px) {
  .split-chip-enter-active,
  .split-chip-leave-active,
  .team-chip-enter-active,
  .team-chip-leave-active {
    transition-duration: 2s;
  }
  .ai-thought-enter-active,
  .ai-thought-leave-active {
    transition-duration: 0s;
  }
}
</style>




