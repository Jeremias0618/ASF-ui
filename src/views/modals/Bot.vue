<template>
  <main
    v-if="bot"
    class="main-container main-container--bot-profile"
  >
    <div class="bot-profile" :class="[`status--${bot.status}`, `activity--${bot.activity}`]">
      <div class="bot-profile__avatar-wrapper">
        <a v-if="bot.steamid !== '0'" target="_blank" rel="noreferrer noopener" :href="bot.profileURL">
          <img class="bot-profile__avatar" :src="bot.avatarURL" :alt="bot.viewableName">
        </a>
        <img v-else class="bot-profile__avatar" :src="bot.avatarURL" :alt="bot.viewableName">
      </div>

      <div class="bot-profile__meta">
        <div class="bot-profile__info">
          <div class="bot-profile__name">
            <h3 v-tooltip.bottom-start="bot.name" class="bot-profile__name">{{ bot.viewableName }}</h3>
          </div>
          <div v-if="bot.walletInfo" class="bot-profile__wallet pull-right">{{ bot.walletInfo }}</div>
        </div>
        <div class="bot-profile__badges">
          <span class="bot-activity-badge" :class="`is-${bot.connection}`">{{ connectionLabel }}</span>
          <span class="bot-activity-badge" :class="`is-${bot.activity}`">{{ activityLabel }}</span>
        </div>
      </div>

      <div class="bot-profile__actions">
        <BotLink v-tooltip="$t('bot-fav-buttons-config')" :label="$t('bot-fav-buttons-config')" icon="wrench" :link="{ name: 'bot-config', params: { bot: bot.name } }"></BotLink>
        <BotLink
          v-tooltip="steamFeatureTooltip('bot-fav-buttons-inventory')"
          :label="steamFeatureTooltip('bot-fav-buttons-inventory')"
          icon="boxes"
          gated
          :disabled="!steamFeaturesReady"
          :link="{ name: 'bot-inventory', params: { bot: bot.name } }"
          @activate="openPluginFeature('bot-inventory')"
        ></BotLink>
        <BotLink
          v-tooltip="steamFeatureTooltip('bot-fav-buttons-friends')"
          :label="steamFeatureTooltip('bot-fav-buttons-friends')"
          icon="users"
          gated
          :disabled="!steamFeaturesReady"
          :link="{ name: 'bot-friends', params: { bot: bot.name } }"
          @activate="openPluginFeature('bot-friends')"
        ></BotLink>
        <BotLink
          v-tooltip="steamFeatureTooltip('bot-fav-buttons-community')"
          :label="steamFeatureTooltip('bot-fav-buttons-community')"
          icon="globe"
          gated
          :disabled="!steamFeaturesReady"
          :link="{ name: 'bot-community', params: { bot: bot.name } }"
          @activate="openPluginFeature('bot-community')"
        ></BotLink>
        <BotLink
          v-tooltip="steamFeatureTooltip('bot-fav-buttons-reviews')"
          :label="steamFeatureTooltip('bot-fav-buttons-reviews')"
          icon="pen-square"
          gated
          :disabled="!steamFeaturesReady"
          :link="{ name: 'bot-reviews', params: { bot: bot.name } }"
          @activate="openPluginFeature('bot-reviews')"
        ></BotLink>
        <BotLink
          v-tooltip="steamFeatureTooltip('bot-fav-buttons-games')"
          :label="steamFeatureTooltip('bot-fav-buttons-games')"
          icon="gamepad"
          gated
          :disabled="!steamFeaturesReady"
          :link="{ name: 'bot-games', params: { bot: bot.name } }"
          @activate="openPluginFeature('bot-games')"
        ></BotLink>
        <BotLink
          v-tooltip="steamFeatureTooltip('bot-fav-buttons-wishlist')"
          :label="steamFeatureTooltip('bot-fav-buttons-wishlist')"
          icon="heart"
          gated
          :disabled="!steamFeaturesReady"
          :link="{ name: 'bot-wishlist', params: { bot: bot.name } }"
          @activate="openPluginFeature('bot-wishlist')"
        ></BotLink>
        <BotLink v-tooltip="$t('bot-fav-buttons-bgr')" :label="$t('bot-fav-buttons-bgr')" icon="key" :link="{ name: 'bot-bgr', params: { bot: bot.name } }"></BotLink>
        <BotLink v-tooltip="$t('bot-fav-buttons-2fa')" :label="$t('bot-fav-buttons-2fa')" icon="lock" :link="{ name: 'bot-2fa', params: { bot: bot.name } }"></BotLink>

        <BotAction v-if="bot.paused && bot.active" v-tooltip="$t('bot-title-resume', { bot: bot.name })" :label="$t('bot-title-resume', { bot: bot.name })" icon="play" @click="resume"></BotAction>
        <BotAction v-if="!bot.paused && bot.active" v-tooltip="$t('bot-title-pause', { bot: bot.name })" :label="$t('bot-title-pause', { bot: bot.name })" icon="pause" @click="pause"></BotAction>

        <BotLink v-if="!bot.isConnected" v-tooltip="$t('bot-login-open')" :label="$t('bot-login-open')" icon="sign-in-alt" :link="{ name: 'bot-login', params: { bot: bot.name } }"></BotLink>

        <BotAction v-if="!bot.active" v-tooltip="$t('bot-title-start', { bot: bot.name })" :label="$t('bot-title-start', { bot: bot.name })" icon="power-off" @click="start"></BotAction>
        <BotAction v-if="bot.active" v-tooltip="$t('bot-title-stop', { bot: bot.name })" :label="$t('bot-title-stop', { bot: bot.name })" icon="power-off" @click="stop"></BotAction>

        <BotLink v-tooltip="$t('bot-title-delete', { bot: bot.name })" :label="$t('bot-title-delete', { bot: bot.name })" icon="trash" :link="{ name: 'bot-delete', params: { bot: bot.name } }" class="pull-right"></BotLink>
      </div>
    </div>

    <section class="bot-activity" :aria-label="$t('bot-activity-region')">
      <header class="bot-activity__header">
        <h4 class="bot-activity__title">{{ activityTitle }}</h4>
        <p class="bot-activity__lead">{{ activityLead }}</p>
        <p v-if="customIdleVisible" class="bot-activity__custom">{{ $t('bot-idle-custom-name', { name: bot.customIdleName }) }}</p>
        <p v-if="pausedAndBlocked" class="bot-activity__note">{{ $t('bot-activity-paused-blocked') }}</p>
      </header>

      <div v-if="showFarmingMetrics" class="bot-farming-info">
        <BotFarmingInfo :value="gamesRemaining" :title="$t('farming-info-games')" icon="gamepad"></BotFarmingInfo>
        <BotFarmingInfo :value="timeRemaining" :title="$t('farming-info-time')" icon="clock"></BotFarmingInfo>
        <BotFarmingInfo :value="cardsRemaining" :title="$t('farming-info-cards')" icon="clone"></BotFarmingInfo>
      </div>

      <div v-if="showFarmingGames" class="bot-activity__games">
        <p class="bot-activity__section">{{ $t('bot-activity-farming-games') }}</p>
        <BotGames :bot="bot"></BotGames>
      </div>

      <div v-if="showIdleGames" class="bot-activity__games bot-idle-games-scroll">
        <p class="bot-activity__section">{{ $t('bot-idle-configured-games') }}</p>
        <BotIdleGames
          :appIds="bot.idleAppIds"
          :namesByAppId="idleNamesByAppId"
          :botName="bot.name"
        ></BotIdleGames>
      </div>

      <p v-else-if="showConfiguredIdleOffline" class="bot-activity__note">
        {{ $t('bot-idle-configured-offline', { n: bot.idleAppIds.length }) }}
      </p>
    </section>
  </main>
</template>

<script>
  import { mapGetters } from 'vuex';
  import humanizeDuration from 'humanize-duration';
  import getLocaleForHD from '../../utils/getLocaleForHD';
  import BotAction from '../../components/Bot/Action.vue';
  import BotFarmingInfo from '../../components/Bot/FarmingInfo.vue';
  import BotGames from '../../components/Bot/Games.vue';
  import BotIdleGames from '../../components/Bot/IdleGames.vue';
  import BotLink from '../../components/Bot/Link.vue';
  import { getInputRoute, hasRequiredInput } from '../../utils/botLogin';
  import { BotActivity, BotConnection, showsConfiguredIdle } from '../../utils/botActivity';
  import { peek } from '../../features/bot-social/cache/query-cache';
  import { loadGameStats } from '../../features/bot-social/cache/bot-social-queries';
  import { ensureBotSocialPluginOrModal } from '../../features/bot-social/plugin-gate/guard';
  import { isBotSocialPluginLoaded } from '../../features/bot-social/plugin-gate/detect';
  import '../../style/bots-overview.scss';

  export default {
    name: 'BotProfile',
    components: {
      BotAction, BotFarmingInfo, BotGames, BotIdleGames, BotLink,
    },
    metaInfo() {
      if (!this.bot) return {};
      return { title: this.bot.viewableName };
    },
    data() {
      return {
        idleNamesByAppId: {},
        namesSeq: 0,
        pluginNavPending: false,
      };
    },
    computed: {
      ...mapGetters({
        isRunningHeadless: 'asf/isRunningHeadless',
      }),
      bot() {
        return this.$store.getters['bots/bot'](this.$route.params.bot);
      },
      idleGamesSignature() {
        const name = this.bot && this.bot.name;
        const ids = (this.bot && this.bot.idleAppIds) || [];
        return `${name || ''}|${ids.join(',')}`;
      },
      steamFeaturesReady() {
        return Boolean(this.bot && this.bot.isConnected);
      },
      connectionLabel() {
        if (!this.bot) return '';
        if (this.bot.connection === BotConnection.ATTENTION) return this.$t('bot-connection-attention');
        if (this.bot.connection === BotConnection.DISABLED) return this.$t('bot-status-disabled');
        if (this.bot.connection === BotConnection.OFFLINE) return this.$t('bot-status-offline');
        if (this.bot.connection === BotConnection.ONLINE) return this.$t('bot-status-online');
        return this.$t('bot-activity-unknown');
      },
      activityLabel() {
        return this.bot ? this.$t(`bot-activity-${this.bot.activity}`) : '';
      },
      activityTitle() {
        if (!this.bot) return '';
        if (this.bot.activity === BotActivity.FARMING) return this.$t('bot-activity-farming-title');
        if (this.bot.activity === BotActivity.IDLE) return this.$t('bot-activity-idle-title');
        if (this.bot.activity === BotActivity.PAUSED) return this.$t('bot-activity-paused-title');
        if (this.bot.activity === BotActivity.BLOCKED) return this.$t('bot-activity-blocked-title');
        if (!this.bot.active) return this.$t('bot-status-disabled');
        if (!this.bot.isConnected) return this.$t('bot-activity-offline-title');
        return this.$t('bot-activity-inactive-title');
      },
      activityLead() {
        if (!this.bot) return '';
        if (this.bot.activity === BotActivity.FARMING) {
          return this.$t('bot-activity-farming-lead', {
            farming: this.bot.currentGamesFarming.length,
            queued: Math.max(0, this.bot.gamesToFarm.length - this.bot.currentGamesFarming.length),
          });
        }
        if (this.bot.activity === BotActivity.IDLE) {
          return this.$t('bot-activity-idle-lead', { n: this.bot.idleAppIds.length });
        }
        if (this.bot.activity === BotActivity.PAUSED) {
          if (showsConfiguredIdle(this.bot)) {
            return this.$t('bot-activity-paused-idle-lead', {
              games: this.bot.gamesToFarm.length,
              idle: this.bot.idleAppIds.length,
            });
          }
          return this.$t('bot-activity-paused-lead', { n: this.bot.gamesToFarm.length });
        }
        if (this.bot.activity === BotActivity.BLOCKED) return this.$t('bot-activity-blocked-lead');
        if (!this.bot.active) return this.$t('bot-activity-disabled-lead');
        if (!this.bot.isConnected) return this.$t('bot-activity-offline-lead');
        if (this.bot.gamesToFarm.length) return this.$t('bot-activity-queued-lead', { n: this.bot.gamesToFarm.length });
        return this.$t('bot-activity-inactive-lead');
      },
      showFarmingMetrics() {
        return Boolean(this.bot && (this.bot.activity === BotActivity.FARMING || this.bot.activity === BotActivity.PAUSED) && this.bot.gamesToFarm.length);
      },
      showFarmingGames() {
        if (!this.bot || !this.bot.isConnected || !this.bot.games.length) return false;
        return this.bot.activity === BotActivity.FARMING || this.bot.activity === BotActivity.PAUSED;
      },
      showIdleGames() {
        return Boolean(this.bot && showsConfiguredIdle(this.bot));
      },
      showConfiguredIdleOffline() {
        return Boolean(this.bot && !this.bot.isConnected && this.bot.idleAppIds.length);
      },
      customIdleVisible() {
        return Boolean(this.bot && this.bot.customIdleName && this.bot.isConnected);
      },
      pausedAndBlocked() {
        return Boolean(this.bot && this.bot.activity === BotActivity.PAUSED && this.bot.isPlayingPossible === false);
      },
      timeRemaining() {
        if (!this.bot || !this.showFarmingMetrics) return this.$t('bots-kpi-unavailable');
        if (!this.bot.timeRemainingSeconds) return this.$t('bots-kpi-time-zero');
        const language = getLocaleForHD();
        return humanizeDuration(this.bot.timeRemainingSeconds * 1000, { language, largest: 2 });
      },
      gamesRemaining() {
        if (!this.bot || !this.showFarmingMetrics) return this.$t('bots-kpi-unavailable');
        return this.bot.gamesToFarm.length;
      },
      cardsRemaining() {
        if (!this.bot || !this.showFarmingMetrics) return this.$t('bots-kpi-unavailable');
        return this.bot.cardsRemaining;
      },
    },
    watch: {
      idleGamesSignature: {
        immediate: true,
        handler() {
          this.refreshIdleNames();
        },
      },
    },
    created() {
      if (!this.bot) this.$router.replace({ name: 'bots' });
    },
    beforeDestroy() {
      this.namesSeq += 1;
    },
    methods: {
      namesFromGames(games, appIds) {
        const idleSet = new Set(appIds.map(Number));
        const names = {};
        (games || []).forEach(game => {
          const appId = Number(game && game.appId);
          if (!idleSet.has(appId) || !game.name) return;
          names[appId] = game.name;
        });
        return names;
      },
      cachedIdleNames(botName, appIds) {
        const names = {};
        ['games', 'gameStats'].forEach(resource => {
          const cached = peek(resource, botName);
          const games = (cached && cached.data && cached.data.games) || [];
          Object.assign(names, this.namesFromGames(games, appIds));
        });
        return names;
      },
      async refreshIdleNames() {
        this.namesSeq += 1;
        const seq = this.namesSeq;
        const botName = this.bot && this.bot.name;
        const appIds = (this.bot && this.bot.idleAppIds) || [];
        if (!botName || !appIds.length) {
          this.idleNamesByAppId = {};
          return;
        }

        // Names are optional. Reuse cached metadata first; never download the whole library
        // just to label a few configured AppIDs. Covers and AppIDs stay available if names fail.
        const kept = {};
        appIds.forEach(appId => {
          const current = this.idleNamesByAppId[appId] || this.idleNamesByAppId[String(appId)];
          if (current) kept[appId] = current;
        });
        this.idleNamesByAppId = {
          ...kept,
          ...this.cachedIdleNames(botName, appIds),
        };
        const missing = appIds.filter(appId => !this.idleNamesByAppId[appId]);
        if (!missing.length) return;

        try {
          const loaded = await isBotSocialPluginLoaded();
          if (!loaded || seq !== this.namesSeq || !this.bot || this.bot.name !== botName) return;

          const result = await loadGameStats(botName);
          if (seq !== this.namesSeq || !this.bot || this.bot.name !== botName) return;

          const games = (result && result.data && result.data.games) || [];
          this.idleNamesByAppId = {
            ...this.idleNamesByAppId,
            ...this.namesFromGames(games, appIds),
          };
        } catch {
          // Names are optional: AppIDs and covers stay visible if the lookup fails.
        }
      },
      async action(name, params = {}) {
        try {
          return await this.$http.botAction(this.bot.name, name, params);
        } catch (err) {
          this.$error(err.message);
        }
      },
      steamFeatureTooltip(labelKey) {
        const label = this.$t(labelKey);
        if (this.steamFeaturesReady) return label;
        return this.$t('bot-fav-buttons-needs-online', { action: label });
      },
      isNavigationDuplicated(err) {
        return Boolean(err && (err.name === 'NavigationDuplicated' || /redundant navigation/i.test(err.message || '')));
      },
      async openPluginFeature(routeName) {
        if (this.pluginNavPending || !this.steamFeaturesReady || !this.bot) return;

        const botName = this.bot.name;
        if (this.$route.name === routeName && this.$route.params.bot === botName) return;

        this.pluginNavPending = true;
        try {
          const ok = await ensureBotSocialPluginOrModal();
          if (!ok) return;
          if (!this.bot || this.bot.name !== botName) return;
          if (this.$route.name === routeName && this.$route.params.bot === botName) return;

          await this.$router.push({ name: routeName, params: { bot: botName } });
        } catch (err) {
          if (!this.isNavigationDuplicated(err)) this.$error(err.message);
        } finally {
          this.pluginNavPending = false;
        }
      },
      async update(params = {}) {
        return this.$store.dispatch('bots/updateBot', { name: this.bot.name, ...params });
      },
      async pause() {
        await this.action('pause', { permanent: true });
        await this.update({ paused: true });
      },
      async resume() {
        await this.action('resume');
        await this.update({ paused: false });
      },
      async start() {
        // Headless ASF stopped the bot while asking for input: answer it in the sign-in view.
        if (this.isRunningHeadless && hasRequiredInput(this.bot)) {
          this.$router.push(getInputRoute(this.bot));
          return;
        }

        await this.action('start');
        await this.update({ active: true });
      },
      async stop() {
        await this.action('stop');
        await this.update({ active: false });
      },
    },
  };
</script>

<style lang="scss">
  .bot-profile {
    display: grid;
    grid-column-gap: 0.5em;
    grid-template-areas: 'avatar meta' 'avatar actions';
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: auto auto;
  }

  .bot-profile__avatar-wrapper {
    background: var(--color-status);
    grid-area: avatar;
    height: 75px;
    padding: 2px;
    width: 75px;
  }

  .bot-profile__avatar {
    height: 100%;
    width: 100%;
  }

  .bot-profile__meta {
    min-width: 0;
  }

  .bot-profile__info {
    align-items: center;
    display: flex;
    gap: 0.5rem;
    min-width: 0;

    > .bot-profile__name {
      flex: 1 1 auto;
      min-width: 0;
      width: auto;
    }

    .pull-right {
      float: none;
      margin-left: auto;
    }
  }

  .bot-profile__wallet {
    flex-shrink: 0;
    text-align: right;
    white-space: nowrap;
  }

  .bot-profile__name {
    color: var(--h2-ink, var(--color-text));
    font-size: 1.25rem;
    font-weight: 650;
    margin: 0;
    min-width: 0;
  }

  .bot-profile__badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-top: 0.25rem;
  }

  .bot-profile__name {
    display: inline-block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    width: 100%;
  }

  .bot-profile__actions {
    align-items: center;
    display: flex;
    flex-wrap: nowrap;
    gap: 0.15rem;
    grid-area: actions;
    min-width: 0;

    .pull-right {
      float: none;
      margin-left: auto;
    }

    @media screen and (max-width: 530px) {
      flex-wrap: wrap;
    }
  }

  .bot-activity {
    margin-top: 1rem;
    min-width: 0;
  }

  .bot-activity__title,
  .bot-activity__lead,
  .bot-activity__custom,
  .bot-activity__section,
  .bot-activity__note {
    margin: 0;
  }

  .bot-activity__title {
    color: var(--h2-ink, var(--color-text));
    font-size: 1rem;
    font-weight: 650;
  }

  .bot-activity__lead,
  .bot-activity__custom,
  .bot-activity__note {
    color: var(--h2-muted, var(--color-text));
    font-size: 0.9rem;
    line-height: 1.4;
    margin-top: 0.25rem;
  }

  .bot-activity__section {
    font-size: 0.8rem;
    font-weight: 700;
    margin: 0.85rem 0 0.4rem;
  }

  .bot-farming-info {
    display: grid;
    grid-gap: 0.7em;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin: 0.85em 0 0;
    width: 100%;

    @media screen and (max-width: 530px) {
      grid-gap: 0.5em;
      grid-template-columns: 1fr;
    }
  }

  .bot-idle-games-scroll {
    max-height: min(42vh, 20rem);
    min-height: 0;
    overflow: auto;
  }
</style>
