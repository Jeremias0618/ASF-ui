<template>
  <div v-if="appIds.length" class="bot-idle-games-panel">
    <div v-if="gameName" class="bot-idle-games-text">
      <template v-for="(appId, index) in appIds">
        <a
          :key="appId"
          class="bot-idle-games-text__link"
          target="_blank"
          rel="noreferrer noopener"
          :href="storeUrl(appId)"
        >{{ labelFor(appId) }}</a><span v-if="index < appIds.length - 1" :key="`sep-${appId}`">, </span>
      </template>
    </div>

    <div v-else class="bot-idle-games">
      <a
        v-for="appId in appIds"
        :key="appId"
        class="bot-idle-games__item"
        target="_blank"
        rel="noreferrer noopener"
        :href="storeUrl(appId)"
        :aria-label="labelFor(appId)"
      >
        <GameCoverImage
          class="bot-idle-games__cover"
          :appId="appId"
          :name="labelFor(appId)"
          :botName="botName"
          :alt="labelFor(appId)"
          variant="banner"
          loading="lazy"
        ></GameCoverImage>
        <span class="bot-idle-games__shade" aria-hidden="true"></span>
        <span class="bot-idle-games__name">{{ labelFor(appId) }}</span>
      </a>
    </div>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import GameCoverImage from '../../features/bot-social/components/games/cover-image.vue';

  export default {
    name: 'BotIdleGames',
    components: { GameCoverImage },
    props: {
      appIds: {
        type: Array,
        default: () => [],
      },
      namesByAppId: {
        type: Object,
        default: () => ({}),
      },
      botName: {
        type: String,
        default: '',
      },
    },
    computed: {
      ...mapGetters({
        gameName: 'settings/gameName',
      }),
    },
    methods: {
      storeUrl(appId) {
        return `https://store.steampowered.com/app/${appId}/`;
      },
      labelFor(appId) {
        const name = this.namesByAppId[appId] || this.namesByAppId[String(appId)];
        if (name) return name;
        return this.$t('bot-idle-unknown-game', { appId });
      },
    },
  };
</script>

<style lang="scss">
  .bot-idle-games-panel {
    container-name: bot-idle-games;
    container-type: inline-size;
    min-width: 0;
    width: 100%;
  }

  .bot-idle-games {
    display: grid;
    gap: 0.4rem;
    grid-template-columns: 1fr;
    width: 100%;
  }

  @container bot-idle-games (min-width: 280px) {
    .bot-idle-games {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @container bot-idle-games (min-width: 460px) {
    .bot-idle-games {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .bot-idle-games-text {
    display: flex;
    flex-wrap: wrap;
    width: 100%;
  }

  .bot-idle-games-text__link {
    color: var(--h2-ink, var(--color-text-dark));
  }

  .bot-idle-games__item {
    border: 2px solid var(--h2-tone-purple, #7c3aed);
    border-radius: 6px;
    box-sizing: border-box;
    display: block;
    line-height: 0;
    overflow: hidden;
    position: relative;
  }

  .bot-idle-games__shade {
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.72));
    bottom: 0;
    left: 0;
    pointer-events: none;
    position: absolute;
    right: 0;
    top: 35%;
    z-index: 1;
  }

  .bot-idle-games__name {
    bottom: 0.4rem;
    box-sizing: border-box;
    color: #f8fafc;
    font-size: 0.75rem;
    font-weight: 700;
    left: 0;
    line-height: 1.25;
    overflow: hidden;
    padding: 0 0.45rem;
    pointer-events: none;
    position: absolute;
    right: 0;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
    z-index: 2;
  }

  .bot-idle-games__cover {
    aspect-ratio: 460 / 215;
    display: block;
    width: 100%;

    .game-cover-img__media {
      height: 100%;
      object-fit: cover;
      width: 100%;
    }

    .game-cover-img__placeholder {
      align-items: center;
      background: #1f2937;
      color: #e5e7eb;
      display: flex;
      font-size: 0.85rem;
      font-weight: 700;
      height: 100%;
      justify-content: center;
      min-height: 3.5rem;
    }
  }
</style>
