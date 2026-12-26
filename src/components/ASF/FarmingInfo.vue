<template>
  <section v-tooltip="$t('bots-kpi-scope')" class="bots-kpi-block" :aria-label="$t('bots-kpi-region')">
    <p
      v-if="ipcState === 'disconnected'"
      class="bots-kpi-banner"
      :class="{ 'is-stale': hasStaleData }"
      role="status"
    >
      {{ hasStaleData ? $t('bots-kpi-stale') : $t('bots-kpi-unavailable') }}
    </p>
    <div class="bots-kpi-grid">
      <article
        v-for="kpi in kpis"
        :key="kpi.id"
        class="bots-kpi"
        :class="`tone--${kpi.tone}`"
      >
        <div class="bots-kpi__icon" aria-hidden="true">
          <FontAwesomeIcon :icon="kpi.icon" fixedWidth></FontAwesomeIcon>
        </div>
        <div class="bots-kpi__body">
          <p class="bots-kpi__label">{{ kpi.label }}</p>
          <p class="bots-kpi__value">{{ kpi.value }}</p>
          <p class="bots-kpi__meta">{{ kpi.meta }}</p>
        </div>
      </article>
    </div>
  </section>
</template>

<script>
  import { mapGetters } from 'vuex';
  import humanizeDuration from 'humanize-duration';
  import getLocaleForHD from '../../utils/getLocaleForHD';
  import { STATUS } from '../../utils/getStatus';

  export default {
    name: 'AsfFarmingInfo',
    computed: {
      ...mapGetters({
        bots: 'bots/bots',
        botsFarmingCount: 'bots/botsFarmingCount',
        botsConnectedCount: 'bots/botsConnectedCount',
        authStatus: 'auth/status',
        version: 'asf/version',
      }),
      ipcState() {
        if (this.authStatus === STATUS.AUTHENTICATED) {
          return this.version ? 'connected' : 'loading';
        }
        return 'disconnected';
      },
      hasStaleData() {
        return this.ipcState === 'disconnected' && Boolean(this.version || this.bots.length);
      },
      hasLiveOrCachedData() {
        return this.ipcState === 'connected' || this.hasStaleData;
      },
      stateFallbackText() {
        return this.ipcState === 'loading'
          ? this.$t('home-state-loading')
          : this.$t('bots-kpi-unavailable');
      },
      total() {
        return this.bots.length;
      },
      kpis() {
        const fallback = this.stateFallbackText;
        const staleMeta = this.hasStaleData ? this.$t('bots-kpi-stale') : '';
        const { total, botsConnectedCount: connected } = this;
        const games = this.$store.getters['bots/gamesRemaining'];
        const cards = this.$store.getters['bots/cardsRemaining'];
        const seconds = this.$store.getters['bots/timeRemaining'];
        const percent = total ? Math.round((connected / total) * 100) : 0;
        const language = getLocaleForHD();
        const { botsFarmingCount: farming } = this;
        const live = this.hasLiveOrCachedData;

        const valueOrFallback = value => (live ? String(value) : fallback);
        const metaOrFallback = (readyMeta, emptyMeta) => {
          if (!live) return fallback;
          if (staleMeta) return staleMeta;
          return readyMeta || emptyMeta;
        };

        return [
          {
            id: 'total',
            icon: 'users',
            tone: 'brand',
            label: this.$t('bots-kpi-total'),
            value: valueOrFallback(total),
            meta: metaOrFallback(
              total ? this.$t('bots-kpi-total-meta') : '',
              this.$t('bots-kpi-total-empty'),
            ),
          },
          {
            id: 'connected',
            icon: 'wifi',
            tone: 'cyan',
            label: this.$t('bots-kpi-connected'),
            value: live ? `${connected} / ${total}` : fallback,
            meta: metaOrFallback(
              total ? this.$t('bots-kpi-connected-meta', { percent }) : '',
              this.$t('bots-kpi-total-empty'),
            ),
          },
          {
            id: 'farming',
            icon: 'gamepad',
            tone: 'green',
            label: this.$t('bots-kpi-farming'),
            value: valueOrFallback(farming),
            meta: metaOrFallback(
              farming ? this.$t('bots-kpi-farming-meta') : '',
              this.$t('bots-kpi-farming-empty'),
            ),
          },
          {
            id: 'games',
            icon: 'layer-group',
            tone: 'blue',
            label: this.$t('bots-kpi-games'),
            value: valueOrFallback(games),
            meta: metaOrFallback(
              games ? this.$t('bots-kpi-games-meta') : '',
              this.$t('bots-kpi-games-empty'),
            ),
          },
          {
            id: 'time',
            icon: 'clock',
            tone: 'amber',
            label: this.$t('bots-kpi-time'),
            value: this.timeKpiValue(live, seconds, language, fallback),
            meta: metaOrFallback(
              seconds > 0 ? this.$t('bots-kpi-time-meta') : '',
              this.$t('bots-kpi-time-empty'),
            ),
          },
          {
            id: 'cards',
            icon: 'clone',
            tone: 'purple',
            label: this.$t('bots-kpi-cards'),
            value: valueOrFallback(cards),
            meta: metaOrFallback(
              cards ? this.$t('bots-kpi-cards-meta') : '',
              this.$t('bots-kpi-cards-empty'),
            ),
          },
        ];
      },
    },
    methods: {
      timeKpiValue(live, seconds, language, fallback) {
        if (!live) return fallback;
        if (seconds > 0) return humanizeDuration(seconds * 1000, { language, largest: 2 });
        return this.$t('bots-kpi-time-zero');
      },
    },
  };
</script>
