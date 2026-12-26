<template>
  <div class="form-item input-idle-games" :class="{ 'is-help-open': showDescription }">
    <input-label
      :label="label"
      :field="field"
      :hasDescription="hasDescription"
      :helpOpen="showDescription"
      @toggle-help="toggleDescription"
    ></input-label>

    <div class="form-item__value">
      <div class="input-idle-games__toolbar">
        <p class="input-idle-games__count">{{ $t('idle-editor-count', { n: value.length, max: MAX_IDLE_GAMES }) }}</p>
        <div class="input-idle-games__add">
          <input
            v-model.trim="draft"
            class="form-item__input"
            type="text"
            inputmode="numeric"
            :placeholder="$t('idle-editor-appid-placeholder')"
            :aria-label="$t('idle-editor-appid-placeholder')"
            :disabled="isFull"
            @keydown.enter.prevent="addGame"
          >
          <button type="button" class="button" :disabled="isFull" @click.prevent="addGame">
            {{ $t('add') }}
          </button>
        </div>
      </div>

      <p v-if="addError" class="form-item__error" role="alert">{{ addError }}</p>
      <p class="input-idle-games__hint">{{ $t('idle-editor-order-hint') }}</p>

      <transition-group
        v-if="value.length"
        ref="list"
        name="idle-game"
        tag="ul"
        class="input-idle-games__list"
        @dragover.prevent="onListDragOver"
      >
        <li
          v-for="(appId, index) in value"
          :key="appId"
          class="input-idle-games__row"
          :class="{ 'is-dragging': dragIndex === index, 'is-drop-target': dropIndex === index && dragIndex !== index }"
          :data-idle-app="appId"
          draggable="true"
          @dragstart="onDragStart(index, $event)"
          @dragover.prevent="onDragOver(index, $event)"
          @drop.prevent="onDrop(index)"
          @dragend="onDragEnd"
        >
          <span class="input-idle-games__handle" aria-hidden="true">
            <FontAwesomeIcon icon="grip-vertical"></FontAwesomeIcon>
          </span>
          <span class="input-idle-games__order">{{ index + 1 }}</span>
          <GameCoverImage
            class="input-idle-games__cover"
            :appId="appId"
            :name="labelFor(appId)"
            :botName="botName"
            variant="library"
            loading="lazy"
            :alt="labelFor(appId)"
          ></GameCoverImage>
          <div class="input-idle-games__body">
            <p class="input-idle-games__name" :title="labelFor(appId)">{{ labelFor(appId) }}</p>
            <p class="input-idle-games__appid">{{ $t('idle-editor-appid', { appId }) }}</p>
          </div>
          <div class="input-idle-games__actions">
            <button
              type="button"
              class="input-idle-games__icon"
              :disabled="index === 0"
              :aria-label="$t('idle-editor-move-up')"
              @click.prevent="move(index, -1, $event)"
            >
              <FontAwesomeIcon icon="arrow-up"></FontAwesomeIcon>
            </button>
            <button
              type="button"
              class="input-idle-games__icon"
              :disabled="index === value.length - 1"
              :aria-label="$t('idle-editor-move-down')"
              @click.prevent="move(index, 1, $event)"
            >
              <FontAwesomeIcon icon="arrow-down"></FontAwesomeIcon>
            </button>
            <button
              type="button"
              class="input-idle-games__icon"
              :aria-label="$t('idle-editor-remove')"
              @click.prevent="removeAt(index)"
            >
              <FontAwesomeIcon icon="times"></FontAwesomeIcon>
            </button>
          </div>
        </li>
      </transition-group>
      <p v-else class="input-idle-games__empty">{{ $t('idle-editor-empty') }}</p>

      <div class="input-idle-games__footer">
        <button
          v-if="value.length"
          type="button"
          class="button button--link"
          @click.prevent="clearAll"
        >
          {{ $t('idle-editor-remove-all') }}
        </button>
        <button
          v-if="clearedSnapshot"
          type="button"
          class="button button--link"
          @click.prevent="undoClear"
        >
          {{ $t('idle-editor-undo') }}
        </button>
      </div>
    </div>

    <input-description v-if="hasDescription" :shown="showDescription" :description="description"></input-description>
  </div>
</template>

<script>
  import Input from './Input.vue';
  import GameCoverImage from '../../../features/bot-social/components/games/cover-image.vue';
  import { MAX_IDLE_GAMES, normalizeIdleAppIds } from '../../../utils/botActivity';
  import { collectKnownNames, resolveGameNames } from '../../../utils/game-metadata';

  const UINT32_MAX = 4294967295;

  export default {
    name: 'InputIdleGames',
    components: { GameCoverImage },
    mixins: [Input],
    data() {
      return {
        MAX_IDLE_GAMES,
        draft: '',
        addError: '',
        namesByAppId: {},
        dragIndex: -1,
        dropIndex: -1,
        clearedSnapshot: null,
        namesSeq: 0,
        namesSignature: '',
      };
    },
    computed: {
      botName() {
        return this.$route.params.bot || '';
      },
      isFull() {
        return this.value.length >= MAX_IDLE_GAMES;
      },
      isValid() {
        return true;
      },
      idleNamesSignature() {
        return [...(this.value || [])].map(Number).filter(id => id > 0).sort((a, b) => a - b).join(',');
      },
    },
    watch: {
      value: {
        immediate: true,
        handler(next) {
          const normalized = normalizeIdleAppIds(next);
          if (normalized.length !== (next || []).length || normalized.some((id, index) => id !== next[index])) {
            this.value = normalized;
          }
        },
      },
      idleNamesSignature: {
        immediate: true,
        handler(signature) {
          if (signature === this.namesSignature) return;
          this.namesSignature = signature;
          this.refreshNames();
        },
      },
    },
    created() {
      this.value = normalizeIdleAppIds(this.value);
    },
    beforeDestroy() {
      this.namesSeq += 1;
    },
    methods: {
      labelFor(appId) {
        return this.namesByAppId[appId] || this.$t('bot-idle-unknown-game', { appId });
      },
      async refreshNames() {
        this.namesSeq += 1;
        const seq = this.namesSeq;
        const appIds = [...this.value];
        this.namesByAppId = {
          ...this.namesByAppId,
          ...collectKnownNames(appIds),
        };
        const names = await resolveGameNames({ botName: this.botName, appIds });
        if (seq !== this.namesSeq) return;
        this.namesByAppId = { ...this.namesByAppId, ...names };
      },
      parseAppId(raw) {
        if (!/^\d+$/.test(String(raw || ''))) return null;
        const id = Number(raw);
        if (!Number.isInteger(id) || id <= 0 || id > UINT32_MAX) return null;
        return id;
      },
      addGame() {
        this.addError = '';
        if (this.isFull) {
          this.addError = this.$t('idle-editor-limit', { max: MAX_IDLE_GAMES });
          return;
        }
        const id = this.parseAppId(this.draft);
        if (!id) {
          this.addError = this.$t('idle-editor-invalid');
          return;
        }
        if (this.value.includes(id)) {
          this.addError = this.$t('idle-editor-duplicate');
          return;
        }
        this.value = [...this.value, id];
        this.draft = '';
        this.clearedSnapshot = null;
      },
      removeAt(index) {
        const next = [...this.value];
        next.splice(index, 1);
        this.value = next;
      },
      move(index, delta, event) {
        const target = index + delta;
        if (target < 0 || target >= this.value.length) return;
        const next = [...this.value];
        const [item] = next.splice(index, 1);
        next.splice(target, 0, item);
        this.value = next;
        this.$nextTick(() => this.restoreMoveFocus(item, delta, event));
      },
      restoreMoveFocus(appId, delta, event) {
        const row = this.$el.querySelector(`[data-idle-app="${appId}"]`);
        if (!row) return;
        const buttons = row.querySelectorAll('.input-idle-games__icon');
        const button = delta < 0 ? buttons[0] : buttons[1];
        if (button && !button.disabled) button.focus();
        else if (event && event.currentTarget) event.currentTarget.focus();
      },
      clearAll() {
        if (!this.value.length) return;
        this.clearedSnapshot = [...this.value];
        this.value = [];
      },
      undoClear() {
        if (!this.clearedSnapshot) return;
        this.value = [...this.clearedSnapshot];
        this.clearedSnapshot = null;
      },
      onDragStart(index, event) {
        if (event.target && event.target.closest && event.target.closest('button')) {
          event.preventDefault();
          return;
        }
        this.dragIndex = index;
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', String(index));
          const row = event.currentTarget;
          if (row && event.dataTransfer.setDragImage) {
            event.dataTransfer.setDragImage(row, 16, 16);
          }
        }
      },
      onDragOver(index, event) {
        this.dropIndex = index;
        this.autoScrollList(event);
      },
      onListDragOver(event) {
        this.autoScrollList(event);
      },
      autoScrollList(event) {
        const list = this.$el.querySelector('.input-idle-games__list');
        if (!list || !event) return;
        const rect = list.getBoundingClientRect();
        if (event.clientY - rect.top < 28) list.scrollTop -= 14;
        else if (rect.bottom - event.clientY < 28) list.scrollTop += 14;
      },
      onDrop(index) {
        if (this.dragIndex < 0 || this.dragIndex === index) {
          this.onDragEnd();
          return;
        }
        const next = [...this.value];
        const [item] = next.splice(this.dragIndex, 1);
        next.splice(index, 0, item);
        this.value = next;
        this.onDragEnd();
      },
      onDragEnd() {
        this.dragIndex = -1;
        this.dropIndex = -1;
      },
    },
  };
</script>

<style lang="scss" scoped>
  .input-idle-games__toolbar {
    display: grid;
    gap: 0.55rem;
  }

  .input-idle-games__count,
  .input-idle-games__hint,
  .input-idle-games__empty,
  .input-idle-games__appid {
    color: var(--h2-muted-2, var(--color-text-secondary));
    font-size: 0.82rem;
    margin: 0;
  }

  .input-idle-games__add {
    display: flex;
    gap: 0.45rem;
  }

  .input-idle-games__list {
    display: grid;
    gap: 0.4rem;
    list-style: none;
    margin: 0.55rem 0 0;
    max-height: 16.5rem;
    overflow: auto;
    padding: 0;
    position: relative;
  }

  .input-idle-games__row {
    align-items: center;
    background: var(--h2-soft, rgba(15, 23, 42, 0.05));
    border: 1px solid var(--h2-border, transparent);
    border-radius: 0.55rem;
    display: grid;
    gap: 0.45rem;
    grid-template-columns: auto auto 2rem minmax(0, 1fr) auto;
    padding: 0.4rem 0.5rem;
  }

  .input-idle-games__handle {
    color: var(--h2-muted-2, inherit);
    cursor: grab;
  }

  .input-idle-games__row.is-dragging {
    box-shadow: 0 8px 18px rgba(16, 24, 40, 0.16);
    cursor: grabbing;
    opacity: 0.72;
  }

  .input-idle-games__row.is-dragging .input-idle-games__handle {
    cursor: grabbing;
  }

  .input-idle-games__row.is-drop-target {
    border-color: var(--h2-brand, var(--color-theme));
    box-shadow: inset 0 0 0 1px var(--h2-brand, var(--color-theme));
  }

  .idle-game-move {
    transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .idle-game-enter-active,
  .idle-game-leave-active {
    transition: opacity 180ms ease, transform 180ms ease;
  }

  .idle-game-enter,
  .idle-game-leave-to {
    opacity: 0;
    transform: translateY(6px);
  }

  .idle-game-leave-active {
    left: 0;
    position: absolute;
    right: 0;
    width: 100%;
  }

  @media (prefers-reduced-motion: reduce) {
    .idle-game-move,
    .idle-game-enter-active,
    .idle-game-leave-active {
      transition: none;
    }
  }

  .input-idle-games__cover {
    border-radius: 0.3rem;
    height: 2rem;
    overflow: hidden;
    width: 2rem;
  }

  .input-idle-games__name {
    color: var(--h2-ink, inherit);
    font-size: 0.88rem;
    font-weight: 600;
    margin: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .input-idle-games__actions {
    display: flex;
    gap: 0.15rem;
  }

  .input-idle-games__icon {
    appearance: none;
    background: transparent;
    border: 0;
    color: var(--h2-muted-2, inherit);
    cursor: pointer;
    padding: 0.25rem;
  }

  .input-idle-games__icon:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .input-idle-games__footer {
    display: flex;
    gap: 0.65rem;
    margin-top: 0.45rem;
  }
</style>
