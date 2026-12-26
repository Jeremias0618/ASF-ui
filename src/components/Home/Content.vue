<template>
  <div class="home2-dashboard">
    <header class="home2-dash-header">
      <div class="home2-dash-header__intro">
        <div class="home2-dash-header__title-row">
          <h1 class="home2-dash-header__title">{{ $t('home2-nav-dashboard') }}</h1>
          <span class="home2-status-pill" :class="`is-${ipcHeaderBadge.tone}`">
            <span class="home2-status-pill__dot" aria-hidden="true"></span>
            <span>{{ ipcHeaderBadge.label }}</span>
          </span>
          <span v-if="instanceChip" class="home2-dash-header__chip">{{ instanceChip }}</span>
        </div>
        <p class="home2-dash-header__sub">{{ $t('home-dash-subtitle') }}</p>
      </div>

      <div class="home2-dash-header__actions">
        <router-link
          class="home2-btn home2-btn--primary"
          :to="bots.length ? { name: 'bots' } : { name: 'bot-create' }"
        >
          <FontAwesomeIcon :icon="bots.length ? 'users' : 'plus'" fixedWidth aria-hidden="true"></FontAwesomeIcon>
          <span>{{ bots.length ? $t('home-callout-bots-action') : $t('home-callout-empty-action') }}</span>
        </router-link>
        <router-link class="home2-btn home2-btn--accent" :to="{ name: 'multi-action' }">
          <FontAwesomeIcon icon="layer-group" fixedWidth aria-hidden="true"></FontAwesomeIcon>
          <span>{{ $t('bulk-actions') }}</span>
        </router-link>
        <router-link class="home2-btn home2-btn--ghost" :to="{ name: 'commands' }">
          <FontAwesomeIcon icon="laptop" fixedWidth aria-hidden="true"></FontAwesomeIcon>
          <span>{{ $t('commands') }}</span>
        </router-link>
        <router-link class="home2-btn home2-btn--ghost" :to="{ name: 'log' }">
          <FontAwesomeIcon icon="file-alt" fixedWidth aria-hidden="true"></FontAwesomeIcon>
          <span>{{ $t('log') }}</span>
        </router-link>
      </div>
    </header>

    <div
      v-if="ipcState === 'disconnected'"
      class="home2-ipc-alert"
      :class="{ 'is-stale': hasStaleData }"
      role="status"
    >
      <FontAwesomeIcon icon="exclamation-triangle" fixedWidth aria-hidden="true"></FontAwesomeIcon>
      <span>{{ hasStaleData ? $t('home-ipc-stale-banner') : $t('home-ipc-unavailable-banner') }}</span>
    </div>

    <section class="home2-kpi-grid" :aria-label="$t('home2-nav-dashboard')">
      <article
        v-for="kpi in kpis"
        :key="kpi.id"
        class="home2-kpi"
        :class="[`tone--${kpi.tone}`, { 'is-textual': kpi.textual }]"
      >
        <div class="home2-kpi__icon" aria-hidden="true">
          <FontAwesomeIcon :icon="kpi.icon" fixedWidth></FontAwesomeIcon>
        </div>
        <div class="home2-kpi__body">
          <p class="home2-kpi__label">{{ kpi.label }}</p>
          <p class="home2-kpi__value">
            <HomeUptimeText v-if="kpi.isUptime" compact :ipcState="ipcState"></HomeUptimeText>
            <template v-else>{{ kpi.value }}</template>
          </p>
          <p class="home2-kpi__meta">{{ kpi.meta }}</p>
        </div>
      </article>
    </section>

    <div class="home2-main-split">
      <HomeBotShortcuts
        :ipcState="ipcState"
        :hasStaleData="hasStaleData"
      ></HomeBotShortcuts>

      <HomeStatusCallout
        :ipcState="ipcState"
        :hasStaleData="hasStaleData"
      ></HomeStatusCallout>
    </div>

    <HomeQuickAccess></HomeQuickAccess>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import humanizeDuration from 'humanize-duration';
  import { STATUS } from '../../utils/getStatus';
  import getLocaleForHD from '../../utils/getLocaleForHD';
  import HomeBotShortcuts from './BotShortcuts.vue';
  import HomeStatusCallout from './StatusCallout.vue';
  import HomeQuickAccess from './QuickAccess.vue';
  import HomeUptimeText from './uptime-text';

  export default {
    name: 'HomeContent',
    components: {
      HomeBotShortcuts,
      HomeStatusCallout,
      HomeQuickAccess,
      HomeUptimeText,
    },
    computed: {
      ...mapGetters({
        authStatus: 'auth/status',
        bots: 'bots/bots',
        botsConnectedCount: 'bots/botsConnectedCount',
        botsFarmingCount: 'bots/botsFarmingCount',
        gamesRemaining: 'bots/gamesRemaining',
        cardsRemaining: 'bots/cardsRemaining',
        timeRemainingSeconds: 'bots/timeRemaining',
        version: 'asf/version',
        buildVariant: 'asf/buildVariant',
        memory: 'asf/memory',
      }),
      ipcState() {
        if (this.authStatus === STATUS.AUTHENTICATED) {
          return this.version ? 'connected' : 'loading';
        }
        return 'disconnected';
      },
      hasStaleData() {
        return this.ipcState === 'disconnected' && Boolean(this.version);
      },
      hasLiveOrCachedData() {
        return this.ipcState === 'connected' || this.hasStaleData;
      },
      stateFallbackText() {
        return this.ipcState === 'loading'
          ? this.$t('home-state-loading')
          : this.$t('home-state-unavailable');
      },
      ipcHeaderBadge() {
        if (this.ipcState === 'connected') {
          return { tone: 'green', label: this.$t('home-ipc-connected') };
        }
        if (this.ipcState === 'loading') {
          return { tone: 'blue', label: this.$t('home-ipc-loading') };
        }
        return {
          tone: this.hasStaleData ? 'amber' : 'red',
          label: this.$t('home-ipc-disconnected'),
        };
      },
      instanceChip() {
        if (!this.version) return '';
        return this.buildVariant ? `ASF ${this.version} · ${this.buildVariant}` : `ASF ${this.version}`;
      },
      farmingEtaShort() {
        if (!this.timeRemainingSeconds || this.timeRemainingSeconds <= 0) return '';
        const language = getLocaleForHD();
        return humanizeDuration(this.timeRemainingSeconds * 1000, {
          language,
          largest: 2,
          round: true,
        });
      },
      kpis() {
        return [
          this.buildConnectedBotsKpi(),
          this.buildFarmingBotsKpi(),
          this.buildGamesRemainingKpi(),
          this.buildCardsRemainingKpi(),
          this.buildMemoryKpi(),
          this.buildUptimeKpi(),
        ];
      },
    },
    methods: {
      staleSuffix(text) {
        return this.hasStaleData ? `${text} · ${this.$t('home-state-stale')}` : text;
      },
      buildConnectedBotsKpi() {
        const label = this.$t('home-kpi-bots-connected');
        if (!this.hasLiveOrCachedData) {
          return {
            id: 'bots',
            icon: 'users',
            tone: 'brand',
            label,
            value: this.stateFallbackText,
            meta: this.$t('home-instance-ipc'),
            textual: true,
          };
        }

        const total = this.bots.length;
        const online = this.botsConnectedCount;
        let meta = this.$t('home-kpi-bots-none');
        if (total > 0) {
          meta = online === total
            ? this.$t('home-kpi-bots-all-online')
            : this.$t('home-kpi-bots-partial', { online, rest: total - online });
        }

        return {
          id: 'bots',
          icon: 'users',
          tone: 'brand',
          label,
          value: total > 0 ? `${online} / ${total}` : '0',
          meta: this.staleSuffix(meta),
          textual: false,
        };
      },
      buildFarmingBotsKpi() {
        const label = this.$t('home-metric-farming');
        if (!this.hasLiveOrCachedData) {
          return {
            id: 'farming',
            icon: 'gamepad',
            tone: 'green',
            label,
            value: this.stateFallbackText,
            meta: this.$t('home-instance-ipc'),
            textual: true,
          };
        }

        const count = this.botsFarmingCount;
        const meta = count > 0
          ? this.$t('home-kpi-farming-active', { n: count })
          : this.$t('home-kpi-farming-idle');

        return {
          id: 'farming',
          icon: 'gamepad',
          tone: 'green',
          label,
          value: String(count),
          meta: this.staleSuffix(meta),
          textual: false,
        };
      },
      buildGamesRemainingKpi() {
        const label = this.$t('home-kpi-games-label');
        if (!this.hasLiveOrCachedData) {
          return {
            id: 'games',
            icon: 'layer-group',
            tone: 'blue',
            label,
            value: this.stateFallbackText,
            meta: this.$t('home-instance-ipc'),
            textual: true,
          };
        }

        const hasActivity = this.botsFarmingCount > 0 || this.gamesRemaining > 0;
        if (!hasActivity) {
          return {
            id: 'games',
            icon: 'layer-group',
            tone: 'blue',
            label,
            value: this.$t('home-state-no-activity'),
            meta: this.staleSuffix(this.$t('home-kpi-games-empty')),
            textual: true,
          };
        }

        const meta = this.botsFarmingCount > 0
          ? this.$t('home-kpi-games-active')
          : this.$t('home-kpi-games-queued');

        return {
          id: 'games',
          icon: 'layer-group',
          tone: 'blue',
          label,
          value: String(this.gamesRemaining),
          meta: this.staleSuffix(meta),
          textual: false,
        };
      },
      buildCardsRemainingKpi() {
        const label = this.$t('home-kpi-cards-label');
        if (!this.hasLiveOrCachedData) {
          return {
            id: 'cards',
            icon: 'clone',
            tone: 'purple',
            label,
            value: this.stateFallbackText,
            meta: this.$t('home-instance-ipc'),
            textual: true,
          };
        }

        const hasActivity = this.botsFarmingCount > 0 || this.cardsRemaining > 0;
        if (!hasActivity) {
          return {
            id: 'cards',
            icon: 'clone',
            tone: 'purple',
            label,
            value: this.$t('home-state-no-activity'),
            meta: this.staleSuffix(this.$t('home-kpi-cards-empty')),
            textual: true,
          };
        }

        const meta = (this.botsFarmingCount > 0 && this.farmingEtaShort)
          ? this.$t('home-kpi-cards-eta', { time: this.farmingEtaShort })
          : this.$t('home-kpi-cards-queued');

        return {
          id: 'cards',
          icon: 'clone',
          tone: 'purple',
          label,
          value: String(this.cardsRemaining),
          meta: this.staleSuffix(meta),
          textual: false,
        };
      },
      buildMemoryKpi() {
        const label = this.$t('home-memory');
        if (!this.hasLiveOrCachedData) {
          return {
            id: 'memory',
            icon: 'memory',
            tone: 'cyan',
            label,
            value: this.stateFallbackText,
            meta: this.$t('home-instance-ipc'),
            textual: true,
          };
        }

        return {
          id: 'memory',
          icon: 'memory',
          tone: 'cyan',
          label,
          value: this.memory,
          meta: this.staleSuffix(this.$t('home-kpi-memory-sub')),
          textual: false,
        };
      },
      buildUptimeKpi() {
        return {
          id: 'uptime',
          icon: 'clock',
          tone: 'amber',
          label: this.$t('home-uptime'),
          value: '',
          meta: this.staleSuffix(this.$t('home-kpi-uptime-sub')),
          textual: !this.hasLiveOrCachedData,
          isUptime: true,
        };
      },
    },
  };
</script>

<style lang="scss">
  .home2-dashboard {
    --dash-gap: 16px;
    --dash-title-size: 22px;
    --dash-section-title: 16px;
    --dash-kpi-value: 25px;
    --dash-kpi-value-text: 18px;
    --dash-kpi-label: 12.5px;
    --dash-secondary: 12.5px;
    --dash-kpi-icon-font: 22px;
    --dash-kpi-icon-box: 46px;
    --dash-bot-avatar: 44px;
    --dash-bot-min-h: 64px;

    box-sizing: border-box;
    container-name: dashboard;
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--dash-gap);
    margin: 0;
    max-width: none;
    min-width: 0;
    width: 100%;

    @media screen and (min-width: 768px) {
      --dash-gap: 20px;
      --dash-title-size: 24px;
      --dash-kpi-value: 26px;
    }

    @media screen and (min-width: 2150px) {
      --dash-gap: 22px;
      --dash-title-size: 28px;
      --dash-section-title: 18px;
      --dash-kpi-value: 31px;
      --dash-kpi-value-text: 21px;
      --dash-kpi-label: 14px;
      --dash-secondary: 13.5px;
      --dash-kpi-icon-font: 24px;
      --dash-kpi-icon-box: 50px;
      --dash-bot-avatar: 48px;
      --dash-bot-min-h: 72px;
    }
  }

  /* Scale tokens based on actual available width after sidebar expand/collapse */
  @container dashboard (min-width: 1850px) {
    .home2-dash-header,
    .home2-kpi-grid,
    .home2-main-split,
    .home2-panel {
      --dash-gap: 22px;
      --dash-title-size: 28px;
      --dash-section-title: 18px;
      --dash-kpi-value: 31px;
      --dash-kpi-value-text: 21px;
      --dash-kpi-label: 14px;
      --dash-secondary: 13.5px;
      --dash-kpi-icon-font: 24px;
      --dash-kpi-icon-box: 50px;
      --dash-bot-avatar: 48px;
      --dash-bot-min-h: 72px;
    }
  }

  /* Compact operational header */
  .home2-dash-header {
    align-items: center;
    background: var(--h2-shell);
    border: 1px solid var(--h2-border);
    border-radius: 14px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
    display: flex;
    flex-wrap: wrap;
    gap: 14px 20px;
    justify-content: space-between;
    padding: 16px 20px;
  }

  @container dashboard (min-width: 1850px) {
    .home2-dash-header {
      padding: 18px 24px;
    }
  }

  .home2-dash-header__intro {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .home2-dash-header__title-row {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 10px;
  }

  .home2-dash-header__title {
    color: var(--h2-ink);
    font-size: var(--dash-title-size);
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.2;
    margin: 0;
  }

  .home2-dash-header__chip {
    background: var(--h2-soft);
    border: 1px solid var(--h2-border);
    border-radius: 999px;
    color: var(--h2-muted-2);
    font-family: var(--h2-font-mono);
    font-size: var(--dash-secondary);
    font-weight: 500;
    line-height: 1.3;
    padding: 3px 10px;
  }

  .home2-dash-header__sub {
    color: var(--h2-muted-2);
    font-size: calc(var(--dash-secondary) + 1px);
    line-height: 1.45;
    margin: 0;
  }

  .home2-dash-header__actions {
    align-items: center;
    display: grid;
    gap: 8px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;

    .home2-btn {
      justify-content: center;
    }

    @media screen and (min-width: 560px) {
      display: flex;
      flex-wrap: wrap;
      width: auto;
    }
  }

  /* Shared status pills */
  .home2-status-pill {
    align-items: center;
    border-radius: 999px;
    display: inline-flex;
    font-size: 12px;
    font-weight: 600;
    gap: 6px;
    line-height: 1.3;
    padding: 3px 10px;
    text-decoration: none;

    &.is-green {
      background: var(--h2-tone-green-bg);
      color: var(--h2-tone-green);
    }

    &.is-blue {
      background: var(--h2-tone-blue-bg);
      color: var(--h2-tone-blue);
    }

    &.is-amber {
      background: var(--h2-tone-amber-bg);
      color: var(--h2-tone-amber);
    }

    &.is-red {
      background: rgba(217, 45, 32, 0.14);
      color: var(--h2-error);
    }

    &.is-slate {
      background: var(--h2-tone-slate-bg);
      color: var(--h2-muted-2);
    }

    &.is-link {
      transition: filter 0.15s ease;

      svg {
        font-size: 10px;
      }

      &:hover {
        filter: brightness(1.08);
      }

      &:focus-visible {
        outline: 2px solid var(--h2-brand);
        outline-offset: 2px;
      }
    }
  }

  .home2-status-pill__dot {
    background: currentColor;
    border-radius: 999px;
    height: 7px;
    width: 7px;
  }

  /* Disconnected / stale banner */
  .home2-ipc-alert {
    align-items: center;
    background: rgba(217, 45, 32, 0.1);
    border: 1px solid rgba(217, 45, 32, 0.28);
    border-radius: 12px;
    color: var(--h2-error);
    display: flex;
    font-size: 13.5px;
    font-weight: 500;
    gap: 10px;
    padding: 11px 14px;

    &.is-stale {
      background: var(--h2-tone-amber-bg);
      border-color: color-mix(in srgb, var(--h2-tone-amber) 35%, transparent);
      color: var(--h2-tone-amber);
    }
  }

  /* Buttons with consistent 14–16px SVG icons and accessible contrast */
  .home2-btn {
    align-items: center;
    border: 1px solid transparent;
    border-radius: 10px;
    box-sizing: border-box;
    cursor: pointer;
    display: inline-flex;
    font-size: 13.5px;
    font-weight: 600;
    gap: 7px;
    line-height: 1.25;
    min-height: 38px;
    padding: 8px 14px;
    text-decoration: none;
    transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease, filter 0.16s ease;

    svg {
      font-size: 14px;
    }

    &:focus-visible {
      outline: 2px solid var(--h2-brand);
      outline-offset: 2px;
    }

    &:active {
      transform: translateY(1px);
    }

    &--primary {
      background: var(--color-theme-dark, #2563eb);
      color: #fff;

      .app--dark-mode & {
        background: color-mix(in srgb, var(--color-theme-dark, #2563eb) 72%, #0f172a);
        border-color: color-mix(in srgb, var(--h2-brand) 42%, transparent);
      }

      &:hover {
        filter: brightness(1.08);
      }
    }

    &--accent {
      background: var(--h2-brand-50);
      border-color: color-mix(in srgb, var(--h2-brand) 32%, transparent);
      color: var(--h2-brand-600);

      &:hover {
        background: color-mix(in srgb, var(--h2-brand) 20%, transparent);
      }
    }

    &--ghost {
      background: var(--h2-surface);
      border-color: var(--h2-border);
      color: var(--h2-ink);

      &:hover {
        background: var(--h2-soft);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;

      &:active {
        transform: none;
      }
    }
  }

  .home2-inline-btn {
    align-items: center;
    background: var(--h2-surface);
    border: 1px solid var(--h2-border);
    border-radius: 8px;
    color: var(--h2-ink);
    display: inline-flex;
    font-size: 12.5px;
    font-weight: 600;
    gap: 6px;
    min-height: 32px;
    padding: 5px 10px;
    text-decoration: none;
    transition: background 0.15s ease, border-color 0.15s ease;

    svg {
      color: var(--h2-brand-600);
      font-size: 12px;
    }

    &:hover {
      background: var(--h2-soft);
      border-color: color-mix(in srgb, var(--h2-brand) 45%, var(--h2-border));
    }

    &:focus-visible {
      outline: 2px solid var(--h2-brand);
      outline-offset: 2px;
    }
  }

  /* Responsive KPI grid based on available container width (sidebar-aware) */
  .home2-kpi-grid {
    display: grid;
    gap: 12px;
    grid-template-columns: 1fr;

    @media screen and (min-width: 560px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media screen and (min-width: 960px) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    @media screen and (min-width: 1680px) {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }

  @container dashboard (min-width: 500px) {
    .home2-kpi-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @container dashboard (min-width: 860px) {
    .home2-kpi-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @container dashboard (min-width: 1420px) {
    .home2-kpi-grid {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }

  @container dashboard (min-width: 1850px) {
    .home2-kpi-grid {
      gap: 16px;
    }

    .home2-kpi {
      gap: 15px;
      padding: 17px 19px;
    }
  }

  .home2-kpi {
    align-items: flex-start;
    background: var(--h2-shell);
    border: 1px solid var(--h2-border);
    border-radius: 13px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
    display: flex;
    gap: 13px;
    min-width: 0;
    padding: 15px 16px;
    transition: border-color 0.16s ease;

    &:hover {
      border-color: color-mix(in srgb, var(--h2-brand) 35%, var(--h2-border));
    }

    &.tone--brand .home2-kpi__icon {
      background: var(--h2-brand-50);
      color: var(--h2-brand-600);
    }

    &.tone--green .home2-kpi__icon {
      background: var(--h2-tone-green-bg);
      color: var(--h2-tone-green);
    }

    &.tone--blue .home2-kpi__icon {
      background: var(--h2-tone-blue-bg);
      color: var(--h2-tone-blue);
    }

    &.tone--purple .home2-kpi__icon {
      background: var(--h2-tone-purple-bg);
      color: var(--h2-tone-purple);
    }

    &.tone--cyan .home2-kpi__icon {
      background: var(--h2-tone-cyan-bg);
      color: var(--h2-tone-cyan);
    }

    &.tone--amber .home2-kpi__icon {
      background: var(--h2-tone-amber-bg);
      color: var(--h2-tone-amber);
    }
  }

  .home2-kpi__icon {
    align-items: center;
    border-radius: 11px;
    display: inline-flex;
    flex-shrink: 0;
    font-size: var(--dash-kpi-icon-font);
    height: var(--dash-kpi-icon-box);
    justify-content: center;
    width: var(--dash-kpi-icon-box);
  }

  .home2-kpi__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .home2-kpi__label {
    color: var(--h2-muted);
    font-size: var(--dash-kpi-label);
    font-weight: 600;
    letter-spacing: 0.02em;
    line-height: 1.3;
    margin: 0;
  }

  .home2-kpi__value {
    color: var(--h2-ink);
    font-size: var(--dash-kpi-value);
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.2;
    margin: 2px 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    .home2-kpi.is-textual & {
      color: var(--h2-muted-2);
      font-size: var(--dash-kpi-value-text);
      font-weight: 650;
      letter-spacing: -0.01em;
      line-height: 1.35;
    }
  }

  .home2-kpi__meta {
    color: var(--h2-muted);
    font-size: var(--dash-secondary);
    line-height: 1.35;
    margin: 2px 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Operational split (bots + instance) — independent panel heights */
  .home2-main-split {
    align-items: start;
    display: grid;
    gap: var(--dash-gap);
    grid-template-columns: 1fr;

    @media screen and (min-width: 1180px) {
      grid-template-columns: minmax(0, 1.7fr) minmax(320px, 1fr);
    }
  }

  @container dashboard (min-width: 980px) {
    .home2-main-split {
      grid-template-columns: minmax(0, 1.7fr) minmax(310px, 1fr);
    }
  }

  @container dashboard (min-width: 1850px) {
    .home2-main-split {
      grid-template-columns: minmax(0, 1.85fr) minmax(380px, 680px);
    }
  }

  @container dashboard (min-width: 2800px) {
    .home2-main-split {
      gap: 24px;
      grid-template-columns: minmax(0, 1fr) minmax(460px, 760px);
    }
  }

  /* Shared panel chrome */
  .home2-panel {
    background: var(--h2-shell);
    border: 1px solid var(--h2-border);
    border-radius: 14px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
    min-width: 0;
    padding: 18px 20px;
  }

  @container dashboard (min-width: 1850px) {
    .home2-panel {
      padding: 20px 24px;
    }

    .home2-panel__badge-icon {
      font-size: 16px;
      height: 38px;
      width: 38px;
    }
  }

  .home2-panel__head {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 10px 14px;
    justify-content: space-between;
    margin-bottom: 14px;
  }

  .home2-panel__title-group {
    align-items: center;
    display: flex;
    gap: 10px;
    min-width: 0;
  }

  .home2-panel__title-row {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .home2-panel__badge-icon {
    align-items: center;
    background: var(--h2-brand-50);
    border-radius: 9px;
    color: var(--h2-brand-600);
    display: inline-flex;
    flex-shrink: 0;
    font-size: 15px;
    height: 34px;
    justify-content: center;
    width: 34px;
  }

  .home2-panel__title {
    color: var(--h2-ink);
    font-size: var(--dash-section-title);
    font-weight: 650;
    letter-spacing: -0.015em;
    line-height: 1.25;
    margin: 0;
  }

  .home2-count-pill {
    background: var(--h2-soft);
    border-radius: 999px;
    color: var(--h2-muted-2);
    font-size: var(--dash-secondary);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    padding: 2px 9px;
  }

  .home2-panel__actions {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .home2-panel__link {
    align-items: center;
    color: var(--h2-brand-600);
    display: inline-flex;
    font-size: calc(var(--dash-secondary) + 0.5px);
    font-weight: 600;
    gap: 5px;
    text-decoration: none;

    svg {
      font-size: 11px;
    }

    &:hover {
      text-decoration: underline;
    }

    &:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--h2-brand);
      outline-offset: 2px;
    }
  }
</style>
