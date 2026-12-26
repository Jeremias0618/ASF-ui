<template>
  <div class="bot" :class="[`status--${bot.status}`, `activity--${bot.activity}`]">
    <a v-if="bot.steamid !== '0'" target="_blank" rel="noreferrer noopener" :href="bot.profileURL">
      <img v-tooltip="bot.name" class="bot__avatar" :src="bot.avatarURL" :alt="bot.viewableName">
    </a>
    <router-link v-else v-slot="{ navigate }" custom :to="{ name: 'bot', params: { bot: bot.name } }">
      <img v-tooltip="bot.name" class="bot__avatar" :src="bot.avatarURL" :alt="bot.viewableName" @click="navigate">
    </router-link>

    <router-link v-slot="{ navigate }" custom :to="{ name: 'bot', params: { bot: bot.name } }">
      <div
        class="bot__status"
        :aria-label="cardAriaLabel"
        @click="navigate"
      >
        <span v-tooltip.bottom-start="bot.name" class="bot__status-property bot__status-property--name">{{ bot.viewableName }}</span>
        <span class="bot__badges" :title="activityDetail">
          <span class="bot-activity-badge" :class="`is-${bot.connection}`">{{ connectionLabel }}</span>
          <span class="bot-activity-badge" :class="`is-${bot.activity}`">{{ activityLabel }}</span>
        </span>
        <GameIconStack
          v-if="cardGames.length"
          :games="cardGames"
          :botName="bot.name"
          :ariaLabel="gamesAriaLabel"
          @more="openBotModal"
        ></GameIconStack>
      </div>
    </router-link>

    <div class="bot__actions">
      <router-link v-for="button in selectedButtons" v-if="button.name !== 'pause'" :key="button.name" v-tooltip="$t(`bot-fav-buttons-${button.name}`)" :aria-label="$t(`bot-fav-buttons-${button.name}`)" :to="{ name: `bot-${button.name}`, params: { bot: bot.name } }">
        <span class="bot__action"><FontAwesomeIcon :icon="button.icon"></FontAwesomeIcon></span>
      </router-link>

      <span v-if="bot.paused && bot.active && isPauseButtonSelected" v-tooltip="$t('bot-title-resume', { bot: bot.name })" class="bot__action" role="button" tabindex="0" :aria-label="$t('bot-title-resume', { bot: bot.name })" @click="resume" @keydown.enter.prevent="resume"><FontAwesomeIcon icon="play"></FontAwesomeIcon></span>
      <span v-if="!bot.paused && bot.active && isPauseButtonSelected" v-tooltip="$t('bot-title-pause', { bot: bot.name })" class="bot__action" role="button" tabindex="0" :aria-label="$t('bot-title-pause', { bot: bot.name })" @click="pause" @keydown.enter.prevent="pause"><FontAwesomeIcon icon="pause"></FontAwesomeIcon></span>

      <span v-if="!bot.active" v-tooltip="$t('bot-title-start', { bot: bot.name })" class="bot__action" role="button" tabindex="0" :aria-label="$t('bot-title-start', { bot: bot.name })" @click="start" @keydown.enter.prevent="start"><FontAwesomeIcon icon="power-off"></FontAwesomeIcon></span>
      <span v-if="bot.active" v-tooltip="$t('bot-title-stop', { bot: bot.name })" class="bot__action" role="button" tabindex="0" :aria-label="$t('bot-title-stop', { bot: bot.name })" @click="stop" @keydown.enter.prevent="stop"><FontAwesomeIcon icon="power-off"></FontAwesomeIcon></span>
    </div>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import { getInputRoute, hasRequiredInput } from '../../utils/botLogin';
  import { BotActivity, BotConnection, showsConfiguredIdle } from '../../utils/botActivity';
  import GameIconStack from './GameIconStack.vue';
  import { namesFromBotCache } from '../../utils/game-metadata';

  const quickActionButtons = [
    { name: '2fa', icon: 'lock' },
    { name: 'bgr', icon: 'key' },
    { name: 'config', icon: 'wrench' },
    { name: 'pause', icon: 'none' },
  ];

  export default {
    name: 'BotCard',
    components: { GameIconStack },
    props: {
      bot: Object,
    },
    computed: {
      ...mapGetters({
        favButtons: 'settings/favButtons',
        isRunningHeadless: 'asf/isRunningHeadless',
      }),
      isPauseButtonSelected() {
        return this.selectedButtons.filter(e => e.name === 'pause').length > 0;
      },
      selectedButtons() {
        return Array.from(this.favButtons.toString(2))
          .reverse()
          .reduce((activeButtons, enabled, index) => {
            if (enabled === '1') activeButtons.push(quickActionButtons[index]);
            return activeButtons;
          }, []);
      },
      connectionLabel() {
        if (this.bot.connection === BotConnection.ATTENTION) return this.$t('bot-connection-attention');
        if (this.bot.connection === BotConnection.DISABLED) return this.$t('bot-status-disabled');
        if (this.bot.connection === BotConnection.OFFLINE) return this.$t('bot-status-offline');
        if (this.bot.connection === BotConnection.ONLINE) return this.$t('bot-status-online');
        return this.$t('bot-activity-unknown');
      },
      activityLabel() {
        const key = `bot-activity-${this.bot.activity}`;
        return this.$t(key);
      },
      activityDetail() {
        const { bot } = this;
        if (bot.connection === BotConnection.ATTENTION) return this.$t('bot-status-input');
        if (bot.activity === BotActivity.FARMING) {
          return this.$t('bot-card-farming-detail', {
            games: bot.gamesToFarm.length,
            cards: bot.cardsRemaining,
          });
        }
        if (bot.activity === BotActivity.PAUSED) {
          const pending = bot.gamesToFarm.length
            ? this.$t('bot-card-paused-detail', { n: bot.gamesToFarm.length })
            : this.$t('bot-activity-paused');
          if (showsConfiguredIdle(bot)) {
            return `${pending} · ${this.$t('bot-card-idle-detail', { n: bot.idleAppIds.length })}`;
          }
          return pending;
        }
        if (bot.activity === BotActivity.IDLE) {
          return this.$t('bot-card-idle-detail', { n: bot.idleAppIds.length });
        }
        if (bot.activity === BotActivity.BLOCKED) return this.$t('bot-activity-blocked-detail');
        if (!bot.isConnected) return this.$t('bot-card-offline-detail');
        if (bot.gamesToFarm.length) {
          return this.$t('bot-card-queued-detail', { n: bot.gamesToFarm.length });
        }
        return this.$t('bot-activity-inactive');
      },
      cardGames() {
        const { bot } = this;
        if (!bot || !bot.active || !bot.isConnected) return [];
        if (bot.activity === BotActivity.FARMING && bot.currentGamesFarming.length) {
          return bot.currentGamesFarming.map(game => ({
            appId: game.AppID || game.appID,
            name: game.GameName || game.gameName,
          }));
        }
        if (showsConfiguredIdle(bot)) {
          return bot.idleAppIds.map(appId => ({ appId }));
        }
        return [];
      },
      gamesAriaLabel() {
        if (this.bot.activity === BotActivity.FARMING) return this.$t('bot-card-farming-games');
        return this.$t('bot-card-idle-games');
      },
      cardAriaLabel() {
        return [this.bot.viewableName, this.connectionLabel, this.activityLabel, this.activityDetail]
          .filter(Boolean)
          .join('. ');
      },
      cardGamesSignature() {
        return `${this.bot && this.bot.name}|${this.cardGames.map(game => game.appId).join(',')}`;
      },
    },
    watch: {
      cardGamesSignature: {
        immediate: true,
        handler() {
          this.refreshCardGameNames();
        },
      },
    },
    methods: {
      refreshCardGameNames() {
        const appIds = this.cardGames.map(game => game.appId);
        if (!appIds.length || !this.bot) return;
        namesFromBotCache(this.bot.name, appIds);
      },
      openBotModal() {
        if (this.$route.name === 'bot' && this.$route.params.bot === this.bot.name) return;
        this.$router.push({ name: 'bot', params: { bot: this.bot.name } }).catch(() => {});
      },
      async pause() {
        try {
          await this.$http.botAction(this.bot.name, 'pause', { permanent: true, resumeInSeconds: 0 });
          await this.$store.dispatch('bots/updateBot', { name: this.bot.name, paused: true });
        } catch (err) {
          this.$error(err.message);
        }
      },
      async resume() {
        try {
          await this.$http.botAction(this.bot.name, 'resume');
          await this.$store.dispatch('bots/updateBot', { name: this.bot.name, paused: false });
        } catch (err) {
          this.$error(err.message);
        }
      },
      async start() {
        try {
          // Headless ASF stopped the bot while asking for input: answer it in the sign-in view.
          if (this.isRunningHeadless && hasRequiredInput(this.bot)) {
            this.$router.push(getInputRoute(this.bot));
            return;
          }

          await this.$http.botAction(this.bot.name, 'start');
          await this.$store.dispatch('bots/updateBot', { name: this.bot.name, active: true });
        } catch (err) {
          this.$error(err.message);
        }
      },
      async stop() {
        try {
          await this.$http.botAction(this.bot.name, 'stop');
          await this.$store.dispatch('bots/updateBot', { name: this.bot.name, active: false });
        } catch (err) {
          this.$error(err.message);
        }
      },
    },
  };
</script>

<style lang="scss" scoped>
  .bot {
    align-items: center;
    background: var(--h2-shell, var(--color-background-light));
    border: 1px solid var(--h2-border, transparent);
    border-radius: 9px;
    border-top: 3px solid var(--color-status);
    display: grid;
    gap: 8px;
    grid-template-areas: 'avatar meta buttons';
    grid-template-columns: auto minmax(0, 1fr) auto;
    min-height: 60px;
    padding: 8px 10px;
    transition: border .3s;
  }

  .bot__avatar {
    border-radius: 8px;
    cursor: pointer;
    display: block;
    height: 38px;
    object-fit: cover;
    width: 38px;
  }

  .bot__status {
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    overflow: hidden;
  }

  .bot__badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.22rem;
  }

  .bot .bot-activity-badge {
    font-size: 11px;
    padding: 2px 7px;
  }

  .bot__status-property {
    display: inline-block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .bot__status-property--name {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
  }

  .bot__actions {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    grid-area: buttons;
    justify-content: flex-end;
    max-width: 7.5rem;
  }

  .bot__action {
    color: var(--h2-muted-2, var(--color-text-secondary));
    cursor: pointer;
    display: block;
    padding: 0.32em;
    transition: color .3s;

    &:hover,
    &:focus-visible {
      color: var(--h2-ink, var(--color-text-dark));
    }
  }
</style>
