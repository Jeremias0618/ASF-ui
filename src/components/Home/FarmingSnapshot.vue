<template>
  <div class="home2-farming-strip" :class="`is-${stripTone}`">
    <div class="home2-farming-strip__status">
      <span class="home2-farming-strip__icon" aria-hidden="true">
        <FontAwesomeIcon :icon="statusIcon" fixedWidth></FontAwesomeIcon>
      </span>
      <span class="home2-farming-strip__title">{{ statusLabel }}</span>
    </div>

    <div v-if="hasQueue" class="home2-farming-strip__metrics">
      <span class="home2-farming-strip__pill">
        <FontAwesomeIcon icon="layer-group" fixedWidth aria-hidden="true"></FontAwesomeIcon>
        <strong>{{ gamesRemaining }}</strong>
        <span>{{ $t('farming-info-games') }}</span>
      </span>
      <span class="home2-farming-strip__pill">
        <FontAwesomeIcon icon="clone" fixedWidth aria-hidden="true"></FontAwesomeIcon>
        <strong>{{ cardsRemaining }}</strong>
        <span>{{ $t('farming-info-cards') }}</span>
      </span>
      <span v-if="formattedTimeRemaining" class="home2-farming-strip__pill">
        <FontAwesomeIcon icon="clock" fixedWidth aria-hidden="true"></FontAwesomeIcon>
        <strong>{{ formattedTimeRemaining }}</strong>
        <span>{{ $t('farming-info-time') }}</span>
      </span>
    </div>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import humanizeDuration from 'humanize-duration';
  import getLocaleForHD from '../../utils/getLocaleForHD';

  export default {
    name: 'HomeFarmingSnapshot',
    computed: {
      ...mapGetters({
        botsFarmingCount: 'bots/botsFarmingCount',
        gamesRemaining: 'bots/gamesRemaining',
        cardsRemaining: 'bots/cardsRemaining',
        timeRemainingSeconds: 'bots/timeRemaining',
      }),
      hasQueue() {
        return this.botsFarmingCount > 0 || this.gamesRemaining > 0 || this.cardsRemaining > 0;
      },
      stripTone() {
        if (this.botsFarmingCount > 0) return 'farming';
        if (this.hasQueue) return 'paused';
        return 'idle';
      },
      statusIcon() {
        if (this.botsFarmingCount > 0) return 'gamepad';
        if (this.hasQueue) return 'pause';
        return 'clock';
      },
      statusLabel() {
        if (this.botsFarmingCount > 0) return this.$t('home-farming-strip-active');
        if (this.hasQueue) return this.$t('home-farming-strip-paused');
        return this.$t('home-farming-strip-idle');
      },
      formattedTimeRemaining() {
        if (!this.timeRemainingSeconds || this.timeRemainingSeconds <= 0) return '';
        const language = getLocaleForHD();
        return humanizeDuration(this.timeRemainingSeconds * 1000, {
          language,
          largest: 2,
          round: true,
        });
      },
    },
  };
</script>

<style lang="scss">
  .home2-farming-strip {
    align-items: center;
    background: var(--h2-surface);
    border: 1px solid var(--h2-border);
    border-radius: 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    justify-content: space-between;
    padding: 10px 12px;

    &.is-farming {
      border-color: color-mix(in srgb, var(--h2-tone-green) 32%, var(--h2-border));
    }

    &.is-paused {
      border-color: color-mix(in srgb, var(--h2-tone-amber) 32%, var(--h2-border));
    }
  }

  .home2-farming-strip__status {
    align-items: center;
    display: inline-flex;
    gap: 8px;
    min-width: 0;
  }

  .home2-farming-strip__icon {
    align-items: center;
    background: var(--h2-tone-slate-bg);
    border-radius: 7px;
    color: var(--h2-tone-slate);
    display: inline-flex;
    flex-shrink: 0;
    font-size: 13px;
    height: 26px;
    justify-content: center;
    width: 26px;

    .home2-farming-strip.is-farming & {
      background: var(--h2-tone-green-bg);
      color: var(--h2-tone-green);
    }

    .home2-farming-strip.is-paused & {
      background: var(--h2-tone-amber-bg);
      color: var(--h2-tone-amber);
    }
  }

  .home2-farming-strip__title {
    color: var(--h2-muted-2);
    font-size: calc(var(--dash-secondary, 12.5px) + 0.5px);
    font-weight: 600;
  }

  .home2-farming-strip__metrics {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
  }

  .home2-farming-strip__pill {
    align-items: center;
    color: var(--h2-muted);
    display: inline-flex;
    font-size: var(--dash-secondary, 12.5px);
    font-variant-numeric: tabular-nums;
    gap: 5px;

    strong {
      color: var(--h2-ink);
      font-weight: 650;
    }
  }
</style>
