<template>
  <!-- Конференция ещё не началась -->
  <div v-if="pendingConference" class="col-span-12">
    <div class="card conf-state">
      <div class="conf-state-icon"><i class="bi bi-hourglass-split"></i></div>
      <h3 v-if="conference?.topic || conference?.lesson_name" class="mb-0">
        {{ conference.topic || conference.lesson_name }}
      </h3>
      <p class="mb-0 text-inactive">{{ pendingConference.message }}</p>
      <div class="conf-countdown">
        <span class="text-sm text-inactive">
          {{ $t("pages.conference.until_the_start_of_the_conference") }}
        </span>
        <b class="text-3xl text-corp tabular-nums">
          <countdownTimer
            :endDate="conference.start_time"
            :onComplete="() => timeIsUp()"
          />
        </b>
      </div>
      <nuxt-link class="btn btn-light" :to="localePath('/dashboard')">
        <i class="pi pi-arrow-left" aria-hidden="true"></i>
        {{ $t("pages.dashboard.go_to_dashboard") }}
      </nuxt-link>
    </div>
  </div>

  <!-- Конференция завершена -->
  <div v-else-if="endedConference" class="col-span-12">
    <div class="card conf-state">
      <div class="conf-state-icon success"><i class="bi bi-check2-circle"></i></div>
      <h4 class="mb-0">{{ endedConference.message }}</h4>
      <nuxt-link class="btn btn-primary" :to="localePath('/dashboard')">
        <i class="pi pi-home" aria-hidden="true"></i>
        {{ $t("pages.dashboard.go_to_dashboard") }}
      </nuxt-link>
    </div>
  </div>

  <!-- Ошибка -->
  <div v-else-if="errorMessage" class="col-span-12">
    <div class="card conf-state">
      <div class="conf-state-icon danger">
        <i class="bi bi-exclamation-triangle"></i>
      </div>
      <h4 class="mb-0">{{ t("an_error_occurred") }}</h4>
      <p class="mb-0 text-inactive max-w-lg">{{ errorMessage.message }}</p>
      <div class="btn-wrap justify-center">
        <button type="button" class="btn btn-primary" @click="reloadPage">
          <i class="pi pi-refresh" aria-hidden="true"></i>
          {{ $t("restart") }}
        </button>
        <nuxt-link class="btn btn-light" :to="localePath('/dashboard')">
          {{ $t("pages.dashboard.go_to_dashboard") }}
        </nuxt-link>
      </div>
    </div>
  </div>
  <div v-else-if="localStream" class="col-span-12">
    <div class="custom-grid">
      <!-- Шапка: название урока слева, переключатель раскладки справа -->
      <div class="col-span-12 relative z-10">
        <div class="conf-head">
          <div class="min-w-0">
            <h4 class="conf-title">
              <span class="live-dot" aria-hidden="true"></span>
              <span class="truncate">{{
                conference?.topic || conference?.lesson_name
              }}</span>
            </h4>
          </div>
          <div class="flex items-center gap-2 shrink-0">
          <div class="conf-modes" role="group" data-tour="conf-modes">
            <button
              v-for="(mode, modeIndex) in confModes"
              :key="modeIndex"
              type="button"
              class="conf-mode"
              :class="{ active: confMode === mode.name }"
              :aria-pressed="confMode === mode.name"
              :title="$t('pages.conference.mode.' + mode.name)"
              @click="setConferenceMode(mode.name)"
            >
              <i :class="mode.icon" aria-hidden="true"></i>
              <span class="max-sm:hidden">{{
                $t("pages.conference.mode." + mode.name)
              }}</span>
            </button>
          </div>
          <!-- Инструкция по конференции: в любой момент -->
          <button
            v-if="authUser"
            type="button"
            class="conf-help"
            data-tour="conf-help"
            :title="$t('guide.open')"
            :aria-label="$t('guide.open')"
            @click="startTourHere('conference')"
          >
            <i class="bi bi-question-lg" aria-hidden="true"></i>
          </button>
          </div>
        </div>
      </div>
      <div class="col-span-12">
        <video
          ref="rawVideoRef"
          class="hidden"
          autoplay
          muted
          playsinline
        ></video>
        <canvas
          ref="canvasRef"
          class="fixed -top-[9999px] -left-[9999px] pointer-events-none"
        ></canvas>
        <img
          ref="bgImageRef"
          :src="`/images/conference/${currentBgImage}.png`"
          class="hidden"
          alt="Virtual Background"
          @load="onBgImageLoad"
        />

        <gridMode
          v-if="confMode === 'grid'"
          :streams="streams"
          :peersStats="peersStats"
          :reflected="isVideoReflected"
        />
        <sliderMode
          v-else-if="confMode === 'slider'"
          :streams="streams"
          :peersStats="peersStats"
          :reflected="isVideoReflected"
          :mentorId="conference.mentor_id"
        />
      </div>

      <div v-if="authUser" class="db__footer__menu conf-toolbar">
        <!-- Микрофон: нажатие — вкл/выкл, стрелка — выбор устройства -->
        <div class="ctrl-group" data-tour="conf-mic">
          <button
            type="button"
            class="ctrl"
            :class="{ off: isMuted }"
            :aria-pressed="!isMuted"
            :title="
              isMuted
                ? $t('pages.conference.mic_turn_on')
                : $t('pages.conference.mic_turn_off')
            "
            @click="toggleMute()"
          >
            <span class="ctrl-icon">
              <i v-if="isMuted" class="bi bi-mic-mute-fill"></i>
              <i
                v-else
                class="bi"
                :class="myStream?.speaking ? 'bi-mic-fill text-success' : 'bi-mic'"
              ></i>
            </span>
            <span class="ctrl-label">{{ $t("pages.conference.mic") }}</span>
          </button>

          <dropdownMenu
            v-if="microphones.length > 1"
            :dropdownArrow="false"
            :dropdownUp="true"
            :position="'left'"
          >
            <template v-slot:btn_content>
              <button
                type="button"
                class="ctrl-caret"
                :title="$t('pages.conference.mic')"
                :aria-label="$t('pages.conference.mic')"
              >
                <i class="bi bi-chevron-up" aria-hidden="true"></i>
              </button>
            </template>
            <template v-slot:menu_content>
              <li>
                <div class="flex flex-col gap-y-2">
                  <p class="text-inactive text-xs mb-0">
                    {{ $t("pages.conference.mic") }}:
                  </p>
                  <label
                    v-for="mic in microphones"
                    :key="mic.deviceId"
                    class="custom-radio"
                  >
                    <input
                      type="radio"
                      :value="mic.deviceId"
                      :checked="selectedMicrophoneId === mic.deviceId"
                      @change="switchMicrophone(mic.deviceId)"
                      name="microphone"
                    />
                    <span> {{ mic.label }}</span>
                  </label>
                </div>
              </li>
            </template>
          </dropdownMenu>
        </div>

        <!-- Камера: нажатие — вкл/выкл, стрелка — эффекты и отражение -->
        <div class="ctrl-group" data-tour="conf-video">
          <button
            type="button"
            class="ctrl"
            :class="{ off: !isStream }"
            :aria-pressed="isStream"
            :disabled="!hasCamera"
            :title="
              !hasCamera
                ? $t('errors.media.camera_not_detected')
                : isStream
                  ? $t('pages.conference.video_turn_off')
                  : $t('pages.conference.video_turn_on')
            "
            @click="toggleStream()"
          >
            <span class="ctrl-icon">
              <i
                class="bi"
                :class="isStream ? 'bi-camera-video' : 'bi-camera-video-off-fill'"
              ></i>
            </span>
            <span class="ctrl-label">{{ $t("pages.conference.video") }}</span>
          </button>

          <dropdownMenu
            v-if="isStream"
            :dropdownArrow="false"
            :dropdownUp="true"
            :position="'left'"
          >
            <template v-slot:btn_content>
              <button
                type="button"
                class="ctrl-caret"
                :title="$t('pages.conference.effects.title')"
                :aria-label="$t('pages.conference.effects.title')"
              >
                <i class="bi bi-chevron-up" aria-hidden="true"></i>
              </button>
            </template>
            <template v-slot:menu_content>
              <li>
                <div class="flex flex-col gap-3 py-1">
                  <template v-if="effects.length">
                    <p class="mb-0 font-medium">
                      {{ $t("pages.conference.effects.title") }}
                    </p>
                    <div class="btn-group">
                      <button
                        type="button"
                        v-for="(effect, effectIndex) in effects"
                        :key="effectIndex"
                        @click="switchBackgroundMode(effect.name)"
                        class="btn btn-sm"
                        :class="
                          bgMode === effect.name
                            ? 'btn-primary pointer-events-none !text-white'
                            : 'btn-light'
                        "
                      >
                        <i :class="effect.icon"></i>
                        {{ $t("pages.conference.effects.items." + effect.name) }}
                      </button>
                    </div>

                    <template v-if="bgMode === 'image'">
                      <p class="mb-0 text-inactive text-xs">
                        {{ $t("pages.conference.effects.images.title") }}:
                      </p>
                      <div class="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          v-for="(image, imageIndex) in effects[2].images"
                          :key="imageIndex"
                          @click="selectConferenceBackgroundImage(image)"
                          class="w-20 h-12 rounded-lg bg-cover bg-center flex justify-center items-center relative overflow-hidden !border-2"
                          :class="
                            image === currentBgImage
                              ? 'border-success'
                              : 'border-inactive'
                          "
                          :style="{
                            backgroundImage: `url('/images/conference/${image}.png')`,
                          }"
                        >
                          <span
                            class="absolute inset-0 py-1 px-1.5 bg-black/50 z-10 text-white text-xs font-bold flex items-center justify-center"
                            >{{
                              $t("pages.conference.effects.images.items." + image)
                            }}</span
                          >
                        </button>
                      </div>
                    </template>
                  </template>

                  <div class="flex gap-x-2 items-center">
                    <label class="ios-switch">
                      <input
                        type="checkbox"
                        :checked="isVideoReflected"
                        @change="reflectVideo()"
                      />
                      <span class="slider"></span>
                    </label>
                    <p class="mb-0">
                      {{
                        isVideoReflected
                          ? $t("pages.conference.video_reflected")
                          : $t("pages.conference.reflect_video")
                      }}
                    </p>
                  </div>
                </div>
              </li>
            </template>
          </dropdownMenu>
        </div>

        <button
          type="button"
          v-if="authUser.user_id === conference.mentor_id"
          class="ctrl"
          data-tour="conf-demo"
          :class="{ on: isScreenSharing }"
          :aria-pressed="isScreenSharing"
          :title="
            isScreenSharing
              ? $t('pages.conference.demo_turn_off')
              : $t('pages.conference.demo_turn_on')
          "
          @click="toggleScreenSharing"
        >
          <span class="ctrl-icon">
            <i
              class="bi"
              :class="isScreenSharing ? 'bi-display-fill' : 'bi-display'"
            ></i>
          </span>
          <span class="ctrl-label">{{ $t("pages.conference.demo") }}</span>
        </button>

        <span class="ctrl-divider" aria-hidden="true"></span>

        <button
          type="button"
          class="ctrl"
          :title="$t('pages.conference.participants')"
          data-tour="conf-participants"
          @click="participantsModalIsVisible = true"
        >
          <span class="ctrl-icon">
            <i class="bi bi-people"></i>
            <span class="ctrl-badge muted">{{ streams.length }}</span>
          </span>
          <span class="ctrl-label">{{ $t("pages.conference.participants") }}</span>
        </button>

        <button
          type="button"
          class="ctrl"
          :title="$t('pages.conference.chat')"
          data-tour="conf-chat"
          @click="messagesModalIsVisible = true"
        >
          <span class="ctrl-icon">
            <i class="bi bi-chat-dots"></i>
            <span v-if="unReadMessages > 0" class="ctrl-badge">{{
              unReadMessages
            }}</span>
          </span>
          <span class="ctrl-label">{{ $t("pages.conference.chat") }}</span>
        </button>

        <button
          type="button"
          class="ctrl"
          :title="$t('pages.conference.board')"
          data-tour="conf-board"
          @click="drawingBoardModalIsVisible = true"
        >
          <span class="ctrl-icon"><i class="bi bi-easel2"></i></span>
          <span class="ctrl-label">{{ $t("pages.conference.board") }}</span>
        </button>

        <!-- Всегда видна: если материалов нет, в окне так и написано -->
        <button
          type="button"
          class="ctrl"
          :title="$t('materials.title')"
          data-tour="conf-materials"
          @click="materialsModalIsVisible = true"
        >
          <span class="ctrl-icon">
            <i class="bi bi-book"></i>
            <span v-if="conference.materials?.length" class="ctrl-badge muted">{{
              conference.materials.length
            }}</span>
          </span>
          <span class="ctrl-label">{{ $t("materials.title") }}</span>
        </button>

        <button
          type="button"
          v-if="tasks.length > 0 || schoolStore.isAiSchoolDomain"
          class="ctrl"
          :title="$t('pages.tasks.title')"
          data-tour="conf-tasks"
          @click="tasksModalIsVisible = true"
        >
          <span class="ctrl-icon">
            <i class="bi bi-pen"></i>
            <span v-if="tasksToComplete > 0" class="ctrl-badge">{{
              tasksToComplete
            }}</span>
          </span>
          <span class="ctrl-label">{{ $t("pages.tasks.title") }}</span>
        </button>

        <span class="ctrl-divider" aria-hidden="true"></span>

        <button
          type="button"
          class="ctrl danger"
          :title="$t('pages.conference.leave.title')"
          data-tour="conf-leave"
          @click="requestLeave()"
        >
          <span class="ctrl-icon"><i class="pi pi-sign-out"></i></span>
          <span class="ctrl-label">{{ $t("pages.conference.leave.short") }}</span>
        </button>
      </div>
    </div>

    <template v-if="authUser">
      <modal
        :show="participantsModalIsVisible"
        :onClose="() => (participantsModalIsVisible = false)"
        :className="'modal-lg'"
        :closeOnClickSelf="true"
      >
        <template v-slot:header_content>
          <h5>{{ $t("pages.conference.participants") }}</h5>
        </template>
        <template v-slot:body_content>
          <div class="flex flex-col gap-4">
            <!-- Сводка + поиск (поиск — когда участников много) -->
            <div class="participants-toolbar">
              <div class="flex flex-wrap items-center gap-2">
                <span class="lesson-badge live">
                  <span class="live-dot !w-2 !h-2" aria-hidden="true"></span>
                  {{ $t("online") }}: {{ streams.length }}
                </span>
                <span
                  v-if="offlineMembers.length > 0"
                  class="lesson-badge muted"
                >
                  {{ $t("offline") }}: {{ offlineMembers.length }}
                </span>
              </div>

              <label
                v-if="streams.length + offlineMembers.length > 6"
                class="participants-search"
              >
                <i class="pi pi-search" aria-hidden="true"></i>
                <input
                  v-model="participantsQuery"
                  type="search"
                  :placeholder="$t('pages.conference.participants_search')"
                  :aria-label="$t('pages.conference.participants_search')"
                />
              </label>
            </div>

            <!-- В сети: вы, учитель, затем остальные по алфавиту -->
            <ul
              v-if="filteredOnline.length"
              class="participant-list"
              :aria-label="$t('online')"
            >
              <li
                v-for="stream in filteredOnline"
                :key="stream.peer_id"
                class="participant-row"
                :class="{ speaking: stream.speaking, me: !stream.remote }"
              >
                <div class="learner-avatar participant-avatar">
                  <userAvatar
                    :padding="0.5"
                    :className="'w-10 h-10 text-sm'"
                    :user="stream.userInfo"
                  />
                  <span class="presence-dot online" aria-hidden="true"></span>
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span class="font-medium truncate"
                      >{{ stream.userInfo.last_name }}
                      {{ stream.userInfo.first_name }}</span
                    >
                    <span v-if="!stream.remote" class="role-chip me">{{
                      $t("pages.conference.you_badge")
                    }}</span>
                    <span
                      v-if="stream.user_id === conference.mentor_id"
                      class="role-chip mentor"
                      >{{ $t("mentor") }}</span
                    >
                  </div>

                  <!-- Что происходит с участником: говорит / выполняет задание / связь -->
                  <div class="participant-status">
                    <span v-if="stream.speaking" class="text-success">
                      <span class="speaking-bars" aria-hidden="true"
                        ><i></i><i></i><i></i
                      ></span>
                      {{ $t("pages.conference.speaking") }}
                    </span>
                    <span
                      v-else-if="isParticipantBusy(stream.user_id)"
                      class="text-amber-600 dark:text-amber-400"
                    >
                      <i class="bi bi-pen" aria-hidden="true"></i>
                      {{ $t("pages.tasks.in_process") }}
                    </span>
                    <span
                      v-else-if="stream.remote && peerQuality(stream)"
                      :title="$t('ping') + ': ' + peerQuality(stream).rtt + ' ' + $t('time.millisecond.short')"
                    >
                      <span
                        class="signal-bars"
                        :class="peerQuality(stream).quality"
                        aria-hidden="true"
                        ><i></i><i></i><i></i
                      ></span>
                      {{
                        $t(
                          "pages.conference.connection." +
                            peerQuality(stream).quality,
                        )
                      }}
                      · {{ peerQuality(stream).rtt }}
                      {{ $t("time.millisecond.short") }}
                    </span>
                    <span v-else>{{ $t("online") }}</span>
                  </div>
                </div>

                <!-- Микрофон и камера: выключенное — красным, чтобы сразу было видно -->
                <div class="flex items-center gap-1.5 shrink-0">
                  <span
                    class="device-pill"
                    :class="{ off: stream.isMuted }"
                    :title="
                      stream.isMuted
                        ? $t('pages.conference.mic_off')
                        : $t('pages.conference.mic_on')
                    "
                  >
                    <i
                      class="bi"
                      :class="stream.isMuted ? 'bi-mic-mute' : 'bi-mic'"
                      aria-hidden="true"
                    ></i>
                    <span class="sr-only">{{
                      stream.isMuted
                        ? $t("pages.conference.mic_off")
                        : $t("pages.conference.mic_on")
                    }}</span>
                  </span>
                  <span
                    class="device-pill"
                    :class="{ off: !stream.isStream }"
                    :title="
                      stream.isStream
                        ? $t('pages.conference.camera_on')
                        : $t('pages.conference.camera_off')
                    "
                  >
                    <i
                      class="bi"
                      :class="
                        stream.isStream
                          ? 'bi-camera-video'
                          : 'bi-camera-video-off'
                      "
                      aria-hidden="true"
                    ></i>
                    <span class="sr-only">{{
                      stream.isStream
                        ? $t("pages.conference.camera_on")
                        : $t("pages.conference.camera_off")
                    }}</span>
                  </span>
                </div>
              </li>
            </ul>

            <!-- Не в сети: приглушённо, отдельным блоком -->
            <div v-if="filteredOffline.length" class="flex flex-col gap-2">
              <p class="participants-section-title">
                {{ $t("offline") }}
              </p>
              <ul class="participant-list" :aria-label="$t('offline')">
                <li
                  v-for="member in filteredOffline"
                  :key="member.user_id"
                  class="participant-row offline"
                >
                  <div class="learner-avatar participant-avatar">
                    <userAvatar
                      :padding="0.5"
                      :className="'w-10 h-10 text-sm'"
                      :user="{
                        avatar: member.avatar,
                        first_name: member.first_name,
                        last_name: member.last_name,
                      }"
                    />
                    <span class="presence-dot" aria-hidden="true"></span>
                  </div>
                  <div class="min-w-0 flex-1">
                    <span class="font-medium truncate block"
                      >{{ member.last_name }} {{ member.first_name }}</span
                    >
                    <div class="participant-status">
                      {{ $t("pages.conference.not_joined") }}
                    </div>
                  </div>
                </li>
              </ul>
            </div>

            <emptyState
              v-if="
                participantsQuery &&
                !filteredOnline.length &&
                !filteredOffline.length
              "
              :text="$t('pages.conference.participants_not_found')"
              image="/images/calendar-search.svg"
            />
          </div>
        </template>
      </modal>

      <!-- Доска — на весь экран, без прокрутки окна -->
      <modal
        :show="drawingBoardModalIsVisible"
        :onClose="() => (drawingBoardModalIsVisible = false)"
        :className="'modal-full board-modal'"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content>
          <!-- Одна строка: название слева, управление учителя справа,
               на одной линии с крестиком -->
          <div class="board-header">
            <h5 class="board-header-title">
              <i class="bi bi-easel" aria-hidden="true"></i>
              {{ $t("pages.conference.board") }}
            </h5>

            <div v-if="canManageBoard" class="board-header-actions">
              <!-- Рисуют ли ученики: нажатие переключает режим -->
              <button
                type="button"
                class="board-header-btn board-access-pill"
                :class="{ open: boardRef?.learnersCanEdit }"
                :aria-pressed="Boolean(boardRef?.learnersCanEdit)"
                :disabled="!boardRef || boardRef.accessPending"
                :title="
                  boardRef?.learnersCanEdit
                    ? $t('board.access.disable')
                    : $t('board.access.enable')
                "
                @click="boardRef?.toggleLearnersAccess()"
              >
                <i
                  :class="boardRef?.learnersCanEdit ? 'bi bi-people-fill' : 'bi bi-lock-fill'"
                  aria-hidden="true"
                ></i>
                <span>{{
                  boardRef?.learnersCanEdit
                    ? $t("board.access.teacher_open")
                    : $t("board.access.teacher_locked")
                }}</span>
              </button>

              <!-- Открыть доску у всех учеников, кто не занят заданием -->
              <button
                type="button"
                class="btn btn-light board-header-btn"
                :class="{ loading: openingBoardForAll }"
                :disabled="openingBoardForAll"
                :title="$t('board.open_for_all.button')"
                @click="openBoardForLearners"
              >
                <i class="pi pi-users" aria-hidden="true"></i>
                <span>{{ $t("board.open_for_all.button") }}</span>
              </button>
            </div>
          </div>
        </template>
        <template v-slot:body_content>
          <drawingBoard
            ref="boardRef"
            :streams_length="streams.length"
            :active="drawingBoardModalIsVisible"
            :materials="conference?.materials || []"
            :canManage="canManageBoard"
          />
        </template>
      </modal>

      <!-- Чат: высота фиксирована, сообщения прокручиваются, поле ввода
           всегда внизу. На телефоне — на весь экран -->
      <modal
        :show="messagesModalIsVisible"
        :onClose="() => (messagesModalIsVisible = false)"
        :className="'modal-2xl chat-modal'"
        :closeOnClickSelf="true"
      >
        <template v-slot:header_content>
          <h5>
            {{ $t("pages.conference.chat") }}
            <span v-if="messages.length" class="text-inactive font-normal"
              >· {{ messages.length }}</span
            >
          </h5>
        </template>
        <template v-slot:body_content>
          <div class="chat-panel">
            <div
              ref="chatScrollRef"
              class="chat-scroll"
              role="log"
              aria-live="polite"
              @scroll="onChatScroll"
            >
              <emptyState
                v-if="!messages.length"
                class="m-auto"
                :text="$t('pages.conference.no_messages')"
                icon="bi bi-chat-dots"
              />

              <template
                v-for="row in chatRows"
                :key="row.m.id || row.m.client_id || row.index"
              >
                <div v-if="row.unreadDivider" class="chat-divider" data-unread>
                  <span>{{ $t("pages.conference.new_messages") }}</span>
                </div>

                <div
                  class="chat-row"
                  :class="{
                    mine: row.mine,
                    'group-start': row.groupStart,
                    'group-end': row.groupEnd,
                  }"
                >
                  <!-- Аватар — у последнего сообщения в группе -->
                  <div v-if="!row.mine" class="chat-avatar">
                    <userAvatar
                      v-if="row.groupEnd"
                      :padding="0.5"
                      :className="'w-8 h-8 text-[11px]'"
                      :user="{
                        last_name: row.m.userInfo?.last_name,
                        first_name: row.m.userInfo?.first_name,
                        avatar: row.m.userInfo?.avatar,
                      }"
                    />
                  </div>

                  <div class="chat-bubble" :class="{ pending: row.m.pending }">
                    <p
                      v-if="!row.mine && row.groupStart"
                      class="chat-author"
                      :class="'author-' + authorColor(row.m.user_id)"
                    >
                      {{ row.m.userInfo?.first_name }}
                      {{ row.m.userInfo?.last_name }}
                      <span
                        v-if="row.m.user_id === conference.mentor_id"
                        class="role-chip mentor"
                        >{{ $t("mentor") }}</span
                      >
                    </p>
                    <p class="chat-text">
                      <template
                        v-for="(part, partIndex) in messageParts(row.m.message)"
                        :key="partIndex"
                        ><a
                          v-if="partIndex % 2 === 1"
                          :href="part"
                          target="_blank"
                          rel="noopener noreferrer"
                          >{{ part }}</a
                        ><template v-else>{{ part }}</template></template
                      ><span class="chat-meta">
                        <i
                          v-if="row.m.pending"
                          class="pi pi-clock"
                          aria-hidden="true"
                        ></i>
                        {{ formatChatTime(row.m) }}
                      </span>
                    </p>
                  </div>
                </div>
              </template>
            </div>

            <!-- Листаете историю, а пришло новое — не утаскиваем вниз -->
            <button
              v-if="chatNewBelow > 0"
              type="button"
              class="chat-new-below"
              @click="scrollChatToBottom(true)"
            >
              <i class="pi pi-arrow-down" aria-hidden="true"></i>
              {{ $t("pages.conference.new_messages") }}
              <b>{{ chatNewBelow }}</b>
            </button>

            <!-- Enter — отправить, Shift+Enter — новая строка -->
            <form class="chat-composer" @submit.prevent="sendMessage">
              <textarea
                ref="chatInputRef"
                v-model="message"
                rows="1"
                :maxlength="CHAT_MAX_LENGTH"
                :placeholder="$t('pages.conference.message_placeholder')"
                :aria-label="$t('message')"
                :title="$t('pages.conference.message_hint')"
                enterkeyhint="send"
                @keydown.enter="onChatEnter"
                @input="autoGrowChatInput"
              ></textarea>
              <span
                v-if="message.length > CHAT_MAX_LENGTH - 200"
                class="chat-counter"
                >{{ CHAT_MAX_LENGTH - message.length }}</span
              >
              <button
                type="submit"
                class="chat-send"
                :disabled="!message.trim()"
                :title="$t('pages.conference.send')"
                :aria-label="$t('pages.conference.send')"
              >
                <i class="pi pi-send" aria-hidden="true"></i>
              </button>
            </form>
          </div>
        </template>
      </modal>

      <modal
        :show="materialsModalIsVisible"
        :showLoader="false"
        :onClose="() => (materialsModalIsVisible = false)"
        :className="'modal-2xl'"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content>
          <h5>
            {{ $t("materials.title") }}
            <span
              v-if="conference?.materials?.length"
              class="text-inactive font-normal"
              >· {{ conference.materials.length }}</span
            >
          </h5>
        </template>
        <template v-slot:body_content>
          <!-- Список материалов: превью/иконка по типу, учитель может сразу
               показать материал всем -->
          <ul v-if="conference?.materials?.length" class="material-list">
            <li
              v-for="material in conference.materials"
              :key="material.lesson_material_id"
            >
              <div class="material-row">
                <button
                  type="button"
                  class="material-row-main"
                  @click="openMaterial(material)"
                >
                  <span
                    class="material-thumb"
                    :class="'kind-' + materialKind(material)"
                  >
                    <img
                      v-if="materialKind(material) === 'image' && material.target"
                      v-skeleton="'1/1'"
                      :src="config.public.apiBase + '/media/get/' + material.target"
                      alt=""
                      loading="lazy"
                    />
                    <i
                      v-else
                      :class="material.file_icon || material.block_icon"
                      aria-hidden="true"
                    ></i>
                  </span>
                  <span class="flex-1 min-w-0 flex flex-col gap-0.5 text-left">
                    <span class="font-semibold leading-snug line-clamp-2">{{
                      material.annotation || materialTypeName(material)
                    }}</span>
                    <span class="text-xs text-inactive">{{
                      materialTypeName(material)
                    }}</span>
                  </span>
                  <i
                    class="pi pi-chevron-right text-inactive text-xs shrink-0"
                    aria-hidden="true"
                  ></i>
                </button>
                <button
                  v-if="isConferenceMentor"
                  type="button"
                  class="btn btn-sm btn-light shrink-0"
                  :title="$t('materials.display_title')"
                  @click="showMaterialNow(material)"
                >
                  <i class="pi pi-eye" aria-hidden="true"></i>
                  <span class="max-sm:hidden">{{ $t("materials.show_short") }}</span>
                </button>
              </div>
            </li>
          </ul>

          <emptyState
            v-else
            :text="$t('materials.no_materials')"
            :hint="$t('materials.no_materials_hint')"
            icon="bi bi-folder2-open"
          />
        </template>
      </modal>

      <modal
        :show="materialModalIsVisible"
        :onClose="() => closeMaterialModal(true)"
        :className="
          currentMaterial && currentMaterial.block_material_type_slug
            ? 'modal-full'
            : 'modal-lg'
        "
        :showLoader="false"
        :closeOnClickSelf="false"
      >
        <template v-if="currentMaterial" v-slot:header_content>
          <h5>{{ currentMaterial?.annotation }}</h5>
        </template>
        <template v-if="currentMaterial" v-slot:body_content>
          <div
            class="custom-grid"
            v-if="currentMaterial && currentMaterial?.lesson_material_id"
          >
            <div
              v-if="conference.mentor_id === authUser.user_id"
              class="col-span-12"
            >
              <div class="btn-wrap">
                <button type="button"
                  class="btn btn-outline-success"
                  :class="currentMaterial.is_show === true ? 'disabled' : ''"
                  @click="showMaterialForLearners()"
                  :title="
                    currentMaterial.is_show === true
                      ? $t('materials.displayed_title')
                      : $t('materials.display_title')
                  "
                >
                  <i class="pi pi-eye"></i>
                  {{
                    currentMaterial.is_show === true
                      ? $t("materials.displayed")
                      : $t("materials.display")
                  }}
                </button>
              </div>
            </div>
            <div class="col-span-12">
              <materialViewer
                :material="currentMaterial"
                :showChat="
                  currentMaterial && currentMaterial.block_material_type_slug
                    ? true
                    : false
                "
              />
            </div>
          </div>
        </template>
      </modal>

      <modal
        :show="tasksModalIsVisible"
        :showLoader="pendingTasks"
        :onClose="() => (tasksModalIsVisible = false)"
        :className="
          conference.mentor_id !== authUser.user_id && conference.is_member
            ? 'modal-6xl'
            : 'modal-2xl'
        "
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content>
          <h5>{{ $t("pages.tasks.title") }}</h5>
        </template>
        <template v-slot:body_content v-if="conference">
          <div class="custom-grid">
            <template v-if="tasks.length">
              <!-- Ученик: итоги по заданиям -->
              <div
                class="col-span-12 lg:col-span-4"
                v-if="!isConferenceMentor && conference.is_member"
              >
                <stickyBox>
                  <div class="tasks-summary">
                    <p class="mb-0 font-semibold leading-snug">
                      {{ conference.lesson_name || conference.topic }}
                    </p>

                    <div class="flex items-center gap-4">
                      <circleProgressBar
                        :progress="completedTasksPercent / tasks.length"
                        :className="'w-20 h-20 shrink-0'"
                        :textClass="'text-base'"
                      />
                      <div class="flex flex-col gap-1 min-w-0">
                        <span class="text-sm text-inactive">{{
                          $t("pages.tasks.average_result")
                        }}</span>
                        <b class="text-lg leading-tight">{{
                          $t("pages.tasks.completed_of", {
                            done: completedTasksCount,
                            total: tasks.length,
                          })
                        }}</b>
                      </div>
                    </div>

                    <div class="cover-card-progress !bg-gray-200 dark:!bg-slate-700">
                      <div
                        :style="{
                          width: (completedTasksCount / tasks.length) * 100 + '%',
                        }"
                      ></div>
                    </div>

                    <p
                      v-if="completedTasksCount === tasks.length"
                      class="mb-0 text-success font-medium flex items-center gap-1.5"
                    >
                      <i class="pi pi-check-circle" aria-hidden="true"></i>
                      {{ $t("pages.tasks.all_done") }}
                    </p>

                    <button
                      v-else-if="conference.lesson_type_slug === 'file_test'"
                      type="button"
                      class="btn btn-primary full"
                      @click="startTheTest()"
                    >
                      {{
                        completedTasksCount > 0
                          ? $t("pages.tasks.continue_the_test")
                          : $t("pages.tasks.start_the_test")
                      }}
                      <i class="pi pi-arrow-right" aria-hidden="true"></i>
                    </button>
                  </div>
                </stickyBox>
              </div>

              <div
                class="col-span-12 flex flex-col gap-3"
                :class="
                  !isConferenceMentor && conference.is_member
                    ? 'lg:col-span-8'
                    : ''
                "
              >
                <!-- Ментор: сколько заданий запущено и общие действия -->
                <div v-if="isConferenceMentor" class="tasks-toolbar">
                  <span v-if="showTaskStatus" class="text-sm text-inactive">{{
                    $t("pages.tasks.launched_of", {
                      done: launchedTasksCount,
                      total: tasks.length,
                    })
                  }}</span>

                  <div class="btn-wrap ml-auto">
                    <button
                      type="button"
                      v-if="conference.lesson_type_slug === 'file_test'"
                      class="btn"
                      :class="
                        testIsStarted
                          ? 'disabled btn-outline-success'
                          : 'btn-primary'
                      "
                      @click="startTheTest()"
                    >
                      <i
                        class="pi"
                        :class="testIsStarted ? 'pi-check' : 'pi-play'"
                        aria-hidden="true"
                      ></i>
                      {{
                        testIsStarted
                          ? $t("pages.tasks.test_is_started")
                          : $t("pages.tasks.start_the_test")
                      }}
                    </button>

                    <button
                      type="button"
                      v-if="schoolStore.isAiSchoolDomain"
                      class="btn btn-success"
                      @click="openSelectTasksModal()"
                    >
                      <i class="pi pi-plus" aria-hidden="true"></i>
                      {{ $t("pages.tasks.start_an_other_task") }}
                    </button>
                  </div>
                </div>

                <!-- Длинный список прокручивается сам: панель учителя и итоги
                     ученика остаются на месте -->
                <scrollFadeContainer
                  :maxHeight="tasksListMaxHeight"
                  :fadeSize="48"
                >
                <ul class="task-list">
                  <li v-for="taskItem in tasks" :key="taskItem.task_id">
                    <!-- Ментор: запуск и результаты учеников -->
                    <div
                      v-if="isConferenceMentor"
                      class="task-row"
                      :class="{ launched: taskItem.launched }"
                    >
                      <button
                        type="button"
                        class="task-row-main"
                        :title="$t('pages.tasks.learners_results')"
                        @click="openLearnersTasksModal(taskItem)"
                      >
                        <span class="task-icon" aria-hidden="true">
                          <i :class="taskItem.icon"></i>
                        </span>

                        <span
                          class="flex-1 min-w-0 flex flex-col gap-1 text-left"
                        >
                          <span class="font-semibold leading-snug">{{
                            taskItem.task_slug
                          }}</span>
                          <span class="text-xs text-inactive">{{
                            taskItem.task_type_name
                          }}</span>
                          <span v-if="showTaskStatus" class="lesson-badges">
                            <span
                              v-if="taskItem.launched"
                              class="lesson-badge live"
                            >
                              <span class="live-dot task-live-dot"></span>
                              {{ $t("pages.tasks.status.launched") }}
                            </span>
                            <span v-else class="lesson-badge text-inactive">
                              {{ $t("pages.tasks.status.not_launched") }}
                            </span>
                          </span>
                        </span>

                        <!-- Сколько учеников выполнило -->
                        <span
                          v-if="taskItem.learners && taskItem.learners.length"
                          class="task-completion"
                          :title="
                            $t('pages.tasks.learners_done', {
                              done: taskItem.completed_learners_tasks,
                              total: taskItem.learners.length,
                            })
                          "
                        >
                          <span
                            class="text-sm font-semibold"
                            :class="{
                              'text-success':
                                taskItem.completed_learners_tasks ===
                                taskItem.learners.length,
                            }"
                          >
                            <i class="pi pi-users text-xs text-inactive" aria-hidden="true"></i>
                            {{ taskItem.completed_learners_tasks }}/{{
                              taskItem.learners.length
                            }}
                          </span>
                          <span class="task-completion-bar">
                            <span
                              :style="{
                                width: learnersDonePercent(taskItem) + '%',
                              }"
                            ></span>
                          </span>
                        </span>

                        <i
                          class="pi pi-angle-right text-inactive shrink-0"
                          aria-hidden="true"
                        ></i>
                      </button>

                      <div v-if="canRunTasks" class="task-row-actions">
                        <button
                          type="button"
                          class="btn btn-sm text-nowrap"
                          :class="[
                            taskItem.launched
                              ? 'btn-light disabled'
                              : 'btn-success',
                            { loading: launchingTaskId === taskItem.task_id },
                          ]"
                          :disabled="
                            taskItem.launched || launchingTaskId !== null
                          "
                          @click="launchTask(taskItem)"
                        >
                          <i
                            class="pi"
                            :class="taskItem.launched ? 'pi-check' : 'pi-play'"
                            aria-hidden="true"
                          ></i>
                          {{
                            taskItem.launched
                              ? $t("pages.tasks.status.launched")
                              : $t("pages.tasks.run.learner_short")
                          }}
                        </button>

                        <button
                          type="button"
                          class="btn btn-light btn-sm"
                          :title="$t('pages.tasks.run.self_short')"
                          :aria-label="$t('pages.tasks.run.self_short')"
                          @click="openTask(taskItem)"
                        >
                          <i class="pi pi-play" aria-hidden="true"></i>
                          {{ $t('pages.tasks.run.self_short') }}
                        </button>
                      </div>
                    </div>

                    <!-- Ученик: открыть доступное задание или свой результат -->
                    <div
                      v-else
                      class="task-row"
                      :class="{
                        done: learnerTaskState(taskItem) === 'done',
                        locked: learnerTaskState(taskItem) === 'locked',
                        next: learnerTaskState(taskItem) === 'available',
                      }"
                    >
                      <button
                        type="button"
                        class="task-row-main"
                        :disabled="learnerTaskState(taskItem) === 'locked'"
                        :title="
                          learnerTaskState(taskItem) === 'locked'
                            ? $t('pages.tasks.is_unavailable')
                            : ''
                        "
                        @click="onLearnerTaskClick(taskItem)"
                      >
                        <span class="task-icon" aria-hidden="true">
                          <i :class="taskItem.icon"></i>
                        </span>

                        <span
                          class="flex-1 min-w-0 flex flex-col gap-1 text-left"
                        >
                          <span class="font-semibold leading-snug">{{
                            taskItem.task_slug
                          }}</span>
                          <span class="text-xs text-inactive">{{
                            taskItem.task_type_name
                          }}</span>
                          <span v-if="showTaskStatus" class="lesson-badges">
                            <span
                              v-if="learnerTaskState(taskItem) === 'done'"
                              class="lesson-badge success"
                            >
                              <i class="pi pi-check" aria-hidden="true"></i>
                              {{ $t("pages.tasks.status.completed") }}
                            </span>
                            <span
                              v-else-if="learnerTaskState(taskItem) === 'review'"
                              class="lesson-badge warning"
                            >
                              <i class="pi pi-clock" aria-hidden="true"></i>
                              {{ $t("pages.tasks.status.reviewing") }}
                            </span>
                            <span
                              v-else-if="
                                learnerTaskState(taskItem) === 'available'
                              "
                              class="lesson-badge primary"
                            >
                              {{ $t("pages.tasks.status.available") }}
                            </span>
                            <span v-else class="lesson-badge text-inactive">
                              <i class="pi pi-lock" aria-hidden="true"></i>
                              {{ $t("pages.tasks.status.locked") }}
                            </span>
                          </span>
                        </span>

                        <circleProgressBar
                          v-if="learnerTaskState(taskItem) === 'done'"
                          :progress="taskItem.task_result.percentage"
                          :className="'w-11 h-11 shrink-0'"
                          :textClass="'text-[10px]'"
                        />
                        <span
                          v-else-if="learnerTaskState(taskItem) === 'available'"
                          class="btn btn-sm btn-primary pointer-events-none shrink-0"
                          aria-hidden="true"
                        >
                          {{ $t("start") }}
                          <i class="pi pi-arrow-right"></i>
                        </span>
                        <span
                          v-else-if="learnerTaskState(taskItem) === 'review'"
                          class="text-sm text-inactive shrink-0"
                          aria-hidden="true"
                        >
                          {{ $t("result") }}
                          <i class="pi pi-angle-right"></i>
                        </span>
                      </button>
                    </div>
                  </li>
                </ul>
                </scrollFadeContainer>
              </div>
            </template>

            <div v-else class="col-span-12">
              <emptyState
                :text="
                  isConferenceMentor
                    ? $t('pages.tasks.not_started.mentor')
                    : $t('pages.tasks.not_started.learner')
                "
                icon="bi bi-pen"
              >
                <button
                  type="button"
                  v-if="isConferenceMentor"
                  class="btn btn-success"
                  @click="openSelectTasksModal()"
                >
                  <i class="pi pi-play" aria-hidden="true"></i>
                  {{ $t("pages.tasks.select_a_task") }}
                </button>
              </emptyState>
            </div>
          </div>
        </template>
      </modal>

      <modal
        :show="taskModalIsVisible"
        :onClose="() => closeTaskModal()"
        :className="taskModalClass + ' min-h-0'"
        :showLoader="pendingTaskModal"
        :showPendingText="true"
        :loaderOpacityFull="true"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content>
          <h5>{{ task ? task.task_slug : $t("pages.tasks.adding_a_task") }}</h5>
        </template>
        <template v-slot:body_content>
          <taskSkeleton v-if="taskBooting" />
          <component
            :is="currentTaskModal"
            v-bind="taskModalProps"
            @vue:mounted="handleTaskMounted"
          />
        </template>
      </modal>

      <modal
        :show="taskResultModalIsVisible"
        :onClose="() => closeTaskResultModal()"
        :className="'modal-xl'"
        :showLoader="false"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content v-if="task">
          <h5>{{ task.task_slug }}</h5>
        </template>
        <template
          v-slot:body_content
          v-if="task && task.task_result && task.task_result.answers"
        >
          <taskResultChart :taskResult="task.task_result" />
        </template>
      </modal>

      <modal
        :show="learnersTasksModalIsVisible"
        :onClose="() => closeLearnersTasksModal()"
        :className="'modal-2xl'"
        :showLoader="pendingLearnersTasksResult"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content v-if="task">
          <h5>{{ task.task_slug }}</h5>
        </template>
        <template v-slot:body_content v-if="task">
          <div class="flex flex-col gap-4">
            <!-- Задание: статус, сколько учеников выполнило, действия -->
            <div class="tasks-summary !gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span
                  class="task-icon"
                  :class="{ launched: task.launched }"
                  aria-hidden="true"
                >
                  <i :class="task.icon"></i>
                </span>
                <span class="flex-1 min-w-0 flex flex-col gap-1">
                  <span class="text-xs text-inactive">{{
                    task.task_type_name
                  }}</span>
                  <span v-if="showTaskStatus" class="lesson-badges">
                    <span v-if="task.launched" class="lesson-badge live">
                      <span class="live-dot task-live-dot"></span>
                      {{ $t("pages.tasks.status.launched") }}
                    </span>
                    <span v-else class="lesson-badge text-inactive">
                      {{ $t("pages.tasks.status.not_launched") }}
                    </span>
                  </span>
                </span>
              </div>

              <div v-if="task.learners && task.learners.length" class="flex flex-col gap-1.5">
                <span class="text-sm">{{
                  $t("pages.tasks.learners_done", {
                    done: task.completed_learners_tasks,
                    total: task.learners.length,
                  })
                }}</span>
                <div class="cover-card-progress !bg-gray-200 dark:!bg-slate-700">
                  <div :style="{ width: learnersDonePercent(task) + '%' }"></div>
                </div>
              </div>

              <div v-if="canRunTasks" class="btn-wrap">
                <button
                  type="button"
                  class="btn"
                  :class="[
                    task.launched ? 'btn-light disabled' : 'btn-success',
                    { loading: launchingTaskId === task.task_id },
                  ]"
                  :disabled="task.launched || launchingTaskId !== null"
                  @click="launchTask(task)"
                >
                  <i
                    class="pi"
                    :class="task.launched ? 'pi-check' : 'pi-play'"
                    aria-hidden="true"
                  ></i>
                  {{
                    task.launched
                      ? $t("pages.tasks.launched.learner")
                      : $t("pages.tasks.run.learner")
                  }}
                </button>

                <button
                  type="button"
                  v-if="isConferenceMentor"
                  class="btn btn-light"
                  @click="openTask(task)"
                >
                  <i class="pi pi-user" aria-hidden="true"></i>
                  {{ $t("pages.tasks.run.self_short") }}
                </button>
              </div>
            </div>

            <!-- Ученики -->
            <ul
              v-if="task.learners && task.learners.length"
              class="task-list"
            >
              <li v-for="learner in task.learners" :key="learner.user_id">
                <div
                  class="task-row"
                  :class="{
                    done: learnerProgressState(learner, task) === 'done',
                  }"
                >
                  <button
                    type="button"
                    class="task-row-main"
                    :disabled="learnerProgressState(learner, task) !== 'done'"
                    :title="
                      learnerProgressState(learner, task) === 'done'
                        ? $t('pages.tasks.show_learner_task_result')
                        : $t('pages.tasks.you_can_see_the_result')
                    "
                    @click="openLearnerTaskResultModal(learner)"
                  >
                    <span class="learner-avatar">
                      <userAvatar
                        :padding="0.5"
                        :className="'w-10 h-10 text-sm'"
                        :user="learner"
                      />
                      <span
                        class="presence-dot"
                        :class="{ online: isLearnerOnline(learner) }"
                        :title="
                          isLearnerOnline(learner) ? $t('online') : $t('offline')
                        "
                      ></span>
                    </span>

                    <span class="flex-1 min-w-0 flex flex-col gap-1 text-left">
                      <span class="font-semibold leading-snug truncate"
                        >{{ learner.last_name }} {{ learner.first_name }}</span
                      >
                      <span class="lesson-badges">
                        <span
                          v-if="learnerProgressState(learner, task) === 'done'"
                          class="lesson-badge success"
                        >
                          <i class="pi pi-check" aria-hidden="true"></i>
                          {{ $t("pages.tasks.status.completed") }}
                        </span>
                        <span
                          v-else-if="
                            learnerProgressState(learner, task) === 'in_process'
                          "
                          class="lesson-badge warning"
                        >
                          <span class="live-dot task-live-dot"></span>
                          {{ $t("pages.tasks.status.in_process") }}
                        </span>
                        <span v-else class="lesson-badge text-inactive">
                          {{ $t("pages.tasks.status.not_started") }}
                        </span>
                      </span>
                    </span>

                    <circleProgressBar
                      v-if="learnerProgressState(learner, task) === 'done'"
                      :progress="learner.task_result.percentage"
                      :className="'w-11 h-11 shrink-0'"
                      :textClass="'text-[10px]'"
                    />
                  </button>
                </div>
              </li>
            </ul>

            <emptyState
              v-else
              :text="$t('pages.tasks.not_completed.learner')"
              icon="bi bi-people"
            />
          </div>
        </template>
      </modal>

      <modal
        :show="learnerTaskResultModalIsVisible"
        :onClose="() => closeLearnerTaskResultModal()"
        :className="'modal-xl'"
        :showLoader="false"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content v-if="currentLearner && task">
          <h5>{{ task.task_slug }}</h5>
        </template>
        <template
          v-slot:body_content
          v-if="
            currentLearner &&
            currentLearner.task_result &&
            currentLearner.task_result.answers
          "
        >
          <taskResultChart :taskResult="currentLearner.task_result">
            <template v-slot:header_content>
              <div class="col-span-12">
                <div class="flex gap-x-2 items-center mb-3">
                  <userAvatar
                    :padding="0.5"
                    :className="'w-9 h-9'"
                    :user="{
                      last_name: currentLearner.last_name,
                      first_name: currentLearner.first_name,
                      avatar: currentLearner.avatar,
                    }"
                  />
                  <div>
                    <p class="text-inactive text-xs mb-0">
                      {{ $t("learner") }}:
                    </p>
                    <p class="font-medium mb-0">
                      {{ currentLearner.last_name }}
                      {{ currentLearner.first_name }}
                    </p>
                  </div>
                </div>
                <hr />
              </div>
            </template>
          </taskResultChart>
        </template>
      </modal>

      <modal
        :show="leaveModalIsVisible"
        :onClose="() => cancelLeave()"
        :className="'modal-lg'"
        :showLoader="false"
        :closeOnClickSelf="true"
      >
        <template v-slot:header_content>
          <h5>{{ $t("pages.conference.leave.title") }}</h5>
        </template>
        <template v-slot:body_content>
          <p>{{ $t("pages.conference.leave.confirm") }}</p>
          <div class="btn-wrap justify-end mt-8">
            <button type="button" @click="proceedLeave()" class="btn btn-danger">
              <i class="pi pi-sign-out"></i>
              {{ $t("pages.conference.leave.yes") }}
            </button>
            <button type="button" @click="cancelLeave()" class="btn btn-light">
              <i class="pi pi-sign-in"></i>
              {{ $t("pages.conference.leave.no") }}
            </button>
          </div>
        </template>
      </modal>

      <modal
        :show="selectTasksModalIsVisible"
        :onClose="() => closeSelectTasksModal(true)"
        :className="tasksSelectionModalClass"
        :showLoader="pendingTasksSelection"
        :closeOnClickSelf="false"
      >
        <template v-slot:header_content>
          <h5>{{ $t("pages.tasks.select_a_task_alt") }}</h5>
        </template>
        <template v-slot:body_content>
          <div v-if="levels.length" class="custom-grid">
            <div class="col-span-12">
              <ul class="breadcrumb">
                <li>
                  <button type="button"
                    @click="goToLevels()"
                    :class="
                      activeLevel || activeSection || activeLesson
                        ? ''
                        : 'inactive'
                    "
                  >
                    <span>{{ $t("pages.courses.title") }}</span>
                  </button>
                </li>
                <li v-if="activeLevel">
                  <button type="button"
                    @click="goToSections()"
                    :class="!activeSection ? 'inactive' : ''"
                  >
                    <span>{{ activeLevel.level_name }}</span>
                  </button>
                </li>
                <li v-if="activeSection">
                  <button type="button"
                    @click="goToLessons()"
                    :class="!activeLesson ? 'inactive' : ''"
                  >
                    <span>{{ activeSection.section_name }}</span>
                  </button>
                </li>
                <li v-if="activeLesson">
                  <span>{{ activeLesson.lesson_name }}</span>
                </li>
              </ul>
            </div>
            <div class="col-span-12">
              <div class="custom-grid">
                <template v-if="activeLesson">
                  <div class="col-span-12">
                    <button type="button" class="btn btn-light" @click="goToLessons()">
                      <i class="pi pi-arrow-left"></i>
                      {{ $t("back") }}
                    </button>
                  </div>

                  <div class="col-span-12">
                    <h3 class="mb-2">{{ activeLesson.lesson_name }}</h3>
                    <div class="flex flex-wrap gap-1 mb-1">
                      <span> {{ $t("pages.tasks.count") }}: </span>
                      <b>{{ activeLesson.tasks.length }}</b>
                    </div>
                  </div>

                  <div class="col-span-12">
                    <ul class="task-list">
                      <li
                        v-for="taskItem in activeLesson.tasks"
                        :key="taskItem.task_id"
                      >
                        <div
                          class="task-row"
                          :class="{
                            done: tasks.some(
                              (t) => t.task_id === taskItem.task_id,
                            ),
                          }"
                        >
                          <div class="task-row-main">
                            <span class="task-icon" aria-hidden="true">
                              <i :class="taskItem.icon"></i>
                            </span>
                            <span
                              class="flex-1 min-w-0 flex flex-col gap-0.5 text-left"
                            >
                              <span class="font-semibold leading-snug">{{
                                taskItem.task_slug
                              }}</span>
                              <span class="text-xs text-inactive">{{
                                taskItem.task_type_name
                              }}</span>
                            </span>
                          </div>

                          <div class="task-row-actions">
                            <span
                              v-if="
                                tasks.some((t) => t.task_id === taskItem.task_id)
                              "
                              class="lesson-badge live"
                            >
                              <span class="live-dot task-live-dot"></span>
                              {{ $t("pages.tasks.status.launched") }}
                            </span>
                            <button
                              v-else
                              type="button"
                              class="btn btn-sm btn-success text-nowrap"
                              :class="{
                                loading: launchingTaskId === taskItem.task_id,
                              }"
                              :disabled="launchingTaskId !== null"
                              @click="launchTask(taskItem)"
                            >
                              <i class="pi pi-play" aria-hidden="true"></i>
                              {{ $t("pages.tasks.run.learner") }}
                            </button>

                            <button
                              type="button"
                              v-if="isConferenceMentor"
                              class="btn btn-sm btn-light text-nowrap"
                              @click="openTask(taskItem)"
                            >
                              <i class="pi pi-user" aria-hidden="true"></i>
                              {{ $t("pages.tasks.run.self_short") }}
                            </button>
                          </div>
                        </div>
                      </li>
                    </ul>
                  </div>
                </template>
                <template v-else-if="activeSection">
                  <div class="col-span-12">
                    <button type="button" class="btn btn-light" @click="goToSections()">
                      <i class="pi pi-arrow-left"></i>
                      {{ $t("back") }}
                    </button>
                  </div>
                  <div class="col-span-12">
                    <ol v-if="activeSection.lessons.length" class="lesson-path">
                      <li
                        v-for="(lesson, lessonIndex) in activeSection.lessons"
                        :key="lessonIndex"
                      >
                        <button
                          type="button"
                          class="lesson-row"
                          :class="{ locked: !lesson.tasks.length }"
                          :disabled="!lesson.tasks.length"
                          :title="
                            lesson.tasks.length
                              ? ''
                              : $t('pages.tasks.lesson_has_no_tasks')
                          "
                          @click="selectLesson(lesson)"
                        >
                          <span class="unit-num" aria-hidden="true">{{
                            lessonIndex + 1
                          }}</span>

                          <div class="flex-1 min-w-0 flex flex-col gap-1 text-left">
                            <span class="font-semibold leading-snug">{{
                              lesson.lesson_name
                            }}</span>
                            <span class="lesson-meta !gap-x-3">
                              <span v-if="lesson.lesson_type_name">
                                <i class="pi pi-tag" aria-hidden="true"></i>
                                {{ lesson.lesson_type_name }}
                              </span>
                              <span v-if="lesson.tasks.length">
                                <i class="pi pi-pencil" aria-hidden="true"></i>
                                {{ $t("pages.tasks.tasks_count") }}:
                                {{ lesson.tasks.length }}
                              </span>
                            </span>
                          </div>

                          <i
                            v-if="lesson.tasks.length"
                            class="pi pi-chevron-right text-inactive"
                            aria-hidden="true"
                          ></i>
                          <!-- Почему урок не открывается — видно сразу, без наведения.
                               Вне приглушаемого блока (.lesson-row.locked > div) -->
                          <span v-else class="lesson-badge text-inactive shrink-0">
                            <i class="pi pi-info-circle" aria-hidden="true"></i>
                            {{ $t("pages.tasks.no_tasks_short") }}
                          </span>
                        </button>
                      </li>
                    </ol>

                    <emptyState
                      v-else
                      :text="$t('pages.lessons.there_is_no_lessons_alt')"
                      icon="bi bi-inbox"
                    />
                  </div>
                </template>
                <template v-else-if="activeLevel">
                  <div class="col-span-12">
                    <button type="button" class="btn btn-light" @click="goToLevels()">
                      <i class="pi pi-arrow-left"></i>
                      {{ $t("back") }}
                    </button>
                  </div>
                  <div class="col-span-12">
                    <div
                      v-if="activeLevel.sections.length"
                      class="grid lg:grid-cols-2 gap-3"
                    >
                      <button
                        v-for="(section, sectionIndex) in activeLevel.sections"
                        :key="sectionIndex"
                        type="button"
                        class="unit-card text-left"
                        :class="{ empty: !section.lessons.length }"
                        @click="selectSection(section)"
                      >
                        <span class="unit-num" aria-hidden="true">{{
                          sectionIndex + 1
                        }}</span>

                        <div class="flex-1 min-w-0 flex flex-col gap-1.5">
                          <h5 class="mb-0 leading-snug">
                            {{ section.section_name }}
                          </h5>
                          <span
                            v-if="section.lessons.length"
                            class="text-sm text-inactive"
                          >
                            <i class="pi pi-book text-xs" aria-hidden="true"></i>
                            {{ $t("pages.lessons.lessons_count") }}:
                            <b class="text-active">{{ section.lessons.length }}</b>
                          </span>
                          <span v-else class="text-sm text-inactive">{{
                            $t("pages.lessons.there_is_no_lessons")
                          }}</span>
                        </div>

                        <i
                          class="pi pi-chevron-right text-inactive"
                          aria-hidden="true"
                        ></i>
                      </button>
                    </div>

                    <emptyState
                      v-else
                      :text="$t('pages.courses.not_sections')"
                      icon="bi bi-inbox"
                    />
                  </div>
                </template>
                <template v-else>
                  <div
                    v-for="(level, levelIndex) in levels"
                    :key="levelIndex"
                    class="col-span-12 md:col-span-4"
                  >
                    <button type="button" class="block w-full text-left" @click="selectLevel(level)">
                      <levelCard :level="level" :showProgressBar="false" />
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </template>
      </modal>
    </template>
  </div>
  <!-- Запрос доступа к камере и микрофону -->
  <div v-else class="col-span-12">
    <div class="card conf-state">
      <div class="conf-state-icon pulse">
        <i class="bi bi-camera-video"></i>
      </div>
      <p class="mb-0 font-medium">
        {{ $t("pages.conference.messages.requesting_access") }}
      </p>
      <div class="overlay-loading-circle sm"></div>
    </div>
  </div>
</template>

<script setup>
import { useCrumbLabels } from "~/composables/useCrumbLabels";
import { useRoute, useRouter, onBeforeRouteLeave } from "nuxt/app";
import {
  ref,
  onMounted,
  onBeforeUnmount,
  provide,
  shallowRef,
} from "vue";
import { debounceHandler } from "~/utils/debounceHandler.js";
import { startNetworkMonitoring } from "~/composables/usePeerStats.js";
import { useToast } from "vue-toastification";
import { useNotify, notifyClasses } from "~/composables/useNotify";
import Peer from "peerjs";
import { useRuntimeConfig } from "nuxt/app";
import SelfieSegmentationPkg from "@mediapipe/selfie_segmentation";
import gridMode from "~/components/conference/modes/gridMode.vue";
import sliderMode from "~/components/conference/modes/sliderMode.vue";
import drawingBoard from "~/components/conference/drawingBoard.vue";
import countBadge from "~/components/ui/countBadge.vue";
import modal from "~/components/ui/modal.vue";
import scrollFadeContainer from "~/components/ui/scrollFadeContainer.vue";

// Высота списка заданий в окне: ~55% экрана, но не меньше 280 и не больше 560
const tasksListMaxHeight = ref(480);
const updateTasksListHeight = () => {
  tasksListMaxHeight.value = Math.round(
    Math.min(560, Math.max(280, window.innerHeight * 0.55)),
  );
};
onMounted(() => {
  updateTasksListHeight();
  window.addEventListener("resize", updateTasksListHeight);
});
onBeforeUnmount(() => {
  window.removeEventListener("resize", updateTasksListHeight);
});
import emptyState from "~/components/ui/emptyState.vue";
import userAvatar from "~/components/ui/userAvatar.vue";
import countdownTimer from "~/components/ui/countdownTimer.vue";
import taskResultChart from "~/components/lesson/components/tasks/taskResultChart.vue";
import circleProgressBar from "~/components/ui/circleProgressBar.vue";
import materialViewer from "~/components/lesson/components/materialViewer.vue";
import stickyBox from "~/components/ui/stickyBox.vue";
import dropdownMenu from "~/components/ui/dropdownMenu.vue";
import alert from "~/components/ui/alert.vue";
import { useOnboarding } from "~/composables/useOnboarding";
import levelCard from "~/components/levels/levelCard.vue";

const { setCrumbLabels } = useCrumbLabels();

const router = useRouter();
const route = useRoute();
const pendingRoute = ref(null);
const conference_id = route.params.id;
const pageTitle = ref("");

const { t } = useI18n();
const config = useRuntimeConfig();
const toast = useToast();

// Тост в стиле приложения. type: "success" | "info" | "warning" | "danger".
// Общий хелпер не дублирует одинаковые тосты, пока предыдущий на экране.
const baseNotify = useNotify();
const notify = (type, message, timeout = 10000) =>
  baseNotify(type, message, { timeout });

// --- Тосты о проблемах со связью без спама ---
const TOAST_COOLDOWN_MS = 30000; // один и тот же тост — не чаще раза в 30 сек.
const ICE_TOAST_DELAY_MS = 3000; // короткие "disconnected" обычно проходят сами
const toastShownAt = {}; // ключ тоста -> время последнего показа

// Один и тот же тост (по ключу) — не чаще раза в cooldown мс
const showToastOnce = (
  key,
  type,
  message,
  timeout,
  cooldown = TOAST_COOLDOWN_MS,
) => {
  const now = Date.now();
  if (toastShownAt[key] && now - toastShownAt[key] < cooldown) return;
  toastShownAt[key] = now;
  notify(type, message, timeout);
};

// Кому показывать тосты о связи с собеседником: учитель видит проблемы любого
// ученика, ученики — только проблемы учителя (про других учеников им знать не нужно).
const shouldNotifyAboutPeer = (peerUserId) => {
  const mentorId = conference.value?.mentor_id;
  return authUser.value.user_id === mentorId || peerUserId === mentorId;
};

// Проблемы со связью у собеседника: показываем, только если соединение
// не восстановилось за ICE_TOAST_DELAY_MS. Во время нашего собственного
// переподключения молчим — уже показан тост "у вас проблемы со связью".
const notifyPeerConnectionIssue = (pc, peerId, name, peerUserId) => {
  if (!shouldNotifyAboutPeer(peerUserId)) return;

  setTimeout(() => {
    if (isReconnecting || isExplicitlyClosed) return;
    const state = pc.iceConnectionState;
    if (state !== "disconnected" && state !== "failed") return; // восстановилось

    if (state === "disconnected") {
      showToastOnce(
        `peer-network:${peerId}`,
        "warning",
        t("errors.server.other_user_network_error", { name }),
        5000,
      );
    }
  }, ICE_TOAST_DELAY_MS);
};

const notifyPeerDisconnected = (peerId, name, peerUserId) => {
  if (!shouldNotifyAboutPeer(peerUserId)) return;
  if (isReconnecting || isExplicitlyClosed) return;
  showToastOnce(
    `peer-disconnect:${peerId}`,
    "danger",
    t("errors.server.other_user_disconnect", { name }),
    10000,
  );
};
const { $axiosPlugin, $socketPlugin } = useNuxtApp();
const schoolStore = useSchoolStore();
const authUser = useSanctumUser();
const { refreshIdentity } = useSanctumAuth();
const { SelfieSegmentation } = SelfieSegmentationPkg;

const authUserInfo = {
  first_name: authUser.value.first_name,
  last_name: authUser.value.last_name,
  avatar: authUser.avatar,
};

let myPeer;
const peers = {};
let pingIntervalId = null;

let peerOpenedOnce = false;
let pendingRejoin = false;
let isRejoining = false;
const recallTimers = {};
const recallAttempts = {};
const MAX_RECALL_ATTEMPTS = 5;
let peerReconnectTimer = null;
let peerReconnectAttempts = 0;
let isReconnecting = false;
let hasJoinedRoom = false;
let lastPeerOpenAt = 0;
let healthCheckInProgress = false;
let healthCheckDebounce = null;

const conference = ref(null);

const confModes = [
  {
    name: "grid",
    icon: "bi bi-grid-3x2",
  },
  {
    name: "slider",
    icon: "bi bi-diagram-3",
  },
];

const confMode = ref(authUser.value.conf_mode);
const bgMode = ref(authUser.value.conf_bg_mode);
const isBgImageLoaded = ref(false);
const isVideoReflected = ref(authUser.value.video_reflected);

const effects = [
  {
    name: "none",
    icon: "bi bi-ban",
  },
  {
    name: "blur",
    icon: "bi bi-person-lines-fill",
  },
  {
    name: "image",
    icon: "bi bi-image",
    images: [
      "bubbles",
      "cafe",
      "city",
      "clouds",
      "night",
      "office",
      "palms",
      "retro",
      "sakura",
      "library",
      "cabinet",
      "flat",
    ],
  },
];

const currentBgImage = ref(authUser.value.conf_bg_image);

const onBgImageLoad = () => {
  isBgImageLoaded.value = true;
};

const rawVideoRef = ref(null);
const canvasRef = ref(null);
const bgImageRef = ref(null);

const localStream = ref(null);

// Инструкция по конференции: сама при первом входе (когда появилась панель
// кнопок), потом — по кнопке «?» в шапке
const { startTourHere, autoStartTour } = useOnboarding();
let tourTimer = null;
watch(
  () => !!localStream.value && !!authUser.value,
  (ready) => {
    clearTimeout(tourTimer);
    // Пауза — чтобы появились кнопки, зависящие от загрузки (задания)
    if (ready) tourTimer = setTimeout(() => autoStartTour("conference"), 1500);
  },
);
onBeforeUnmount(() => clearTimeout(tourTimer));
const myStream = ref(null);
const rawStream = ref(null);
const screenStream = ref(null);
const streams = ref([]);

let isExplicitlyClosed = false;
let selfieSegmentation = null;
let animationFrameId = null;
let canvasStream = null;

const microphones = ref([]);
const selectedMicrophoneId = ref(null);

const offlineMembers = computed(() => {
  if (!conference.value) return [];
  const onlineIds = new Set(streams.value.map((s) => s.user_id));
  return conference.value.members.filter((m) => !onlineIds.has(m.user_id));
});

// ===== Окно «Участники» =====
const participantsQuery = ref("");

const fullName = (u) =>
  `${u?.last_name || ""} ${u?.first_name || ""}`.trim();

const matchesQuery = (u) => {
  const q = participantsQuery.value.trim().toLowerCase();
  return !q || fullName(u).toLowerCase().includes(q);
};

// Порядок стабильный (не прыгает, когда кто-то заговорил):
// вы → учитель → остальные по алфавиту
const filteredOnline = computed(() => {
  const mentorId = conference.value?.mentor_id;
  const rank = (s) => (!s.remote ? 0 : s.user_id === mentorId ? 1 : 2);

  return streams.value
    .filter((s) => matchesQuery(s.userInfo))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        fullName(a.userInfo).localeCompare(fullName(b.userInfo)),
    );
});

const filteredOffline = computed(() =>
  offlineMembers.value
    .filter(matchesQuery)
    .sort((a, b) => fullName(a).localeCompare(fullName(b))),
);

const isParticipantBusy = (userId) =>
  busyLearners.value.some((l) => l.userId === userId);

// Качество связи удалённого участника (обновляется раз в 2 секунды)
const peerQuality = (stream) => peersStats[stream.peer_id] || null;

const errorMessage = ref(null);
const pendingConference = ref(null);
const endedConference = ref(null);
const isMuted = ref(false);
const isStream = ref(false);
// Есть ли в локальном потоке видеотрек (false — вошли только со звуком)
const hasCamera = ref(true);
const isScreenSharing = ref(false);
const peersStats = reactive({});
const activeMonitors = new Map();

const message = ref("");
const messages = ref([]);
const unReadMessages = ref(0);


const leaveModalIsVisible = ref(false);
const participantsModalIsVisible = ref(false);
// Поиск по участникам сбрасываем при закрытии окна
watch(participantsModalIsVisible, (visible) => {
  if (!visible) participantsQuery.value = "";
});
const drawingBoardModalIsVisible = ref(false);
const messagesModalIsVisible = ref(false);
const chatScrollRef = ref(null);

// ===== Окно чата =====
const CHAT_MAX_LENGTH = 2000;
const CHAT_GROUP_GAP = 3 * 60 * 1000; // подряд от одного автора — одна группа
const chatInputRef = ref(null);
const chatAtBottom = ref(true);
const chatNewBelow = ref(0); // пришло, пока листали историю
const firstUnreadIndex = ref(-1); // где поставить «Новые сообщения»

const isMineMessage = (m) => m.user_id === authUser.value?.user_id;

const sameGroup = (a, b) =>
  Boolean(a && b) &&
  a.user_id === b.user_id &&
  Math.abs((b.sent_at || 0) - (a.sent_at || 0)) <= CHAT_GROUP_GAP;

const chatRows = computed(() =>
  messages.value.map((m, index) => {
    const prev = messages.value[index - 1];
    const next = messages.value[index + 1];
    const divider = index === firstUnreadIndex.value;
    return {
      m,
      index,
      mine: isMineMessage(m),
      unreadDivider: divider,
      groupStart: divider || !sameGroup(prev, m),
      groupEnd: index + 1 === firstUnreadIndex.value || !sameGroup(m, next),
    };
  }),
);

// Цвет имени автора — стабильный для каждого человека
const authorColor = (userId) => Math.abs(Number(userId) || 0) % 6;

// Ссылки в тексте — кликабельные (без v-html: нечётные части — ссылки)
const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/;
const messageParts = (text) => String(text || "").split(URL_PATTERN);

const scrollChatToBottom = (smooth = false) => {
  nextTick(() => {
    const el = chatScrollRef.value;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    chatNewBelow.value = 0;
  });
};

const onChatScroll = () => {
  const el = chatScrollRef.value;
  if (!el) return;
  chatAtBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  if (chatAtBottom.value) chatNewBelow.value = 0;
};

// Новое сообщение: своё или когда и так внизу — прокручиваем; листаете
// историю — не дёргаем, показываем «↓ Новые сообщения»
watch(
  () => messages.value.length,
  (length, prevLength) => {
    if (!messagesModalIsVisible.value) return;
    const added = length - (prevLength || 0);
    if (added <= 0) return;
    const last = messages.value[length - 1];
    if (chatAtBottom.value || (last && isMineMessage(last)) || added > 5) {
      scrollChatToBottom();
    } else {
      chatNewBelow.value += added;
    }
  },
);

// Открыли чат: сбрасываем непрочитанные (раньше счётчик только рос),
// ставим разделитель и прокручиваем к первому новому (или вниз)
watch(messagesModalIsVisible, (visible) => {
  if (!visible) return;
  const unread = unReadMessages.value;
  firstUnreadIndex.value = unread > 0 ? messages.value.length - unread : -1;
  unReadMessages.value = 0;
  chatNewBelow.value = 0;

  nextTick(() => {
    const el = chatScrollRef.value;
    const divider = el?.querySelector("[data-unread]");
    if (el && divider) el.scrollTop = divider.offsetTop - 12;
    else scrollChatToBottom();
    onChatScroll();
    // На компьютере сразу в поле ввода (на телефоне не открываем клавиатуру)
    if (window.matchMedia?.("(pointer: fine)").matches) chatInputRef.value?.focus();
  });
});

const autoGrowChatInput = () => {
  const el = chatInputRef.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 128) + "px";
};

// Enter — отправить, Shift+Enter — новая строка (и не во время набора IME)
const onChatEnter = (event) => {
  if (event.shiftKey || event.isComposing) return;
  event.preventDefault();
  sendMessage();
};
const materialsModalIsVisible = ref(false);
const materialModalIsVisible = ref(false);

const currentMaterial = ref(null);

const task = ref(null);
const tasks = ref([]);
const levels = ref([]);
const completedTasksCount = ref(0);
const completedTasksPercent = ref(0);
const taskInProgress = ref(false);
const tasksToComplete = ref(0);
const taskModalIsVisible = ref(false);
const tasksModalIsVisible = ref(false);
const taskResultModalIsVisible = ref(false);
const learnersTasksModalIsVisible = ref(false);
const learnerTaskResultModalIsVisible = ref(false);
const selectTasksModalIsVisible = ref(false);

const busyLearners = ref([]);

const taskModalClass = ref("modal-lg");
const taskModalProps = ref({});
const currentTaskModal = shallowRef(null);

const tasksSelectionModalDefaultClass = "modal-4xl";
const tasksSelectionModalClass = ref(tasksSelectionModalDefaultClass);

const pendingTasks = ref(false);
const pendingTaskModal = ref(false);
const pendingLearnersTasksResult = ref(false);
const pendingTasksSelection = ref(true);
const currentLearner = ref(null);

const testIsStarted = ref(false);

const activeLevel = ref(null);
const activeSection = ref(null);
const activeLesson = ref(null);

useHead({
  title: pageTitle,
  meta: [{ name: "description", content: t("pages.home.description") }],
});

definePageMeta({
  layout: "dashboard",
  middleware: ["sanctum:auth"],
});


onBeforeRouteLeave((to, from, next) => {
  if (localStream.value) {
    if (pendingRoute.value) {
      next(true);
    } else {
      leaveModalIsVisible.value = true;
      pendingRoute.value = to;
    }
  } else {
    next(true);
  }
});

const proceedLeave = () => {
  router.push(pendingRoute.value);
};

// Кнопка «Выйти» в панели: переход на главную вызывает обычное окно
// подтверждения выхода (onBeforeRouteLeave).
const requestLeave = () => {
  router.push("/dashboard");
};

const cancelLeave = () => {
  leaveModalIsVisible.value = false;
  pendingRoute.value = null;
};

const openMaterial = (material) => {
  closeAllModals();
  currentMaterial.value = null;
  setTimeout(() => {
    currentMaterial.value = material;
    materialsModalIsVisible.value = false;
    materialModalIsVisible.value = true;
  }, 200);
};

const closeMaterialModal = (showMaterialsModal) => {
  if (currentMaterial.value) {
    currentMaterial.value.is_show = false;
    currentMaterial.value = null;
    setTimeout(() => {
      materialModalIsVisible.value = false;
      materialsModalIsVisible.value = showMaterialsModal;
    }, 100);
  }
};

// Тип материала — для цвета иконки в списке
const materialKind = (material) =>
  material.file_material_type_slug || material.block_material_type_slug || "file";

const materialTypeName = (material) =>
  material.file_material_type_name || material.block_material_type_name || "";

// «Показать» прямо из списка: открыть материал и сразу показать ученикам
const showMaterialNow = (material) => {
  openMaterial(material);
  // openMaterial открывает окно с задержкой — показываем после неё
  setTimeout(() => {
    if (currentMaterial.value === material) showMaterialForLearners();
  }, 250);
};

const showMaterialForLearners = () => {
  if (busyLearners.value.length > 0) {
    notify("danger", t("pages.tasks.warning_1"), 10000);
  } else {
    if (currentMaterial.value.is_show === false) {
      currentMaterial.value.is_show = true;
      $socketPlugin.emit("open_material", {
        materialId: currentMaterial.value.lesson_material_id,
      });
    }
  }
};

import taskSkeleton from "../../../components/lesson/components/tasks/taskSkeleton.vue";
import {
  loadTaskComponent,
  prefetchTaskComponents,
  useTaskBooting,
} from "~/composables/useTaskComponents";

// Скелетон, пока открывается задание (компонент + данные)
const {
  booting: taskBooting,
  start: startTaskBooting,
  handlePending: handleTaskPending,
  handleMounted: handleTaskMounted,
  stop: stopTaskBooting,
} = useTaskBooting();

const onPending = (state) => {
  // Первая загрузка задания — скелетон вместо общего лоадера
  if (handleTaskPending(state)) return;
  pendingTaskModal.value = state;
};

const changeModalSize = (size) => {
  taskModalClass.value = size;
};

const onStartTask = () => {
  taskInProgress.value = true;

  $socketPlugin.emit("start_task", {
    userId: authUser.value.user_id,
    userInfo: authUserInfo,
    taskId: task.value.task_id,
    taskName: task.value.task_slug,
  });
};

const onCompleteTask = () => {
  taskInProgress.value = false;
  $socketPlugin.emit("complete_task", {
    userId: authUser.value.user_id,
    userInfo: authUserInfo,
    taskId: task.value.task_id,
    taskName: task.value.task_slug,
  });
  getConferenceTasks();
};

const openTask = (currentTask) => {
  closeAllModals();

  task.value = currentTask;
  taskModalIsVisible.value = true;

  pendingTaskModal.value = false;
  startTaskBooting();
  currentTaskModal.value = loadTaskComponent("execution", task.value.task_type_component);

  taskModalProps.value = {
    task: currentTask,
    lessonType: conference.value.lesson_type_slug,
  };
};

const startTheTest = () => {
  if (conference.value.mentor_id === authUser.value.user_id) {
    $socketPlugin.emit("start_test");
    testIsStarted.value = true;

    notify("success", t("pages.tasks.test_is_started_for_learners"), 10000);
  } else {
    for (let index = 0; index < tasks.value.length; index++) {
      const task = tasks.value[index];
      if (task.task_result && !task.task_result.answers) {
        openTask(task);
        break;
      }
    }
  }
};

const closeAllModals = () => {
  closeMaterialModal(false);

  tasksModalIsVisible.value = false;
  taskResultModalIsVisible.value = false;

  learnersTasksModalIsVisible.value = false;
  learnerTaskResultModalIsVisible.value = false;
  materialsModalIsVisible.value = false;

  participantsModalIsVisible.value = false;
  drawingBoardModalIsVisible.value = false;
  messagesModalIsVisible.value = false;

  closeSelectTasksModal(false);
};

const closeTaskModal = async () => {
  if (task.value) {
    await $socketPlugin.emit("close_task", {
      userId: authUser.value.user_id,
      userInfo: authUserInfo,
      taskId: task.value.task_id,
      taskName: task.value.task_slug,
    });
  }

  taskInProgress.value = false;
  taskModalIsVisible.value = false;
  tasksModalIsVisible.value = true;
  pendingTaskModal.value = false;
  stopTaskBooting();
  currentTaskModal.value = null;
  taskModalProps.value = null;
  task.value = null;
};

const openTaskResult = (currentTask) => {
  task.value = currentTask;
  currentTaskModal.value = null;
  tasksModalIsVisible.value = false;
  taskResultModalIsVisible.value = true;
};

const closeTaskResultModal = () => {
  task.value = null;
  taskResultModalIsVisible.value = false;
  tasksModalIsVisible.value = true;
};

const openLearnersTasksModal = async (currentTask) => {
  task.value = currentTask;
  tasksModalIsVisible.value = false;
  learnersTasksModalIsVisible.value = true;
};

const closeLearnersTasksModal = () => {
  learnersTasksModalIsVisible.value = false;
  tasksModalIsVisible.value = true;
};

// ===== Список заданий конференции =====
const isConferenceMentor = computed(
  () =>
    !!conference.value &&
    !!authUser.value &&
    conference.value.mentor_id === authUser.value.user_id,
);

// Доска (её режим и переключатель доступа — для шапки окна)
const boardRef = ref(null);

// «Открыть у учеников»: сервер рассылает команду и собирает ответы —
// у кого открылась, кто выполняет задание (не открыли), кто не ответил
const openingBoardForAll = ref(false);

const participantName = (item) =>
  [item?.userInfo?.last_name, item?.userInfo?.first_name].filter(Boolean).join(" ") ||
  t("learner");

const openBoardForLearners = () => {
  if (openingBoardForAll.value) return;
  openingBoardForAll.value = true;

  // Сервер ждёт ответы учеников до 5 с — запас на дорогу туда и обратно
  $socketPlugin.timeout(9000).emit("board:open-for-all", (err, res) => {
    openingBoardForAll.value = false;

    if (err || !res?.success) {
      notify("danger", t("board.open_for_all.failed"));
      return;
    }

    const opened = res.opened?.length || 0;
    const busy = res.busy || [];
    const silent = res.noResponse || [];

    if (!opened && !busy.length && !silent.length) {
      notify("info", t("board.open_for_all.nobody"));
      return;
    }

    const lines = [t("board.open_for_all.opened", { count: opened })];
    if (busy.length) {
      lines.push(
        t("board.open_for_all.busy", { names: busy.map(participantName).join(", ") }),
      );
    }
    if (silent.length) {
      lines.push(
        t("board.open_for_all.no_response", {
          names: silent.map(participantName).join(", "),
        }),
      );
    }

    // Не у всех открылась — предупреждение и подольше, чтобы успеть прочитать
    const partial = busy.length > 0 || silent.length > 0;
    // Здесь notify — обёртка страницы: третий аргумент — число мс
    notify(partial ? "warning" : "success", lines.join("\n"), partial ? 15000 : 6000);
  });
};

// Доска: рисует всегда и разрешает ученикам — учитель урока, создатель
// конференции, владелец / администратор школы
const canManageBoard = computed(
  () =>
    isConferenceMentor.value ||
    (!!conference.value &&
      !!authUser.value &&
      (conference.value.operator_id === authUser.value.user_id ||
        [1, 2, 3].includes(Number(authUser.value.current_role_id)))),
);

// Запуск для учеников и «пройти самому» прямо из списка. В ИИ-школе задания
// выбираются в отдельном окне, а в тесте запускается весь тест целиком.
const canRunTasks = computed(
  () =>
    !schoolStore.isAiSchoolDomain &&
    conference.value?.lesson_type_slug !== "file_test",
);

const showTaskStatus = computed(
  () => conference.value?.lesson_type_slug !== "file_test",
);

const launchedTasksCount = computed(
  () => tasks.value.filter((t) => t.launched).length,
);

// Задание, которое сейчас запускается: на его кнопке крутится спиннер
const launchingTaskId = ref(null);

const launchTask = async (taskItem) => {
  if (taskItem.launched || launchingTaskId.value !== null) return;

  launchingTaskId.value = taskItem.task_id;

  try {
    await showTaskForLearners(taskItem.task_id);
  } finally {
    launchingTaskId.value = null;
  }
};

// Состояние задания для ученика: done | review | available | locked.
// review — ответы отправлены, но часть ждёт проверки ментора.
const learnerTaskState = (taskItem) => {
  const result = taskItem.task_result;

  if (result?.completed === true) return "done";
  if (result?.answers) return "review";

  return taskItem.launched ? "available" : "locked";
};

const onLearnerTaskClick = (taskItem) => {
  const state = learnerTaskState(taskItem);

  if (state === "done" || state === "review") {
    openTaskResult(taskItem);
  } else if (state === "available") {
    openTask(taskItem);
  }
};

// Состояние ученика по заданию (для ментора): done | in_process | not_started
const learnerProgressState = (learner, taskItem) => {
  if (learner.task_result?.completed === true) return "done";

  const isBusy = busyLearners.value.some(
    (t) => t.taskId === taskItem.task_id && t.userId === learner.user_id,
  );

  return isBusy ? "in_process" : "not_started";
};

const isLearnerOnline = (learner) =>
  streams.value.some((u) => u.user_id === learner.user_id);

const learnersDonePercent = (taskItem) =>
  taskItem.learners?.length
    ? Math.round(
        (taskItem.completed_learners_tasks / taskItem.learners.length) * 100,
      )
    : 0;

const openLearnerTaskResultModal = (learner) => {
  currentLearner.value = learner;
  learnersTasksModalIsVisible.value = false;
  learnerTaskResultModalIsVisible.value = true;
};

const closeLearnerTaskResultModal = () => {
  learnerTaskResultModalIsVisible.value = false;
  learnersTasksModalIsVisible.value = true;
  currentLearner.value = null;
};

const openSelectTasksModal = () => {
  tasksModalIsVisible.value = false;
  selectTasksModalIsVisible.value = true;
};

const closeSelectTasksModal = (state) => {
  tasksModalIsVisible.value = state;
  selectTasksModalIsVisible.value = false;
};

provide("onPending", onPending);
provide("onStartTask", onStartTask);
provide("onCompleteTask", onCompleteTask);
provide("changeModalSize", changeModalSize);
provide("closeModal", closeTaskModal);
// Изучаемый язык курса — заданиям (регистр ответов) и ИИ
provide("courseTargetLang", computed(() => conference.value?.target_lang || ""));

provide("tasks", tasks);
provide("completedTasksCount", completedTasksCount);
provide("openTask", openTask);

const showTaskForLearners = async (task_id) => {
  pendingLearnersTasksResult.value = true;
  await $axiosPlugin
    .post(
      "conferences/run_task/" +
        conference.value.uuid +
        "/" +
        (task_id || task.value.task_id),
    )
    .then((response) => {
      getConferenceTasks();
      $socketPlugin.emit("open_task", {
        taskId: task_id || task.value.task_id,
      });
    })
    .catch((err) => {
      if (err.response) {
        router.push({
          path: "/error",
          query: {
            status: err.response.status,
            message: err.response.data.message,
            url: err.request.responseURL,
          },
        });
      } else {
        router.push("/error");
      }
    });
};

const getConference = async () => {
  await $axiosPlugin
    .get("conferences/get_conference/" + conference_id)
    .then((response) => {
      conference.value = response.data.conference;

      if (response.data.type === "error") {
        errorMessage.value = response.data;
      } else if (response.data.type === "pending") {
        pendingConference.value = response.data;
      } else if (response.data.type === "ended") {
        endedConference.value = response.data;
      }
      // else if (
      //   conference.value.is_only_learner === true &&
      //   conference.value.is_bought_status &&
      //   conference.value.is_bought_status.is_bought === false
      // ) {
      //   errorMessage.value = {
      //     message: t("pages.conference.messages.no_paid"),
      //     pending: false,
      //   };
      // }
      else {
        startStream();
        getConferenceTasks();
      }

      // Названия для «хлебных крошек» (components/ui/breadcrumb.vue)
      setCrumbLabels({
        id: schoolStore.isAiSchoolDomain ? response.data.conference.topic : response.data.conference.group_name + " (" + response.data.conference.lesson_name + ")",
      });

      pageTitle.value =
        t("pages.conference.title") + " - " + schoolStore.isAiSchoolDomain
          ? response.data.conference.topic
          : response.data.conference.group_name +
            " (" +
            response.data.conference.lesson_name +
            ")";
    })
    .catch((err) => {
      if (err.response) {
        if (err.response.status == 403) {
          // Ученик группы без оплаты урока — «урок не оплачен», иначе общий текст
          errorMessage.value = {
            message:
              err.response.data?.reason === "not_bought"
                ? t("pages.conference.messages.no_paid")
                : t("pages.conference.messages.access_denied"),
            pending: false,
          };
        } else {
          router.push({
            path: "/error",
            query: {
              status: err.response.status,
              message: err.response.data.message,
              url: err.request.responseURL,
            },
          });
        }
      } else {
        router.push("/error");
      }
    });
};

const getConferenceTasks = async () => {
  pendingTasks.value = true;
  pendingTasksSelection.value = true;
  pendingLearnersTasksResult.value = true;
  tasksToComplete.value = 0;
  completedTasksCount.value = 0;
  completedTasksPercent.value = 0;

  try {
    const response = await $axiosPlugin.get(
      "conferences/get_conference_tasks/" + conference.value.uuid,
    );

    if (response.data.levels) {
      levels.value = response.data.levels;
    }

    tasks.value = response.data.tasks;
    // Компоненты заданий урока — заранее, пока открыт список
    prefetchTaskComponents(
      "execution",
      (response.data.tasks || []).map((item) => item.task_type_component),
    );

    if (task.value !== null) {
      task.value = tasks.value.find((t) => t.task_id === task.value.task_id);
    }

    for (let taskIndex = 0; taskIndex < tasks.value.length; taskIndex++) {
      const task = tasks.value[taskIndex];
      task.taskIndex = taskIndex;

      if (task.to_complete) {
        tasksToComplete.value++;
      }

      if (task.task_result && task.task_result.completed === true) {
        completedTasksCount.value++;
        completedTasksPercent.value += task.task_result.percentage;
      }
    }

    pendingTasks.value = false;
    pendingTasksSelection.value = false;
    pendingLearnersTasksResult.value = false;
  } catch (err) {
    if (err.response) {
      router.push({
        path: "/error",
        query: {
          status: err.response.status,
          message: err.response.data.message,
          url: err.request.responseURL,
        },
      });
    } else {
      router.push("/error");
    }
  }
};

const selectLevel = (level) => {
  pendingTasksSelection.value = true;

  setTimeout(() => {
    tasksSelectionModalClass.value = tasksSelectionModalDefaultClass;
    activeLevel.value = level;
    pendingTasksSelection.value = false;
  }, 200);
};

const goToLevels = () => {
  tasksSelectionModalClass.value = "modal-4xl";
  activeLevel.value = null;
  activeSection.value = null;
  activeLesson.value = null;
};

const selectSection = (section) => {
  pendingTasksSelection.value = true;

  setTimeout(() => {
    tasksSelectionModalClass.value = "modal-4xl";
    activeSection.value = section;
    pendingTasksSelection.value = false;
  }, 200);
};

const goToSections = () => {
  tasksSelectionModalClass.value = tasksSelectionModalDefaultClass;
  activeSection.value = null;
  activeLesson.value = null;
};

const selectLesson = async (lesson) => {
  pendingTasksSelection.value = true;

  setTimeout(() => {
    tasksSelectionModalClass.value = "modal-4xl";
    activeLesson.value = lesson;
    pendingTasksSelection.value = false;
  }, 200);
};

const goToLessons = () => {
  tasksSelectionModalClass.value = tasksSelectionModalDefaultClass;
  activeLesson.value = null;
};

const timeIsUp = () => {
  setTimeout(() => {
    getConference();
    pendingConference.value = null;
  }, 1000);
};

const getActiveStream = () => {
  if (isScreenSharing.value && screenStream.value) {
    return screenStream.value;
  }

  if (!localStream.value) return null;

  let activeVideoTrack = null;

  if (bgMode.value !== "none" && canvasStream) {
    const canvasTrack = canvasStream.getVideoTracks()[0];
    if (canvasTrack && canvasTrack.readyState === "live") {
      activeVideoTrack = canvasTrack;
    }
  }

  // Если canvasTrack не нашелся или не активен, берем чистый трек с камеры
  if (!activeVideoTrack) {
    activeVideoTrack = localStream.value.getVideoTracks()[0];
  }

  const audioTrack = localStream.value.getAudioTracks()[0];

  const streamToSend = new MediaStream();
  if (activeVideoTrack) streamToSend.addTrack(activeVideoTrack);
  if (audioTrack) streamToSend.addTrack(audioTrack);

  return streamToSend;
};

// --- Получение камеры и микрофона с повторными попытками ---
const VIDEO_CONSTRAINTS = {
  width: { ideal: 320, max: 640 },
  height: { ideal: 240, max: 480 },
  frameRate: { ideal: 12, max: 15 },
  facingMode: "user",
};

const audioConstraints = (deviceId) => ({
  ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
  echoCancellation: true,
  noiseSuppression: true,
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Камера занята или «зависла» в драйвере (часто сразу после перезагрузки
// страницы: прошлая вкладка ещё не отпустила камеру) — стоит подождать
const isDeviceBusyError = (err) =>
  ["NotReadableError", "TrackStartError", "AbortError"].includes(err?.name);

const mediaErrorMessage = (err) => {
  switch (err?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return t("errors.media.camera_permission_denied");
    case "NotFoundError":
    case "DevicesNotFoundError":
      return t("errors.media.camera_not_found");
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return t("errors.media.camera_busy");
    default:
      return t("errors.media.camera_error");
  }
};

const acquireLocalMedia = async () => {
  const attempts = [
    // 1. Как обычно: выбранный микрофон и наши параметры видео
    { video: VIDEO_CONSTRAINTS, audio: audioConstraints(selectedMicrophoneId.value) },
    // 2. Сохранённый микрофон мог пропасть (OverconstrainedError) — любой
    { video: VIDEO_CONSTRAINTS, audio: audioConstraints(null) },
    // 3. Некоторые драйверы не запускаются с заданным форматом — без ограничений
    { video: true, audio: audioConstraints(null) },
  ];
  const busyDelays = [1000, 2000, 3000];
  let lastError = null;
  let busyRetries = 0;

  for (let i = 0; i < attempts.length; i++) {
    try {
      return await navigator.mediaDevices.getUserMedia(attempts[i]);
    } catch (err) {
      lastError = err;
      console.warn(`getUserMedia, попытка ${i + 1}:`, err?.name, err?.message);

      // Доступ запрещён или устройств нет — повторы не помогут
      if (
        ["NotAllowedError", "PermissionDeniedError", "SecurityError"].includes(
          err?.name,
        )
      ) {
        throw err;
      }

      // Камера занята — ждём и повторяем ту же попытку
      if (isDeviceBusyError(err) && busyRetries < busyDelays.length) {
        await wait(busyDelays[busyRetries++]);
        i--;
      }
    }
  }

  // Какие устройства браузер вообще видит. NotFoundError при подключённой
  // камере обычно значит, что её драйвер завис и Windows перестала отдавать
  // камеру приложениям (помогает отключить/включить её в диспетчере устройств)
  let hasCamera = true;
  let hasMicrophone = true;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    hasCamera = devices.some((d) => d.kind === "videoinput");
    hasMicrophone = devices.some((d) => d.kind === "audioinput");
    console.warn("Устройства, видимые браузеру:", {
      cameras: devices.filter((d) => d.kind === "videoinput").length,
      microphones: devices.filter((d) => d.kind === "audioinput").length,
    });
  } catch {}

  const cameraMessage = !hasCamera
    ? t("errors.media.camera_not_detected")
    : mediaErrorMessage(lastError);

  // Камера так и не запустилась — входим хотя бы со звуком, чтобы урок
  // не срывался
  if (hasMicrophone) {
    try {
      const audioOnly = await navigator.mediaDevices.getUserMedia({
        audio: audioConstraints(null),
      });
      showToastOnce(
        "camera-unavailable",
        "warning",
        `${cameraMessage} ${t("errors.media.audio_only")}`,
        20000,
      );
      return audioOnly;
    } catch (err) {
      console.warn("Не удалось получить даже микрофон:", err?.name);
    }
  }

  // Микрофона нет, но камера есть — входим только с видео
  if (hasCamera) {
    try {
      const videoOnly = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS,
      });
      showToastOnce(
        "microphone-unavailable",
        "warning",
        t("errors.media.microphone_not_found"),
        20000,
      );
      return videoOnly;
    } catch (err) {
      console.warn("Не удалось получить камеру отдельно:", err?.name);
    }
  }

  throw lastError;
};

// При закрытии/перезагрузке вкладки сразу освобождаем камеру и микрофон,
// чтобы новая страница не получила NotReadableError
const releaseLocalMedia = () => {
  [localStream.value, rawStream.value, screenStream.value].forEach((stream) =>
    stream?.getTracks().forEach((track) => track.stop()),
  );
};

let startStreamInProgress = false;

const startStream = async () => {
  // Уже в эфире или запуск идёт (например, повторный getConference после
  // таймера) — второй пир дал бы вторую плитку своего видео
  if (startStreamInProgress || (myPeer && !myPeer.destroyed)) return;
  startStreamInProgress = true;

  try {
    const stream = await acquireLocalMedia();
    hasCamera.value = stream.getVideoTracks().length > 0;

    rawStream.value = stream;
    localStream.value = stream;
    micRestartAttempts = 0;
    watchAudioTrack(stream.getAudioTracks()[0]);
    startSilenceWatchdog();
    startSpeakingMonitor();

    setTimeout(() => {
      // За секунду страницу могли покинуть (или компонент пересоздан)
      if (rawVideoRef.value) rawVideoRef.value.srcObject = stream;
    }, 1000);

    loadMicrophones();

    const turnDomain = (config.public.turnURL || "turn.easyspeak.kz")
      .replace(/^https?:\/\//, "")
      .split(":")[0]
      .trim();

    const username = (config.public.turnUSERNAME || "").trim();
    const credential = (config.public.turnPASSWORD || "").trim();

    const clientPeerId = `user_${authUser.value.user_id}_${Date.now()}`;
    isExplicitlyClosed = false; // новый вход в конференцию
    myPeer = new Peer(clientPeerId, {
      host: config.public.peerBase,
      port: process.env.NODE_ENV === "development" ? 3002 : "",
      path: "/peerjs/myapp",
      secure: process.env.NODE_ENV === "development" ? false : true,
      config: {
        iceCandidatePoolSize: 10,
        iceServers: [
          {
            urls: (
              config.public.stunURL || "stun:stun.l.google.com:19302"
            ).trim(),
          },
          {
            urls: [
              `turn:${turnDomain}:3478?transport=udp`,
              `turn:${turnDomain}:3478?transport=tcp`,
              `turns:${turnDomain}:443?transport=tcp`,
            ],
            username: username,
            credential: credential,
          },
        ],
      },
    });

    myPeer.on("open", (id) => {
      lastPeerOpenAt = Date.now();

      if (peerOpenedOnce) {
        resetPeerReconnect();
        const hasBrokenCalls = Object.values(peers).some(
          (call) => call?.peerConnection?.connectionState !== "connected",
        );
        if (pendingRejoin || hasBrokenCalls) {
          rejoinRoom();
        } else {
          finishReconnecting();
        }
        return;
      }
      peerOpenedOnce = true;

      addStream(
        false,
        localStream.value,
        myPeer.id,
        authUser.value.user_id,
        authUserInfo,
        isStream.value,
        isMuted.value,
      );

      myStream.value = streams.value.find((s) => s.peer_id === id);

      if (isStream.value === false) {
        toggleStream();
      }

      joinToRoom();
    });

    myPeer.on("error", (err) => {
      if (isExplicitlyClosed) return;

      if (err?.type === "peer-unavailable") {
        console.warn("[PeerJS]", err?.message);
        return;
      }

      if (peerOpenedOnce && err?.type !== "browser-incompatible") {
        console.warn("[PeerJS] Error, reconnecting:", err?.type, err?.message);
        startReconnecting();
        return;
      }

      notify("danger", t("errors.server.peer_error"), 10000);

      errorMessage.value = {
        message: err?.message,
        pending: false,
      };
    });

    myPeer.on("disconnected", () => {
      if (isExplicitlyClosed || !myPeer || myPeer.destroyed) return;
      startReconnecting();
      schedulePeerReconnect();
    });

    myPeer.on("call", (incomingCall) => {
      // Звонок от моего же прежнего пира (до перезагрузки) — не отвечаем
      if (isMyGhost(incomingCall.metadata?.userId, incomingCall.peer)) {
        try {
          incomingCall.close();
        } catch (e) {}
        return;
      }

      const streamToSend = getActiveStream();

      incomingCall.answer(streamToSend);

      const pc = incomingCall.peerConnection;

      if (pc) {
        pc.addEventListener("iceconnectionstatechange", () => {
          const name = incomingCall.metadata?.userInfo?.first_name;
          if (pc.iceConnectionState === "disconnected") {
            scheduleHealthCheck();
            notifyPeerConnectionIssue(
              pc,
              incomingCall.peer,
              name,
              incomingCall.metadata?.userId,
            );
          } else if (pc.iceConnectionState === "failed") {
            notifyPeerDisconnected(
              incomingCall.peer,
              name,
              incomingCall.metadata?.userId,
            );
          }
        });
      }
      // ============================================

      startPeerHeartbeat(myPeer);

      const previousCall = peers[incomingCall.peer];
      peers[incomingCall.peer] = incomingCall;
      if (previousCall && previousCall !== incomingCall) {
        try {
          previousCall.close();
        } catch (e) {
          console.error("Error on close old call:", e);
        }
      }

      attachCallListeners(incomingCall);
      applyBitrateLimit(incomingCall, 400);
    });

    $socketPlugin.off("user-connected");

    $socketPlugin.on(
      "user-connected",
      ({ userInfo }) => {
        if (userInfo?.first_name) {
          notify(
            "info",
            `${userInfo.first_name} ${t("online").toLowerCase()}`,
            10000,
          );
        }
      },
    );

    $socketPlugin.on("user-disconnected", (peerId) => {
      removeStream(peerId);
    });

    $socketPlugin.on("force-disconnect", handleForceDisconnect);

    $socketPlugin.on("new-message", (data) => {
      // Без дублей (например, если история пришла чуть позже сообщения)
      if (addIncomingMessage(data) && messagesModalIsVisible.value === false) {
        unReadMessages.value++;
      }
    });

    $socketPlugin.on("toggle-video", (data) => {
      const findStream = streams.value.find((s) => s.peer_id === data.peerId);
      if (findStream) {
        findStream.isStream = data.isStream;
      }
    });

    $socketPlugin.on("toggle-audio", (data) => {
      const findStream = streams.value.find((s) => s.peer_id === data.peerId);
      if (findStream) {
        findStream.isMuted = data.isMuted;
      }
    });


    $socketPlugin.on("connect_error", () => {
      if (peerOpenedOnce) {
        startReconnecting();
        return;
      }

      if (!errorMessage.value) {
        errorMessage.value = {
          message: t("errors.server.error"),
          pending: true,
        };

        streams.value = streams.value.filter((stream) => !stream.remote);

        notify("danger", t("errors.server.error"), 5000);
      }
    });

    // Учитель открыл доску у учеников. Выполняю задание — окно задания не
    // трогаю и отвечаю «занят»; иначе закрываю остальные окна и открываю доску
    $socketPlugin.off("board:open");
    $socketPlugin.on("board:open", (data, ack) => {
      const reply = (status) =>
        typeof ack === "function" &&
        ack({
          userId: authUser.value.user_id,
          userInfo: authUserInfo,
          status,
        });

      if (taskInProgress.value === true) {
        reply("busy");
        return;
      }

      closeAllModals();
      drawingBoardModalIsVisible.value = true;
      notify("info", t("board.open_for_all.opened_by_teacher"));
      reply("opened");
    });

    $socketPlugin.on("open_material", (data) => {
      if (authUser.value.user_id !== conference.value.mentor_id) {
        const selectedMaterial = conference.value.materials.find(
          (m) => m.lesson_material_id === data.materialId,
        );

        if (selectedMaterial && taskInProgress.value === false) {
          openMaterial(selectedMaterial);
        }
      }
    });

    $socketPlugin.on("open_task", async (data) => {
      if (authUser.value.user_id !== conference.value.mentor_id) {
        if (conference.value.is_member) {
          // Список заданий уже загружен при входе — заново всё не запрашиваем
          // (иначе каждый запуск = запрос от каждого ученика одновременно).
          // Отмечаем задание запущенным, как это сделал бы сервер. Задания нет
          // в списке (ИИ-школа: там только запущенные) — тогда загружаем
          let selectedTask = tasks.value.find((t) => t.task_id === data.taskId);

          if (selectedTask) {
            if (!selectedTask.launched) {
              selectedTask.launched = true;
              if (selectedTask.task_result && selectedTask.task_result.completed === false) {
                selectedTask.to_complete = true;
                tasksToComplete.value++;
              }
            }
          } else {
            await getConferenceTasks();
            selectedTask = tasks.value.find((t) => t.task_id === data.taskId);
          }

          if (selectedTask && !selectedTask?.task_result?.answers) {
            if (taskInProgress.value === true) {
              notify(
                "info",
                t("pages.tasks.new_task_is_available", {
                  taskName: selectedTask.task_slug,
                }),
                10000,
              );
            } else {
              openTask(selectedTask);
            }
          }
        } else {
          notify("danger", t("pages.tasks.allowed_only_participants"), 10000);
        }
      }
    });

    $socketPlugin.on("close_task", (data) => {
      if (authUser.value.user_id === conference.value.mentor_id) {
        busyLearners.value = busyLearners.value.filter(
          (l) => l.userId !== data.userId,
        );
      }
    });

    $socketPlugin.on("start_task", (data) => {
      if (authUser.value.user_id === conference.value.mentor_id) {
        busyLearners.value.push(data);
      }
    });

    $socketPlugin.on("complete_task", (data) => {
      if (authUser.value.user_id === conference.value.mentor_id) {
        getConferenceTasks();

        busyLearners.value = busyLearners.value.filter(
          (l) => l.userId !== data.userId,
        );

        notify(
          "success",
          t("pages.tasks.completed_the_task", {
            name: data.userInfo.last_name + " " + data.userInfo.first_name,
            taskName: data.taskName,
          }),
          10000,
        );
      }
    });

    $socketPlugin.on("start_test", () => {
      if (authUser.value.user_id !== conference.value.mentor_id) {
        if (conference.value.is_member) {
          startTheTest();
        } else {
          notify("danger", t("pages.tasks.allowed_only_participants"), 10000);
        }
      }
    });

    $socketPlugin.off("connect", handleSocketReconnect);
    $socketPlugin.on("connect", handleSocketReconnect);

    window.removeEventListener("online", handleBrowserOnline);
    window.removeEventListener("offline", handleBrowserOffline);
    window.addEventListener("online", handleBrowserOnline);
    window.addEventListener("offline", handleBrowserOffline);

    navigator.connection?.removeEventListener?.("change", handleNetworkChange);
    navigator.connection?.addEventListener?.("change", handleNetworkChange);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
  } catch (error) {
    console.error("startStream error:", error);
    notify("danger", mediaErrorMessage(error), 15000);
  } finally {
    // Дальше от повторного запуска защищает живой myPeer; после ошибки
    // (нет доступа к камере и т.п.) можно попробовать снова
    startStreamInProgress = false;
  }
};

const startPeerHeartbeat = (myPeer) => {
  if (pingIntervalId) clearInterval(pingIntervalId);

  pingIntervalId = setInterval(() => {
    if (
      myPeer &&
      !myPeer.destroyed &&
      myPeer.socket?.ws?.readyState === WebSocket.OPEN
    ) {
      myPeer.socket.send({ type: "PING" });
    }
  }, 20000);
};

const getSelfieSegmentationConstructor = () => {
  if (typeof SelfieSegmentationPkg === "function") {
    return SelfieSegmentationPkg;
  }
  if (typeof SelfieSegmentationPkg?.SelfieSegmentation === "function") {
    return SelfieSegmentationPkg.SelfieSegmentation;
  }
  if (
    typeof SelfieSegmentationPkg?.default?.SelfieSegmentation === "function"
  ) {
    return SelfieSegmentationPkg.default.SelfieSegmentation;
  }
  if (typeof SelfieSegmentationPkg?.default === "function") {
    return SelfieSegmentationPkg.default;
  }
  if (
    typeof window !== "undefined" &&
    typeof window.SelfieSegmentation === "function"
  ) {
    return window.SelfieSegmentation;
  }
  return null;
};

// Обработка видео (фон) не чаще частоты камеры: requestAnimationFrame идёт
// 60 раз в секунду, а камера даёт ~12 кадров — без ограничения нейросеть
// гоняла бы один и тот же кадр по 5 раз
const VIDEO_PROCESSING_FPS = 15;
let renderGeneration = 0; // смена поколения останавливает старый цикл
let lastFrameProcessedAt = 0;

const stopVideoProcessing = () => {
  renderGeneration++;
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
};

const destroyMediaPipe = () => {
  stopVideoProcessing();
  if (selfieSegmentation) {
    try {
      selfieSegmentation.close();
    } catch {}
    selfieSegmentation = null;
  }
};

// Модель (WASM + WebGL) создаётся один раз и переиспользуется при
// включении/выключении камеры. Раньше при каждом включении камеры
// создавался новый экземпляр, который никогда не закрывался, а цикл
// отрисовки после выключения камеры мог продолжать работать — за урок
// они накапливались, нагружали процессор, и звук начинал искажаться.
const initMediaPipe = () => {
  stopVideoProcessing();

  const SelfieSegmentationClass = getSelfieSegmentationConstructor();

  if (!SelfieSegmentationClass) {
    console.error("Error on SelfieSegmentation:", SelfieSegmentationPkg);
  } else {
    if (!selfieSegmentation) {
      selfieSegmentation = new SelfieSegmentationClass({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
      });
      selfieSegmentation.setOptions({ modelSelection: 1 });
      selfieSegmentation.onResults(drawSegmentationResults);
    }

    const generation = renderGeneration;

    const renderFrame = async () => {
      if (generation !== renderGeneration) return; // цикл остановлен

      const now = performance.now();
      const frameDue =
        now - lastFrameProcessedAt >= 1000 / VIDEO_PROCESSING_FPS;

      // При bgMode "none" отправляется исходный трек камеры, canvas не нужен
      if (
        frameDue &&
        bgMode.value !== "none" &&
        rawVideoRef.value &&
        rawVideoRef.value.readyState >= 2 &&
        canvasRef.value
      ) {
        lastFrameProcessedAt = now;
        const video = rawVideoRef.value;
        const canvas = canvasRef.value;

        if (
          video.videoWidth &&
          video.videoHeight &&
          (canvas.width !== video.videoWidth ||
            canvas.height !== video.videoHeight)
        ) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        try {
          await selfieSegmentation?.send({ image: video });
        } catch (err) {
          console.error("SelfieSegmentation error:", err);
        }
      }

      if (generation !== renderGeneration) return; // остановили во время send
      animationFrameId = requestAnimationFrame(renderFrame);
    };

    renderFrame();
  }
};

const drawSegmentationResults = (results) => {
      if (!canvasRef.value) return;

      const canvas = canvasRef.value;
      const ctx = canvas.getContext("2d");
      const w = canvas.width;
      const h = canvas.height;

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      if (bgMode.value === "none") {
        ctx.drawImage(results.image, 0, 0, w, h);
      } else if (bgMode.value === "blur" || bgMode.value === "image") {
        ctx.drawImage(results.segmentationMask, 0, 0, w, h);
        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(results.image, 0, 0, w, h);
        ctx.globalCompositeOperation = "destination-over";

        if (bgMode.value === "blur") {
          ctx.filter = "blur(16px)";
          ctx.drawImage(results.image, 0, 0, w, h);
        } else if (
          bgMode.value === "image" &&
          isBgImageLoaded.value &&
          bgImageRef.value
        ) {
          ctx.filter = "none";
          drawImageCover(ctx, bgImageRef.value, w, h);
        }
      }

      ctx.restore();
};

const drawImageCover = (ctx, img, canvasWidth, canvasHeight) => {
  const imgWidth = img.naturalWidth || img.videoWidth || img.width;
  const imgHeight = img.naturalHeight || img.videoHeight || img.height;

  if (!imgWidth || !imgHeight) return;

  const imgRatio = imgWidth / imgHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let renderWidth, renderHeight, offsetX, offsetY;

  if (canvasRatio > imgRatio) {
    renderWidth = canvasWidth;
    renderHeight = canvasWidth / imgRatio;
    offsetX = 0;
    offsetY = (canvasHeight - renderHeight) / 2;
  } else {
    renderWidth = canvasHeight * imgRatio;
    renderHeight = canvasHeight;
    offsetX = (canvasWidth - renderWidth) / 2;
    offsetY = 0;
  }

  ctx.drawImage(img, offsetX, offsetY, renderWidth, renderHeight);
};

const setConferenceMode = (mode) => {
  confMode.value = mode;
  debounceConferenceSettings();
};

const reflectVideo = () => {
  isVideoReflected.value = !isVideoReflected.value;
  debounceConferenceSettings();
};

const switchBackgroundMode = async (mode) => {
  if (mode === "image" && !isBgImageLoaded.value) {
    console.warn("Background image not loaded yet.");
    return;
  }

  bgMode.value = mode;

  let newVideoTrack = null;

  if (mode === "blur" || mode === "image") {
    if (!canvasStream) {
      canvasStream = canvasRef.value.captureStream(15);
    }
    newVideoTrack = canvasStream.getVideoTracks()[0];
  } else {
    newVideoTrack = rawStream.value.getVideoTracks()[0];
  }

  if (!newVideoTrack) return;

  const localIndex = streams.value.findIndex((s) => !s.remote);
  if (localIndex !== -1) {
    const currentAudioTracks = rawStream.value.getAudioTracks();

    const updatedStream = new MediaStream([
      newVideoTrack,
      ...currentAudioTracks,
    ]);

    streams.value[localIndex].stream = updatedStream;
  }

  replaceTrackInConnections(newVideoTrack, "video");

  debounceConferenceSettings();
};

const selectConferenceBackgroundImage = (url) => {
  currentBgImage.value = url;
  debounceConferenceSettings();
};

const setUserConferenceSettings = async () => {
  await $axiosPlugin
    .post("conferences/save_settings", {
      mode: confMode.value,
      bg_mode: bgMode.value,
      bg_image: currentBgImage.value,
      video_reflected: isVideoReflected.value,
    })
    .then(() => {
      refreshIdentity();
    })
    .catch((err) => {
      if (err.response) {
        router.push({
          path: "/error",
          query: {
            status: err.response.status,
            message: err.response.data.message,
            url: err.request.responseURL,
          },
        });
      } else {
        router.push("/error");
      }
    });
};

const joinToRoom = () =>
  new Promise((resolve) => {
    $socketPlugin.connect();

    $socketPlugin.emit(
      "join-room",
      "room_" + conference.value.uuid,
      myPeer.id,
      authUser.value.user_id,
      authUserInfo,
      isStream.value,
      isMuted.value,
      (response) => {
        if (response.success) {
          errorMessage.value = null;
          hasJoinedRoom = true;
          finishReconnecting();
          // Переписка до нас / пока были без связи
          loadChatHistory();

          $socketPlugin.emit("get-room-info", (roomInfo) => {
            roomInfo.forEach((user) => {
              if (user.peerId !== myPeer?.id) callUser(user);
            });
            resolve();
          });
        } else {
          if (response.message === "peer_is_null") {
            notify("danger", t("errors.server.peer_error"), 10000);
          } else {
            notify("danger", t("errors.server.room_error"), 10000);
          }
          resolve();
        }
      },
    );
  });

// Запись с моим же user_id, но другим пиром — это я сам из прошлой загрузки
// страницы (после F5 старое соединение ещё до ~45 с числится на сервере).
// Звонить ей / принимать от неё звонок / рисовать плитку нельзя — иначе на
// экране появляется вторая «моя» карточка
const isMyGhost = (userId, peerId) =>
  userId != null &&
  String(userId) === String(authUser.value?.user_id) &&
  peerId !== myPeer?.id;

const callUser = (user) => {
  if (!myPeer || myPeer.destroyed || myPeer.disconnected) return;
  if (isMyGhost(user.userId, user.peerId)) return;

  const outgoingCall = myPeer.call(user.peerId, getActiveStream(), {
    metadata: {
      userId: authUser.value.user_id,
      userInfo: authUserInfo,
      isStream: isStream.value,
      isMuted: isMuted.value,
    },
  });

  if (!outgoingCall) return;

  const pc = outgoingCall.peerConnection;

  if (pc) {
    pc.addEventListener("iceconnectionstatechange", () => {
      // Проблема в соединении с собеседником не обязательно наша —
      // поэтому тост с его именем, как и для входящих звонков.
      // Про нашу собственную сеть сообщает startReconnecting().
      const name = user.userInfo?.first_name;
      if (pc.iceConnectionState === "disconnected") {
        scheduleHealthCheck();
        notifyPeerConnectionIssue(pc, user.peerId, name, user.userId);
      } else if (pc.iceConnectionState === "failed") {
        console.warn("[WebRTC] Outgoing call error, recall...");
        notifyPeerDisconnected(user.peerId, name, user.userId);
      }
    });
  }

  const previousCall = peers[user.peerId];
  peers[user.peerId] = outgoingCall;
  if (previousCall && previousCall !== outgoingCall) {
    try {
      previousCall.close();
    } catch (e) {
      console.error("Error on close old call:", e);
    }
  }

  attachCallListeners(outgoingCall, user);
  applyBitrateLimit(outgoingCall, 400);
};

const scheduleRecall = (user) => {
  const peerId = user.peerId;
  if (recallTimers[peerId]) return;

  const attempt = (recallAttempts[peerId] || 0) + 1;
  if (attempt > MAX_RECALL_ATTEMPTS) {
    console.warn(`[WebRTC] Error on connect with peer ${peerId}`);
    return;
  }
  recallAttempts[peerId] = attempt;

  recallTimers[peerId] = setTimeout(() => {
    delete recallTimers[peerId];
    if (isExplicitlyClosed || peers[peerId] || !$socketPlugin.connected) return;

    $socketPlugin.emit("get-room-info", (roomInfo) => {
      const freshUser = roomInfo.find((u) => u.peerId === peerId);
      if (freshUser && !peers[peerId] && !isExplicitlyClosed) {
        callUser(freshUser);
      }
    });
  }, 1500 * attempt);
};

const clearRecall = (peerId) => {
  if (recallTimers[peerId]) {
    clearTimeout(recallTimers[peerId]);
    delete recallTimers[peerId];
  }
  delete recallAttempts[peerId];
};

const rejoinRoom = async () => {
  if (isExplicitlyClosed || !myPeer || myPeer.destroyed) return;

  if (myPeer.disconnected || !myPeer.open) {
    pendingRejoin = true;
    return;
  }
  if (!$socketPlugin.connected) return;

  if (isRejoining) return;

  pendingRejoin = false;
  isRejoining = true;

  try {
    Object.keys(recallTimers).forEach(clearRecall);

    Object.keys(peers).forEach((peerId) => {
      const call = peers[peerId];
      delete peers[peerId];
      try {
        call.close();
      } catch (e) {
        console.error("Error on close call:", e);
      }
    });
    streams.value = streams.value.filter((s) => !s.remote);

    await joinToRoom();
  } finally {
    isRejoining = false;
  }
};

const handleSocketReconnect = () => {
  if (!hasJoinedRoom || isExplicitlyClosed) return;
  if (
    myPeer &&
    !myPeer.destroyed &&
    !myPeer.disconnected &&
    Date.now() - lastPeerOpenAt > 10000
  ) {
    restartPeerSignaling();
    return;
  }

  rejoinRoom();
};

const restartPeerSignaling = () => {
  if (!myPeer || myPeer.destroyed) return;

  pendingRejoin = true;
  if (!myPeer.disconnected) myPeer.disconnect();
  resetPeerReconnect();
  schedulePeerReconnect(300);
};

const forceReconnectAll = () => {
  if (isExplicitlyClosed || !myPeer || myPeer.destroyed) return;
  startReconnecting();
  restartPeerSignaling();

  $socketPlugin.disconnect();
  $socketPlugin.connect();
};


const checkConnectionHealth = () => {
  if (healthCheckInProgress || isExplicitlyClosed || !hasJoinedRoom) return;
  if (!myPeer || myPeer.destroyed) return;

  if (!$socketPlugin.connected) return;

  healthCheckInProgress = true;
  $socketPlugin.timeout(4000).emit("get-room-info", (err) => {
    healthCheckInProgress = false;
    if (err) {
      forceReconnectAll();
    }
  });
};

const scheduleHealthCheck = () => {
  if (healthCheckDebounce) clearTimeout(healthCheckDebounce);
  healthCheckDebounce = setTimeout(() => {
    healthCheckDebounce = null;
    checkConnectionHealth();
  }, 1000);
};

const handleNetworkChange = () => {
  if (isExplicitlyClosed) return;
  scheduleHealthCheck();
};

let hiddenAt = null;
const isMobileDevice =
  typeof navigator !== "undefined" &&
  (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    // iPadOS представляется как Mac
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

const handleVisibilityChange = () => {
  if (document.visibilityState !== "visible") {
    hiddenAt = Date.now();
    return;
  }

  const wasHiddenFor = hiddenAt ? Date.now() - hiddenAt : 0;
  hiddenAt = null;

  scheduleHealthCheck();
  resumeRemoteMedia();

  // На телефоне уход из браузера дольше пары секунд — это, скорее всего,
  // звонок или другое приложение, которое могло «тихо» забрать микрофон
  // (WhatsApp не помечает трек как ended/muted). Перезахват через
  // replaceTrack незаметен для собеседников, поэтому делаем его всегда.
  if (isMobileDevice && wasHiddenFor > 2000) {
    micRestartAttempts = 0;
    setTimeout(() => {
      if (!document.hidden) restartMicrophone();
    }, 500);
  } else {
    scheduleMicrophoneCheck();
  }
};

const startReconnecting = () => {
  if (isReconnecting || isExplicitlyClosed) return;
  isReconnecting = true;
  showToastOnce(
    "self-network",
    "warning",
    t("errors.server.user_network_error"),
    5000,
  );
};

const finishReconnecting = () => {
  if (!isReconnecting) return;
  isReconnecting = false;
  showToastOnce(
    "self-reconnected",
    "success",
    t("errors.server.reconnected"),
    5000,
  );
};

const schedulePeerReconnect = (delay = null) => {
  if (peerReconnectTimer) return;

  const wait = delay ?? Math.min(1000 * 2 ** peerReconnectAttempts, 10000);
  peerReconnectAttempts++;

  peerReconnectTimer = setTimeout(() => {
    peerReconnectTimer = null;
    if (
      isExplicitlyClosed ||
      !myPeer ||
      myPeer.destroyed ||
      !myPeer.disconnected
    ) {
      return;
    }
    try {
      myPeer.reconnect();
    } catch (e) {
      schedulePeerReconnect();
    }
  }, wait);
};

const resetPeerReconnect = () => {
  if (peerReconnectTimer) {
    clearTimeout(peerReconnectTimer);
    peerReconnectTimer = null;
  }
  peerReconnectAttempts = 0;
};

const handleBrowserOnline = () => {
  if (isExplicitlyClosed || !myPeer || myPeer.destroyed) return;

  if (myPeer.disconnected) {
    resetPeerReconnect();
    schedulePeerReconnect(300);
  }
  if (!$socketPlugin.connected) {
    $socketPlugin.disconnect();
    $socketPlugin.connect();
  }
};

const handleBrowserOffline = () => {
  if (isExplicitlyClosed) return;
  startReconnecting();
};

const addStream = (
  remote,
  stream,
  peer_id,
  user_id,
  userInfo,
  isStream,
  isMuted,
) => {
  // «Удалённая» плитка с моим же user_id — призрак прошлой загрузки страницы
  if (remote && isMyGhost(user_id, peer_id)) return;

  // Одна плитка на человека. Свою — всегда одну (пир мог пересоздаться с
  // новым id), чужую — по user_id (участник переподключился с новым пиром)
  let index = streams.value.findIndex((item) => item.peer_id === peer_id);
  if (index === -1) {
    index = streams.value.findIndex((item) =>
      remote
        ? item.remote && user_id != null && item.user_id === user_id
        : !item.remote,
    );
    if (index !== -1) streams.value[index].peer_id = peer_id;
  }

  if (index === -1) {

    streams.value.push({
      remote,
      stream,
      peer_id,
      user_id,
      userInfo,
      isStream,
      isMuted,
      speaking: false,
    });

    if (
      taskInProgress.value === true &&
      conference.value.mentor_id === user_id
    ) {
      $socketPlugin.emit("start_task", {
        userId: authUser.value.user_id,
        userInfo: authUserInfo,
        taskId: task.value.task_id,
        taskName: task.value.task_slug,
      });
    }
  } else {
    streams.value[index].stream = stream;
    streams.value[index].isStream = isStream;
    streams.value[index].isMuted = isMuted;
    streams.value[index].remote = remote;
    if (userInfo) streams.value[index].userInfo = userInfo;
  }
};

const leaveConference = async () => {
  $socketPlugin.off("user-connected");
  $socketPlugin.off("user-disconnected");
  $socketPlugin.off("force-disconnect");
  $socketPlugin.off("new-message");
  $socketPlugin.off("toggle-video");
  $socketPlugin.off("toggle-audio");
  $socketPlugin.off("connect_error");
  $socketPlugin.off("open_material");
  $socketPlugin.off("board:open");
  $socketPlugin.off("open_task");
  $socketPlugin.off("close_task");
  $socketPlugin.off("start_task");
  $socketPlugin.off("complete_task");
  $socketPlugin.off("start_test");
  $socketPlugin.off("connect", handleSocketReconnect);
  window.removeEventListener("online", handleBrowserOnline);
  window.removeEventListener("offline", handleBrowserOffline);
  navigator.connection?.removeEventListener?.("change", handleNetworkChange);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  if (healthCheckDebounce) {
    clearTimeout(healthCheckDebounce);
    healthCheckDebounce = null;
  }
  healthCheckInProgress = false;
  unwatchAudioTrack();
  stopSilenceWatchdog();
  stopSpeakingMonitor();
  hideMicLostToast();
  micRestartAttempts = 0;
  hiddenAt = null;

  isExplicitlyClosed = true;
  peerOpenedOnce = false;
  pendingRejoin = false;
  isReconnecting = false;
  hasJoinedRoom = false;
  resetPeerReconnect();
  Object.keys(recallTimers).forEach(clearRecall);

  if (pingIntervalId) {
    clearInterval(pingIntervalId);
    pingIntervalId = null;
  }

  if (myPeer) {
    myPeer.destroy();
    myPeer = null;
  }

  if (localStream.value !== null) {
    localStream.value.getTracks().forEach((track) => track.stop());
  }

  if (screenStream.value !== null) {
    screenStream.value.getTracks().forEach((track) => track.stop());
  }

  if (rawStream.value !== null) {
    rawStream.value.getTracks().forEach((track) => track.stop());
  }

  isExplicitlyClosed = true;
  localStream.value = null;
  screenStream.value = null;
  rawStream.value = null;
  streams.value = [];
  $socketPlugin.disconnect();

  destroyMediaPipe();
};

const removeStream = (peerId, call = null) => {
  if (!peerId) return;

  if (call && peers[peerId] && peers[peerId] !== call) return;

  if (!call) clearRecall(peerId);

  const streamToRemove = streams.value.find((s) => s.peer_id === peerId);

  if (streamToRemove) {
    streams.value = streams.value.filter((s) => s.peer_id !== peerId);

    if (authUser.value.user_id === conference.value.mentor_id) {
      busyLearners.value = busyLearners.value.filter(
        (l) => l.userId !== streamToRemove.user_id,
      );
    }
  }

  if (peers[peerId]) {
    const call = peers[peerId];
    delete peers[peerId];
    try {
      call.close();
    } catch (e) {
      console.error("Error on close call:", e);
    }
  }

  if (activeMonitors?.has(peerId)) {
    const stopMonitor = activeMonitors.get(peerId);
    stopMonitor();
    activeMonitors.delete(peerId);
  }
  if (peersStats[peerId]) {
    delete peersStats[peerId];
  }

  // Пришёл "user-disconnected" с нашим же peerId: сервер выкинул эту вкладку,
  // потому что тот же пользователь зашёл с другой вкладки/устройства
  if (peerId === myPeer?.id) {
    leaveConference();
  }
};

const toggleStream = () => {
  if (localStream.value) {
    const videoTrack = localStream.value.getVideoTracks()[0];

    // Вошли только со звуком — камеры нет
    if (!videoTrack) {
      isStream.value = false;
      if (myStream.value) myStream.value.isStream = false;
      showToastOnce(
        "camera-unavailable",
        "warning",
        `${t("errors.media.camera_busy")} ${t("errors.media.audio_only")}`,
        15000,
      );
      return;
    }

    videoTrack.enabled = !videoTrack.enabled;
    isStream.value = videoTrack.enabled;

    myStream.value.isStream = isStream.value;
    if (isStream.value === true) {
      switchBackgroundMode(authUser.value.conf_bg_mode);
      setTimeout(() => {
        initMediaPipe();
      }, 500);
    } else {
      // Модель не закрываем — переиспользуем при следующем включении камеры
      stopVideoProcessing();
    }

    $socketPlugin.emit("toggle-video", {
      peerId: myPeer.id,
      isStream: isStream.value,
    });
  } else {
    notify("danger", t("errors.media.camera_error"), 10000);
  }
};

const toggleMute = () => {
  if (!localStream.value) {
    notify("danger", t("errors.media.camera_error"), 10000);
    return;
  }

  const newMutedState = !isMuted.value;
  isMuted.value = newMutedState;

  const mainAudioTrack = localStream.value.getAudioTracks()[0];
  if (mainAudioTrack) {
    mainAudioTrack.enabled = !newMutedState;
  }

  Object.values(peers).forEach((call) => {
    const peerConnection = call.peerConnection;
    if (peerConnection) {
      peerConnection.getSenders().forEach((sender) => {
        if (sender.track && sender.track.kind === "audio") {
          sender.track.enabled = !newMutedState;
        }
      });
    }
  });

  if (myStream.value) {
    myStream.value.isMuted = newMutedState;
  }

  $socketPlugin.emit("toggle-audio", {
    peerId: myPeer.id,
    isMuted: newMutedState,
  });
};

const replaceTrackInConnections = (newTrack, kind = "video") => {
  if (!newTrack || !myPeer?.connections) return;

  Object.keys(myPeer.connections).forEach((peerId) => {
    const peerConnectionArray = myPeer.connections[peerId];

    if (Array.isArray(peerConnectionArray)) {
      peerConnectionArray.forEach((mediaConnection) => {
        const pc = mediaConnection?.peerConnection;

        if (pc && pc.connectionState !== "closed") {
          const sender = pc.getSenders().find((s) => {
            if (s.track) {
              return s.track.kind === kind;
            }
            return kind === "video";
          });

          if (sender) {
            sender.replaceTrack(newTrack).catch((err) => {
              console.error(`Ошибка замены трека для peer ${peerId}:`, err);
            });
          }
        }
      });
    }
  });
};

const attachCallListeners = (call, userData = null) => {
  call.on("stream", (remoteStream) => {
    const pushOrUpdate = () => {
      const userId = userData?.userId || call.metadata?.userId;
      const userInfo = userData?.userInfo || call.metadata?.userInfo;
      const isStream = userData?.isStream ?? call.metadata?.isStream;
      const isMuted = userData?.isMuted ?? call.metadata?.isMuted;

      addStream(
        true,
        remoteStream,
        call.peer,
        userId,
        userInfo,
        isStream,
        isMuted,
      );
    };

    pushOrUpdate();
    remoteStream.onaddtrack = () => pushOrUpdate();
    delete recallAttempts[call.peer];
  });

  let ended = false;

  const handleCallEnded = () => {
    if (ended) return;
    ended = true;
    const droppedUnexpectedly = peers[call.peer] === call;

    removeStream(call.peer, call);

    if (droppedUnexpectedly && userData && !isExplicitlyClosed) {
      scheduleRecall(userData);
    }
  };

  call.on("close", handleCallEnded);

  call.on("error", (error) => {
    handleCallEnded();
  });

  attachNetworkMonitoring(call);
};

const attachNetworkMonitoring = (mediaConnection) => {
  const peerId = mediaConnection.peer;

  if (activeMonitors.has(peerId)) {
    activeMonitors.get(peerId)();
  }

  const stop = startNetworkMonitoring(mediaConnection, (stats) => {
    peersStats[peerId] = stats;
  });

  activeMonitors.set(peerId, stop);

  mediaConnection.on("close", () => {
    stop();
    if (activeMonitors.get(peerId) === stop) {
      activeMonitors.delete(peerId);
      delete peersStats[peerId];
    }
  });
};

const applyBitrateLimit = (call, maxBitrateKbps = 400) => {
  const pc = call.peerConnection;

  if (pc) {
    limitVideoBitrate(pc, maxBitrateKbps);

    pc.addEventListener("connectionstatechange", () => {
      if (pc.connectionState === "connected") {
        limitVideoBitrate(pc, maxBitrateKbps);
      }
    });
  }
};

const limitVideoBitrate = (peerConnection, maxBitrateKbps = 400) => {
  const senders = peerConnection.getSenders();
  const videoSender = senders.find((s) => s.track && s.track.kind === "video");

  if (videoSender) {
    const parameters = videoSender.getParameters();
    if (!parameters.encodings) parameters.encodings = [{}];

    parameters.encodings[0].maxBitrate = maxBitrateKbps * 1000;

    videoSender.setParameters(parameters).catch((err) => {
      console.error("Ошибка установки лимита битрейта:", err);
    });
  }
};

const toggleScreenSharing = async () => {
  if (!isScreenSharing.value) {
    // Телефоны и часть браузеров демонстрацию экрана не поддерживают
    if (!navigator.mediaDevices?.getDisplayMedia) {
      notify("danger", t("errors.media.screen_sharing_error"), 10000);
      return;
    }

    try {
      screenStream.value = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { max: 640 },
          height: { max: 360 },
          frameRate: { max: 10 },
        },
        audio: false,
      });
      isScreenSharing.value = true;

      replaceTrackInConnections(
        screenStream.value.getVideoTracks()[0],
        "video",
      );

      screenStream.value.getVideoTracks()[0].onended = stopScreenSharing;
    } catch (error) {
      const name = error?.name;
      const message = String(error?.message || "").toLowerCase();

      // Запрет на уровне системы (например, в macOS не разрешена запись экрана)
      if (name === "NotAllowedError" && message.includes("system")) {
        notify("warning", t("errors.media.screen_sharing_system_denied"), 12000);
        return;
      }

      // Пользователь сам нажал «Отмена» в окне выбора экрана — это не ошибка
      if (name === "NotAllowedError" || name === "AbortError") return;

      notify("danger", t("errors.media.screen_sharing_error"), 10000);
    }
  } else {
    stopScreenSharing();
  }
};

const stopScreenSharing = () => {
  isScreenSharing.value = false;
  const cameraTrack = localStream.value?.getVideoTracks()[0];
  if (cameraTrack) replaceTrackInConnections(cameraTrack, "video");

  screenStream.value?.getTracks().forEach((track) => track.stop());
  screenStream.value = null;
};

const loadMicrophones = async () => {
  let devices = await navigator.mediaDevices.enumerateDevices();

  // Без разрешения на микрофон названия устройств пустые — тогда один раз
  // запрашиваем доступ и СРАЗУ освобождаем микрофон. Раньше захват здесь
  // никогда не останавливался: при каждом devicechange (наушники, Bluetooth)
  // открывался ещё один параллельный захват того же микрофона.
  if (devices.some((d) => d.kind === "audioinput" && !d.label)) {
    const permissionStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
    });
    permissionStream.getTracks().forEach((track) => track.stop());
    devices = await navigator.mediaDevices.enumerateDevices();
  }

  microphones.value = [];

  devices.forEach((d) => {
    if (d.kind !== "audioinput") return;
    if (d.deviceId === "default" || d.deviceId === "communications") return;

    if (!microphones.value.some((m) => m.groupId === d.groupId)) {
      microphones.value.push(d);
    }
  });

  const savedId = localStorage.getItem("micdeviceid");

  if (savedId && microphones.value.some((m) => m.deviceId === savedId)) {
    selectedMicrophoneId.value = savedId;
  } else if (microphones.value.length > 0) {
    selectedMicrophoneId.value = microphones.value[0].deviceId;
    localStorage.setItem("micdeviceid", selectedMicrophoneId.value);
  } else {
    selectedMicrophoneId.value = null;
  }
};

// --- Восстановление микрофона ---
// Входящий звонок или другое приложение (WhatsApp и т.п.) забирает микрофон:
// на iOS аудиотрек становится "ended", на Android — muted и часто так и
// остаётся. Видео при этом продолжает идти, а собеседники слышат тишину.
// Следим за треком и при необходимости захватываем микрофон заново,
// подменяя трек во всех соединениях через replaceTrack (без перезвона).
const MIC_CHECK_DELAY_MS = 1500; // короткий mute (iOS при возврате во вкладку) проходит сам
const MAX_MIC_RESTART_ATTEMPTS = 3;
let watchedAudioTrack = null;
let micCheckTimer = null;
let micRestartInProgress = false;
let micRestartAttempts = 0;
let micLostToastId = null;

const isAudioTrackBroken = () => {
  const track = localStream.value?.getAudioTracks()[0];
  return !track || track.readyState === "ended" || track.muted;
};

const clearMicCheck = () => {
  if (micCheckTimer) {
    clearTimeout(micCheckTimer);
    micCheckTimer = null;
  }
};

const scheduleMicrophoneCheck = () => {
  clearMicCheck();
  micCheckTimer = setTimeout(() => {
    micCheckTimer = null;
    if (!document.hidden && isAudioTrackBroken()) restartMicrophone();
  }, MIC_CHECK_DELAY_MS);
};

const hideMicLostToast = () => {
  if (micLostToastId !== null) {
    toast.dismiss(micLostToastId);
    micLostToastId = null;
  }
};

// Автоматически вернуть микрофон не получилось (например, iOS требует
// действия пользователя) — просим нажать на тост
const showMicLostToast = () => {
  if (micLostToastId !== null || isExplicitlyClosed) return;
  micLostToastId = toast(t("errors.media.microphone_lost"), {
    toastClassName: notifyClasses("danger", true),
    icon: "pi pi-microphone",
    timeout: false,
    closeOnClick: true,
    onClick: () => {
      micLostToastId = null;
      micRestartAttempts = 0;
      restartMicrophone();
    },
    onClose: () => {
      micLostToastId = null;
    },
  });
};

const onAudioTrackEnded = () => {
  // В фоне (идёт звонок) захватить микрофон всё равно не получится —
  // проверим при возврате во вкладку
  if (document.hidden) return;
  restartMicrophone();
};

const onAudioTrackMute = () => {
  if (document.hidden) return;
  scheduleMicrophoneCheck();
};

const onAudioTrackUnmute = () => {
  clearMicCheck();
  micRestartAttempts = 0;
  hideMicLostToast();
};

const unwatchAudioTrack = () => {
  if (watchedAudioTrack) {
    watchedAudioTrack.removeEventListener("ended", onAudioTrackEnded);
    watchedAudioTrack.removeEventListener("mute", onAudioTrackMute);
    watchedAudioTrack.removeEventListener("unmute", onAudioTrackUnmute);
    watchedAudioTrack = null;
  }
  clearMicCheck();
};

const watchAudioTrack = (track) => {
  unwatchAudioTrack();
  if (!track) return;
  watchedAudioTrack = track;
  track.addEventListener("ended", onAudioTrackEnded);
  track.addEventListener("mute", onAudioTrackMute);
  track.addEventListener("unmute", onAudioTrackUnmute);
};

// Новый аудиотрек с выбранного микрофона; если он недоступен — с любого
const acquireAudioTrack = async (deviceId) => {
  const base = { echoCancellation: true, noiseSuppression: true };

  if (deviceId) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { ...base, deviceId: { exact: deviceId } },
        video: false,
      });
      return stream.getAudioTracks()[0];
    } catch (err) {
      console.warn("Выбранный микрофон недоступен, берём любой:", err);
    }
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: base,
    video: false,
  });
  return stream.getAudioTracks()[0];
};

// Подменить аудиотрек в локальном потоке и во всех соединениях
const applyAudioTrack = (newTrack) => {
  newTrack.enabled = !isMuted.value; // сохраняем ручной mute пользователя

  replaceTrackInConnections(newTrack, "audio");

  const stream = localStream.value;
  stream.getAudioTracks().forEach((oldTrack) => {
    if (oldTrack === newTrack) return;
    oldTrack.stop();
    stream.removeTrack(oldTrack);
  });
  stream.addTrack(newTrack);

  watchAudioTrack(newTrack);
};

const restartMicrophone = async () => {
  if (micRestartInProgress || isExplicitlyClosed || !localStream.value) return;
  // Вошли без микрофона (только видео) — восстанавливать нечего
  if (localStream.value.getAudioTracks().length === 0) return;

  if (micRestartAttempts >= MAX_MIC_RESTART_ATTEMPTS) {
    showMicLostToast();
    return;
  }

  micRestartInProgress = true;
  micRestartAttempts++;
  clearMicCheck();

  try {
    const newTrack = await acquireAudioTrack(selectedMicrophoneId.value);

    if (isExplicitlyClosed || !localStream.value) {
      newTrack.stop();
      return;
    }

    applyAudioTrack(newTrack);
    console.warn("Микрофон перезахвачен");

    if (newTrack.muted) {
      // Микрофон всё ещё занят (звонок не закончился) — попробуем ещё раз
      scheduleMicrophoneCheck();
    } else {
      micRestartAttempts = 0;
      hideMicLostToast();
    }
  } catch (err) {
    console.error("Не удалось перезахватить микрофон:", err);
    showMicLostToast();
  } finally {
    micRestartInProgress = false;
  }
};

// --- Детектор «цифровой тишины» ---
// VoIP-звонки (WhatsApp, Telegram) часто не помечают наш трек как ended/muted:
// он остаётся «живым», но после звонка отдаёт ровно нули. Живой микрофон
// даже в тихой комнате даёт шум, поэтому totalAudioEnergy исходящего аудио
// всегда растёт. Если она не меняется несколько проверок подряд — микрофон
// мёртвый, перезахватываем.
const SILENCE_CHECK_INTERVAL_MS = 2000;
const SILENCE_CHECKS_BEFORE_RESTART = 3; // ~6 сек. полной тишины
const SILENCE_RESTART_COOLDOWN_MS = 20000;
let silenceWatchdogId = null;
let lastAudioEnergy = null;
let silentChecks = 0;
let lastSilenceRestartAt = 0;

const resetSilenceState = () => {
  lastAudioEnergy = null;
  silentChecks = 0;
};

// Статистика "media-source" нашего аудиотрека (audioLevel, totalAudioEnergy)
// из любого активного соединения. null — не с кем соединены или браузер
// такую статистику не отдаёт.
const getOutgoingAudioStats = async () => {
  const track = localStream.value?.getAudioTracks()[0];
  if (!track || !myPeer?.connections) return null;

  for (const connections of Object.values(myPeer.connections)) {
    for (const connection of connections || []) {
      const pc = connection?.peerConnection;
      if (!pc || pc.connectionState !== "connected") continue;

      const sender = pc.getSenders().find((s) => s.track === track);
      if (!sender) continue;

      const report = await sender.getStats();
      for (const stat of report.values()) {
        if (stat.type === "media-source" && stat.kind === "audio") {
          return stat;
        }
      }
      return null;
    }
  }
  return null;
};

const getOutgoingAudioEnergy = async () => {
  const stat = await getOutgoingAudioStats();
  return typeof stat?.totalAudioEnergy === "number"
    ? stat.totalAudioEnergy
    : null;
};

const checkMicrophoneSilence = async () => {
  // Выключенный пользователем микрофон (enabled = false) тоже даёт нули
  if (
    document.hidden ||
    isMuted.value ||
    micRestartInProgress ||
    isExplicitlyClosed
  ) {
    resetSilenceState();
    return;
  }

  let energy = null;
  try {
    energy = await getOutgoingAudioEnergy();
  } catch {
    energy = null;
  }

  if (energy === null) {
    resetSilenceState();
    return;
  }

  silentChecks =
    lastAudioEnergy !== null && energy === lastAudioEnergy
      ? silentChecks + 1
      : 0;
  lastAudioEnergy = energy;

  if (
    silentChecks >= SILENCE_CHECKS_BEFORE_RESTART &&
    Date.now() - lastSilenceRestartAt > SILENCE_RESTART_COOLDOWN_MS
  ) {
    console.warn("Микрофон отдаёт полную тишину — перезахватываем");
    lastSilenceRestartAt = Date.now();
    resetSilenceState();
    micRestartAttempts = 0;
    restartMicrophone();
  }
};

const startSilenceWatchdog = () => {
  stopSilenceWatchdog();
  silenceWatchdogId = setInterval(
    checkMicrophoneSilence,
    SILENCE_CHECK_INTERVAL_MS,
  );
};

const stopSilenceWatchdog = () => {
  if (silenceWatchdogId) {
    clearInterval(silenceWatchdogId);
    silenceWatchdogId = null;
  }
  resetSilenceState();
};

// После прерывания (звонок, другое приложение) iOS может поставить
// воспроизведение удалённых видео на паузу — тогда уже мы не слышим других
const resumeRemoteMedia = () => {
  document.querySelectorAll("video").forEach((video) => {
    if (video.srcObject && video.paused) video.play().catch(() => {});
  });
};

const switchMicrophone = async (micDeviceId) => {
  selectedMicrophoneId.value = micDeviceId;
  localStorage.setItem("micdeviceid", micDeviceId);

  if (!localStream.value) return;

  try {
    const newTrack = await acquireAudioTrack(micDeviceId);
    applyAudioTrack(newTrack);
    micRestartAttempts = 0;
    hideMicLostToast();
  } catch (err) {
    console.error("Не удалось переключить микрофон:", err);
    notify("danger", t("errors.media.camera_error"), 10000);
  }
};

// --- Индикатор «говорит сейчас» ---
// Громкость каждого аудиопотока браузер уже считает внутри WebRTC, поэтому
// не нужны ни AudioContext/AudioWorklet (сотни сообщений в секунду и
// перерисовок), ни пересылка громкости через сокет-сервер:
//  - удалённые: receiver.getSynchronizationSources()[0].audioLevel;
//  - свой микрофон: audioLevel из статистики отправителя.
// Опрашиваем несколько раз в секунду и меняем реактивный флаг speaking
// только при его переключении — Vue перерисовывает плитку пару раз за фразу.
const SPEAKING_CHECK_INTERVAL_MS = 300;
const SPEAKING_THRESHOLD = 0.05; // audioLevel 0…1; фоновый шум после шумоподавления ниже
const SPEAKING_HOLD_MS = 700; // не гасим рамку в паузах между словами
let speakingMonitorId = null;
let speakingCheckInProgress = false;
const lastLoudAt = {}; // peer_id -> время последнего громкого замера

const getRemoteAudioLevel = (peerId) => {
  const pc = peers[peerId]?.peerConnection;
  if (!pc || pc.connectionState === "closed") return 0;

  const receiver = pc
    .getReceivers()
    .find((r) => r.track?.kind === "audio");
  const source = receiver?.getSynchronizationSources?.()[0];
  return source?.audioLevel ?? 0;
};

const getLocalAudioLevel = async () => {
  if (isMuted.value) return 0;
  try {
    const stat = await getOutgoingAudioStats();
    return stat?.audioLevel ?? 0;
  } catch {
    return 0;
  }
};

const applySpeaking = (stream, level, now) => {
  if (level >= SPEAKING_THRESHOLD) lastLoudAt[stream.peer_id] = now;

  const speaking =
    !stream.isMuted && now - (lastLoudAt[stream.peer_id] || 0) < SPEAKING_HOLD_MS;

  if (stream.speaking !== speaking) stream.speaking = speaking;
};

const checkSpeaking = async () => {
  if (document.hidden || speakingCheckInProgress) return;
  speakingCheckInProgress = true;

  try {
    const localLevel = await getLocalAudioLevel();
    const now = Date.now();

    for (const stream of streams.value) {
      const level = stream.remote
        ? getRemoteAudioLevel(stream.peer_id)
        : localLevel;
      applySpeaking(stream, level, now);
    }
  } finally {
    speakingCheckInProgress = false;
  }
};

const startSpeakingMonitor = () => {
  stopSpeakingMonitor();
  speakingMonitorId = setInterval(checkSpeaking, SPEAKING_CHECK_INTERVAL_MS);
};

const stopSpeakingMonitor = () => {
  if (speakingMonitorId) {
    clearInterval(speakingMonitorId);
    speakingMonitorId = null;
  }
  speakingCheckInProgress = false;
  Object.keys(lastLoudAt).forEach((key) => delete lastLoudAt[key]);
};

// ===== Чат =====
// История хранится на сервере сокетов (в комнате): после перезагрузки,
// переподключения или для вошедшего позже она подгружается (chat:history).
// id и время ставит сервер; client_id — наш id, по нему сверяем, дошло ли
// сообщение, и досылаем недошедшие после переподключения без дублей.
const newClientId = () =>
  (globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) + Math.random().toString(36).slice(2)).slice(0, 36);

// Время — в часовом поясе того, кто читает (старые сообщения — строкой time)
const formatChatTime = (item) => {
  if (!item.sent_at) return item.time || "";
  const d = new Date(item.sent_at);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

const emitChatMessage = (local) => {
  $socketPlugin.emit(
    "message",
    {
      client_id: local.client_id,
      user_id: local.user_id,
      userInfo: local.userInfo,
      message: local.message,
    },
    // Сервер подтвердил — заменяем черновик сохранённым (с id и временем)
    (saved) => {
      const index = messages.value.findIndex(
        (m) => m.client_id === saved?.client_id,
      );
      if (index !== -1) messages.value[index] = saved;
    },
  );
};

const sendMessage = () => {
  const text = message.value.trim();
  if (text === "") return;

  const local = {
    client_id: newClientId(),
    user_id: authUser.value.user_id,
    userInfo: authUserInfo,
    message: text,
    sent_at: Date.now(),
    pending: true,
  };

  messages.value.push(local);
  emitChatMessage(local);
  message.value = "";
  nextTick(autoGrowChatInput);
  scrollChatToBottom();
};

const addIncomingMessage = (data) => {
  if (!data) return false;
  const duplicate = messages.value.some(
    (m) => (data.id && m.id === data.id) || (data.client_id && m.client_id === data.client_id),
  );
  if (duplicate) return false;
  messages.value.push(data);
  return true;
};

// История с сервера — после входа в комнату (в т.ч. повторного)
const loadChatHistory = () => {
  $socketPlugin.emit("chat:history", (res) => {
    if (!res || res.joined === false) return;
    const history = Array.isArray(res.messages) ? res.messages : [];
    const known = new Set(history.map((m) => m.client_id).filter(Boolean));

    // Свои, которые сервер так и не получил (связь пропадала), — дошлём
    const unsent = messages.value.filter(
      (m) => m.pending && !known.has(m.client_id),
    );

    messages.value = [...history, ...unsent];
    unsent.forEach(emitChatMessage);
  });
};

const debounceConferenceSettings = debounceHandler(
  () => setUserConferenceSettings(),
  1000,
);

const reloadPage = () => {
  window.location.reload();
};

const handleForceDisconnect = () => {
  notify("warning", t("errors.server.force_disconnect"), 10000);

  errorMessage.value = {
    message: t("errors.server.force_disconnect"),
    pending: false,
  };

  leaveConference();
};

// Именованные функции, чтобы removeEventListener снимал именно их
const handleDeviceChange = () => {
  loadMicrophones();
};

const handleBeforeUnload = (event) => {
  event.preventDefault();
  event.returnValue = "";
  return "";
};

onMounted(() => {
  navigator.mediaDevices.addEventListener("devicechange", handleDeviceChange);
  window.addEventListener("beforeunload", handleBeforeUnload);
  window.addEventListener("pagehide", releaseLocalMedia);

  getConference();
});

onBeforeUnmount(() => {
  navigator.mediaDevices.removeEventListener("devicechange", handleDeviceChange);
  window.removeEventListener("beforeunload", handleBeforeUnload);
  window.removeEventListener("pagehide", releaseLocalMedia);

  if (localStream.value) {
    leaveConference();
  }

  activeMonitors.forEach((stop) => stop());
  activeMonitors.clear();
});
</script>