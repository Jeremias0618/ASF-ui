<template>
  <div
    v-if="normalizedGames.length"
    ref="root"
    class="game-icon-stack"
    role="list"
    :aria-label="ariaLabel"
  >
    <span
      v-for="game in visibleGames"
      :key="game.appId"
      v-tooltip="labelFor(game)"
      class="game-icon-stack__item"
      role="listitem"
    >
      <FontAwesomeIcon icon="gamepad" class="game-icon-stack__fallback" aria-hidden="true"></FontAwesomeIcon>
      <GameCoverImage
        class="game-icon-stack__cover"
        :appId="game.appId"
        :name="labelFor(game)"
        :botName="botName"
        variant="library"
        loading="lazy"
        :alt="labelFor(game)"
      ></GameCoverImage>
    </span>
    <button
      v-if="hiddenCount"
      type="button"
      class="game-icon-stack__more"
      :aria-label="moreLabel"
      :title="moreLabel"
      @click.stop.prevent="onMore"
    >
      +{{ hiddenCount }}
    </button>
  </div>
</template>

<script>
  import GameCoverImage from '../../features/bot-social/components/games/cover-image.vue';
  import { peekGameName } from '../../utils/game-metadata';

  const MAX_ICONS = 6;
  const ICON_SIZE = 24;
  const ICON_GAP = 5;
  const MORE_WIDTH = 30;

  export default {
    name: 'GameIconStack',
    components: { GameCoverImage },
    props: {
      games: { type: Array, default: () => [] },
      botName: { type: String, default: '' },
      ariaLabel: { type: String, default: '' },
    },
    data() {
      return {
        limit: MAX_ICONS,
        observer: null,
      };
    },
    computed: {
      normalizedGames() {
        return (this.games || [])
          .map(game => ({
            appId: Number(game && (game.appId || game.GameID || game)),
            name: (game && (game.name || game.GameName)) || '',
          }))
          .filter(game => Number.isInteger(game.appId) && game.appId > 0);
      },
      visibleGames() {
        return this.normalizedGames.slice(0, this.limit);
      },
      hiddenCount() {
        return Math.max(0, this.normalizedGames.length - this.visibleGames.length);
      },
      moreLabel() {
        return this.$t('bot-card-games-more', { n: this.hiddenCount });
      },
    },
    watch: {
      normalizedGames() {
        this.$nextTick(() => this.measure());
      },
    },
    mounted() {
      this.measure();
      if (typeof ResizeObserver === 'function') {
        this.observer = new ResizeObserver(() => this.measure());
        this.observer.observe(this.$el);
      }
    },
    beforeDestroy() {
      if (this.observer) this.observer.disconnect();
    },
    methods: {
      labelFor(game) {
        return game.name || peekGameName(game.appId) || this.$t('bot-idle-unknown-game', { appId: game.appId });
      },
      onMore() {
        this.$emit('more');
      },
      fitCount(width, reserveMore) {
        const usable = reserveMore ? width - MORE_WIDTH - ICON_GAP : width;
        if (usable <= 0) return 1;
        return Math.max(1, Math.floor((usable + ICON_GAP) / (ICON_SIZE + ICON_GAP)));
      },
      measure() {
        const width = (this.$el && this.$el.clientWidth) || 0;
        const total = this.normalizedGames.length;
        if (!total) {
          this.limit = 0;
          return;
        }
        if (!width) {
          this.limit = Math.min(MAX_ICONS, total);
          return;
        }

        const withoutMore = Math.min(MAX_ICONS, total, this.fitCount(width, false));
        if (withoutMore >= total) {
          this.limit = total;
          return;
        }

        this.limit = Math.min(MAX_ICONS, total - 1, this.fitCount(width, true));
      },
    },
  };
</script>

<style lang="scss" scoped>
  .game-icon-stack {
    align-items: center;
    display: flex;
    flex-wrap: nowrap;
    gap: 5px;
    min-width: 0;
    width: 100%;
  }

  .game-icon-stack__item {
    background: var(--h2-soft, rgba(15, 23, 42, 0.08));
    border-radius: 6px;
    display: block;
    flex: 0 0 auto;
    height: 24px;
    overflow: hidden;
    position: relative;
    width: 24px;
  }

  .game-icon-stack__fallback {
    color: var(--h2-muted-2, var(--color-text-secondary));
    font-size: 0.7rem;
    left: 50%;
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
  }

  .game-icon-stack__cover {
    display: block;
    height: 24px;
    position: relative;
    width: 24px;
    z-index: 1;
  }

  .game-icon-stack__cover ::v-deep .game-cover-img.is-fallback {
    background: transparent;
  }

  .game-icon-stack__cover ::v-deep .game-cover-img__placeholder {
    font-size: 0;
  }

  .game-icon-stack__more {
    appearance: none;
    background: var(--h2-soft, rgba(15, 23, 42, 0.08));
    border: 0;
    border-radius: 6px;
    color: var(--h2-ink, inherit);
    cursor: pointer;
    flex: 0 0 auto;
    font: inherit;
    font-size: 11px;
    font-weight: 700;
    height: 24px;
    min-width: 24px;
    padding: 0 0.28rem;
  }

  .game-icon-stack__more:focus-visible {
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--h2-brand, var(--color-theme)) 40%, transparent);
    outline: none;
  }
</style>
