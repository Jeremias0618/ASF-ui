<template>
  <section class="home2-panel home2-bots-panel" :aria-label="$t('home-bots-title')">
    <header class="home2-panel__head">
      <div class="home2-panel__title-group">
        <span class="home2-panel__badge-icon" aria-hidden="true">
          <FontAwesomeIcon icon="users" fixedWidth></FontAwesomeIcon>
        </span>
        <div>
          <div class="home2-panel__title-row">
            <h2 class="home2-panel__title">{{ $t('home-bots-title') }}</h2>
            <span v-if="!isInitialLoading && !(isUnavailable && !bots.length)" class="home2-count-pill">
              {{ $t('home-bots-count-total', { n: bots.length }) }}
            </span>
          </div>
        </div>
      </div>

      <div class="home2-panel__actions">
        <router-link class="home2-inline-btn" :to="{ name: 'bot-create' }">
          <FontAwesomeIcon icon="plus" fixedWidth aria-hidden="true"></FontAwesomeIcon>
          <span>{{ $t('home-callout-empty-action') }}</span>
        </router-link>
        <router-link v-if="bots.length" class="home2-panel__link" :to="{ name: 'bots' }">
          <span>{{ $t('home-bots-view-all') }}</span>
          <FontAwesomeIcon icon="chevron-right" fixedWidth aria-hidden="true"></FontAwesomeIcon>
        </router-link>
      </div>
    </header>

    <div v-if="isInitialLoading" class="home2-bots-empty">
      <FontAwesomeIcon icon="spinner" spin class="home2-bots-empty__icon" aria-hidden="true"></FontAwesomeIcon>
      <p class="home2-bots-empty__lead">{{ $t('home-state-loading') }}</p>
    </div>

    <div v-else-if="isUnavailable && !bots.length" class="home2-bots-empty">
      <span class="home2-bots-empty__well" aria-hidden="true">
        <FontAwesomeIcon icon="plug" fixedWidth></FontAwesomeIcon>
      </span>
      <p class="home2-bots-empty__title">{{ $t('home-state-unavailable') }}</p>
      <p class="home2-bots-empty__lead">{{ $t('home-ipc-unavailable-banner') }}</p>
    </div>

    <div v-else-if="!bots.length" class="home2-bots-empty">
      <span class="home2-bots-empty__well" aria-hidden="true">
        <FontAwesomeIcon icon="users" fixedWidth></FontAwesomeIcon>
      </span>
      <p class="home2-bots-empty__title">{{ $t('home-callout-empty-title') }}</p>
      <p class="home2-bots-empty__lead">{{ $t('home-callout-empty-description') }}</p>
      <router-link class="home2-btn home2-btn--primary" :to="{ name: 'bot-create' }">
        <FontAwesomeIcon icon="plus" fixedWidth aria-hidden="true"></FontAwesomeIcon>
        <span>{{ $t('home-callout-empty-action') }}</span>
      </router-link>
    </div>

    <div v-else class="home2-bots-body">
      <div class="home2-bots-dist">
        <div
          class="home2-bots-bar"
          role="img"
          :aria-label="distributionAriaLabel"
        >
          <span
            v-for="seg in activeSegments"
            :key="seg.key"
            class="home2-bots-bar__seg"
            :class="`is-${seg.key}`"
            :style="{ flexGrow: seg.count }"
          ></span>
        </div>

        <ul class="home2-bots-legend">
          <li
            v-for="seg in visibleLegend"
            :key="seg.key"
            class="home2-bots-legend__item"
            :class="{ 'is-zero': seg.count === 0 }"
          >
            <span class="home2-bots-legend__dot" :class="`is-${seg.key}`" aria-hidden="true"></span>
            <span class="home2-bots-legend__label">{{ seg.label }}</span>
            <strong class="home2-bots-legend__count">{{ seg.count }}</strong>
          </li>
        </ul>
      </div>

      <HomeFarmingSnapshot></HomeFarmingSnapshot>

      <div class="home2-bots-grid">
        <router-link
          v-for="entry in previewEntries"
          :key="entry.bot.name"
          class="home2-bot-card"
          :class="`is-${entry.bucket}`"
          :to="{ name: 'bot', params: { bot: entry.bot.name } }"
        >
          <div class="home2-bot-card__avatar-wrap">
            <img
              class="home2-bot-card__avatar"
              :src="entry.bot.avatarURL"
              :alt="entry.bot.viewableName"
              loading="lazy"
            >
            <span class="home2-bot-card__dot" :class="`is-${entry.bucket}`" aria-hidden="true"></span>
          </div>

          <div class="home2-bot-card__copy">
            <span class="home2-bot-card__name" :title="entry.bot.viewableName">{{ entry.bot.viewableName }}</span>
            <span class="home2-bot-card__status">
              <span class="home2-bot-card__state-pill" :class="`is-${entry.bucket}`">{{ entry.stateLabel }}</span>
              <span v-if="entry.detail" class="home2-bot-card__detail" :title="entry.detail">{{ entry.detail }}</span>
            </span>
          </div>

          <span class="home2-bot-card__chevron" aria-hidden="true">
            <FontAwesomeIcon icon="chevron-right" fixedWidth></FontAwesomeIcon>
          </span>
        </router-link>
      </div>

      <footer v-if="bots.length > maxPreview" class="home2-bots-foot">
        <span class="home2-bots-foot__meta">
          {{ $t('home-bots-showing', { shown: previewEntries.length, total: bots.length }) }}
        </span>
        <router-link class="home2-panel__link" :to="{ name: 'bots' }">
          <span>{{ $t('home-bots-view-all-bots') }}</span>
          <FontAwesomeIcon icon="chevron-right" fixedWidth aria-hidden="true"></FontAwesomeIcon>
        </router-link>
      </footer>
    </div>
  </section>
</template>

<script>
  import { mapGetters } from 'vuex';
  import HomeFarmingSnapshot from './FarmingSnapshot.vue';

  const MAX_PREVIEW_BOTS = 8;
  const ATTENTION_SETUP_STATES = new Set(['needs-login', 'duplicate', 'failed', 'timeout']);
  const BUCKET_PRIORITY = {
    attention: 0,
    farming: 1,
    online: 2,
    offline: 3,
    disabled: 4,
  };

  function needsAttention(bot, setups) {
    if (bot.requiredInput && bot.requiredInput !== 0) return true;
    const setup = setups && setups[bot.name];
    return Boolean(setup && ATTENTION_SETUP_STATES.has(setup.status));
  }

  function classifyBot(bot, setups) {
    if (needsAttention(bot, setups)) return 'attention';
    if (bot.status === 'farming') return 'farming';
    if (bot.status === 'online') return 'online';
    if (bot.status === 'offline') return 'offline';
    return 'disabled';
  }

  export default {
    name: 'HomeBotShortcuts',
    components: { HomeFarmingSnapshot },
    props: {
      ipcState: {
        type: String,
        default: 'connected',
      },
      hasStaleData: {
        type: Boolean,
        default: false,
      },
    },
    data() {
      return {
        maxPreview: MAX_PREVIEW_BOTS,
      };
    },
    computed: {
      ...mapGetters({
        bots: 'bots/bots',
      }),
      setups() {
        return this.$store.state.bots.setups || {};
      },
      isInitialLoading() {
        return this.ipcState === 'loading' && !this.bots.length;
      },
      isUnavailable() {
        return this.ipcState === 'disconnected' && !this.hasStaleData;
      },
      classifiedEntries() {
        return this.bots.map(bot => {
          const bucket = classifyBot(bot, this.setups);
          return {
            bot,
            bucket,
            stateLabel: this.stateLabelFor(bot, bucket),
            detail: this.detailFor(bot, bucket),
          };
        });
      },
      counts() {
        const totals = {
          farming: 0,
          online: 0,
          attention: 0,
          offline: 0,
          disabled: 0,
        };
        this.classifiedEntries.forEach(entry => {
          totals[entry.bucket] += 1;
        });
        return totals;
      },
      visibleLegend() {
        const items = [
          { key: 'farming', label: this.$t('bot-status-farming'), count: this.counts.farming },
          { key: 'online', label: this.$t('bot-status-online'), count: this.counts.online },
        ];
        if (this.counts.attention > 0) {
          items.push({ key: 'attention', label: this.$t('home-bots-status-attention'), count: this.counts.attention });
        }
        items.push(
          { key: 'offline', label: this.$t('bot-status-offline'), count: this.counts.offline },
          { key: 'disabled', label: this.$t('bot-status-disabled'), count: this.counts.disabled },
        );
        return items;
      },
      activeSegments() {
        return this.visibleLegend.filter(seg => seg.count > 0);
      },
      distributionAriaLabel() {
        const summary = this.visibleLegend.map(seg => `${seg.label}: ${seg.count}`).join(', ');
        return `${this.$t('home-bots-summary-aria')}: ${summary}`;
      },
      previewEntries() {
        return [...this.classifiedEntries]
          .sort((a, b) => {
            const diff = BUCKET_PRIORITY[a.bucket] - BUCKET_PRIORITY[b.bucket];
            if (diff !== 0) return diff;
            return a.bot.name.localeCompare(b.bot.name);
          })
          .slice(0, this.maxPreview);
      },
    },
    methods: {
      stateLabelFor(bot, bucket) {
        if (bucket === 'attention') {
          if (bot.requiredInput && bot.requiredInput !== 0) return this.$t('bot-status-input');
          return this.$t('home-bots-status-attention');
        }
        return this.$t(`bot-status-${bot.status}`);
      },
      detailFor(bot, bucket) {
        if (bucket === 'farming') {
          if (bot.currentGamesFarming.length === 1 && bot.currentGamesFarming[0].GameName) {
            return bot.currentGamesFarming[0].GameName;
          }
          return this.$t('home-bots-farming-meta', {
            games: bot.gamesToFarm.length,
            cards: bot.cardsRemaining,
          });
        }
        if (bucket === 'online' && bot.paused && bot.cardsRemaining > 0) {
          return this.$t('home-bots-paused-meta', { cards: bot.cardsRemaining });
        }
        return '';
      },
    },
  };
</script>

<style lang="scss">
  .home2-bots-panel {
    display: flex;
    flex-direction: column;
  }

  .home2-bots-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .home2-bots-dist {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .home2-bots-bar {
    background: var(--h2-soft);
    border-radius: 999px;
    display: flex;
    gap: 2px;
    height: 10px;
    overflow: hidden;
    width: 100%;
  }

  .home2-bots-bar__seg {
    height: 100%;
    min-width: 6px;
    transition: flex-grow 0.2s ease;

    &.is-farming {
      background: var(--h2-tone-green);
    }

    &.is-online {
      background: var(--h2-tone-cyan);
    }

    &.is-attention {
      background: var(--h2-tone-amber);
    }

    &.is-offline {
      background: #64748b;
    }

    &.is-disabled {
      background: #94a3b8;
      opacity: 0.55;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  .home2-bots-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .home2-bots-legend__item {
    align-items: center;
    color: var(--h2-muted-2);
    display: inline-flex;
    font-size: var(--dash-secondary, 12.5px);
    font-variant-numeric: tabular-nums;
    gap: 6px;

    &.is-zero {
      color: var(--h2-muted);
      opacity: 0.75;
    }
  }

  .home2-bots-legend__dot {
    border-radius: 999px;
    flex-shrink: 0;
    height: 8px;
    width: 8px;

    &.is-farming {
      background: var(--h2-tone-green);
    }

    &.is-online {
      background: var(--h2-tone-cyan);
    }

    &.is-attention {
      background: var(--h2-tone-amber);
    }

    &.is-offline {
      background: #64748b;
    }

    &.is-disabled {
      background: #94a3b8;
    }
  }

  .home2-bots-legend__count {
    color: var(--h2-ink);
    font-weight: 650;
  }

  .home2-bots-grid {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  }

  @container dashboard (min-width: 1850px) {
    .home2-bots-grid {
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
    }

    .home2-bot-card {
      gap: 12px;
      padding: 11px 14px;
    }

    .home2-bot-card__name {
      font-size: 15px;
    }

    .home2-bot-card__state-pill {
      font-size: 12px;
    }
  }

  @container dashboard (min-width: 2800px) {
    .home2-bots-grid {
      grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
    }
  }

  .home2-bot-card {
    align-items: center;
    background: var(--h2-surface);
    border: 1px solid var(--h2-border);
    border-radius: 12px;
    box-sizing: border-box;
    color: inherit;
    display: grid;
    gap: 11px;
    grid-template-columns: auto minmax(0, 1fr) auto;
    min-height: var(--dash-bot-min-h, 64px);
    padding: 10px 12px;
    text-decoration: none;
    transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;

    &:hover {
      background: color-mix(in srgb, var(--h2-soft) 55%, var(--h2-surface));
      border-color: color-mix(in srgb, var(--h2-brand) 55%, var(--h2-border));
      transform: translateY(-1px);
    }

    &:focus-visible {
      border-color: var(--h2-brand);
      outline: 2px solid var(--h2-brand);
      outline-offset: 2px;
    }

    &:active {
      transform: translateY(0);
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;

      &:hover {
        transform: none;
      }
    }
  }

  .home2-bot-card__avatar-wrap {
    flex-shrink: 0;
    height: var(--dash-bot-avatar, 44px);
    position: relative;
    width: var(--dash-bot-avatar, 44px);
  }

  .home2-bot-card__avatar {
    border-radius: 10px;
    display: block;
    height: var(--dash-bot-avatar, 44px);
    object-fit: cover;
    width: var(--dash-bot-avatar, 44px);
  }

  .home2-bot-card__dot {
    border: 2px solid var(--h2-surface);
    border-radius: 999px;
    bottom: -2px;
    height: 10px;
    position: absolute;
    right: -2px;
    width: 10px;

    &.is-farming {
      background: var(--h2-tone-green);
    }

    &.is-online {
      background: var(--h2-tone-cyan);
    }

    &.is-attention {
      background: var(--h2-tone-amber);
    }

    &.is-offline {
      background: #64748b;
    }

    &.is-disabled {
      background: #94a3b8;
    }
  }

  .home2-bot-card__copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .home2-bot-card__name {
    color: var(--h2-ink);
    display: -webkit-box;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.25;
    overflow: hidden;
    word-break: break-word;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .home2-bot-card__status {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 6px;
    min-width: 0;
  }

  .home2-bot-card__state-pill {
    border-radius: 6px;
    flex-shrink: 0;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.3;
    padding: 1px 6px;

    &.is-farming {
      background: var(--h2-tone-green-bg);
      color: var(--h2-tone-green);
    }

    &.is-online {
      background: var(--h2-tone-cyan-bg);
      color: var(--h2-tone-cyan);
    }

    &.is-attention {
      background: var(--h2-tone-amber-bg);
      color: var(--h2-tone-amber);
    }

    &.is-offline,
    &.is-disabled {
      background: var(--h2-tone-slate-bg);
      color: var(--h2-muted);
    }
  }

  .home2-bot-card__detail {
    color: var(--h2-muted);
    font-size: var(--dash-secondary, 12px);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .home2-bot-card__chevron {
    color: var(--h2-muted);
    font-size: 11px;
  }

  .home2-bots-foot {
    align-items: center;
    border-top: 1px solid var(--h2-border);
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    justify-content: space-between;
    padding-top: 10px;
  }

  .home2-bots-foot__meta {
    color: var(--h2-muted);
    font-size: var(--dash-secondary, 12.5px);
    font-variant-numeric: tabular-nums;
  }

  .home2-bots-empty {
    align-items: center;
    background: var(--h2-surface);
    border: 1px dashed var(--h2-border);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    justify-content: center;
    padding: 22px 18px;
    text-align: center;
  }

  .home2-bots-empty__well {
    align-items: center;
    background: var(--h2-brand-50);
    border-radius: 12px;
    color: var(--h2-brand-600);
    display: inline-flex;
    font-size: 18px;
    height: 44px;
    justify-content: center;
    width: 44px;
  }

  .home2-bots-empty__icon {
    color: var(--h2-muted);
    font-size: 20px;
  }

  .home2-bots-empty__title {
    color: var(--h2-ink);
    font-size: 15px;
    font-weight: 650;
    margin: 2px 0 0;
  }

  .home2-bots-empty__lead {
    color: var(--h2-muted-2);
    font-size: 13.5px;
    line-height: 1.45;
    margin: 0 0 6px;
    max-width: 34ch;
  }
</style>
