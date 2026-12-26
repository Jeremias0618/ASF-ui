<template>
  <div v-if="bot.games.length" class="bot-games-panel">
    <div v-if="gameName" class="bot-games-text">
      <template v-for="(game, index) in bot.games">
        <a
          :key="game.AppID"
          class="bot-games-text__link"
          :class="{ 'is-farming': game.farming }"
          target="_blank"
          rel="noreferrer noopener"
          :href="storeUrl(game.AppID)"
        >{{ game.GameName }}</a><span v-if="index < bot.games.length - 1" :key="`sep-${game.AppID}`">, </span>
      </template>
    </div>

    <div v-else class="bot-games">
      <a
        v-for="game in bot.games"
        :key="game.AppID"
        v-tooltip="game.GameName"
        class="bot-game"
        :class="game.farming ? 'is-farming' : 'is-queued'"
        target="_blank"
        rel="noreferrer noopener"
        :href="storeUrl(game.AppID)"
        :aria-label="gameLabel(game)"
      >
        <div class="bot-game__info">
          <span class="bot-game__state">{{ game.farming ? $t('bot-games-active') : $t('bot-games-queued') }}</span>
          <span class="bot-game__name">{{ game.GameName }}</span>
        </div>
        <div class="bot-game__background">
          <GameCoverImage
            class="bot-game__cover"
            :appId="game.AppID"
            :name="game.GameName"
            :botName="bot.name"
            :alt="game.GameName"
            variant="banner"
            loading="lazy"
          ></GameCoverImage>
        </div>
      </a>
    </div>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import GameCoverImage from '../../features/bot-social/components/games/cover-image.vue';

  export default {
    name: 'BotGames',
    components: { GameCoverImage },
    props: {
      bot: Object,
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
      gameLabel(game) {
        const state = game.farming ? this.$t('bot-games-active') : this.$t('bot-games-queued');
        return `${game.GameName} — ${state}`;
      },
    },
  };
</script>

<style lang="scss">
  .bot-games-panel {
    container-name: bot-games;
    container-type: inline-size;
    margin: 1em 0 0;
    max-height: min(42vh, 20rem);
    min-width: 0;
    overflow: auto;
    width: 100%;
  }

  .bot-games {
    display: grid;
    font-size: 0.8em;
    grid-gap: 0.35em;
    grid-template-columns: 1fr;
    width: 100%;
  }

  @container bot-games (min-width: 280px) {
    .bot-games {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @container bot-games (min-width: 460px) {
    .bot-games {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .bot-game {
    color: inherit;
    min-width: 0;
    position: relative;
    text-decoration: none;
    width: 100%;
  }

  .bot-game__info {
    align-items: center;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    height: 100%;
    justify-content: center;
    left: 0;
    padding: 0.7em;
    position: absolute;
    top: 0;
    width: 100%;
    z-index: 2;
  }

  .bot-game__state {
    color: #fff;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .bot-game__name {
    color: #fff;
    font-weight: bold;
    overflow: hidden;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
    width: 100%;
  }

  .bot-game__background {
    border: 2px solid var(--color-status);
    border-radius: 6px;
    box-sizing: border-box;
    line-height: 0;
    overflow: hidden;
  }

  .bot-game.is-queued .bot-game__background {
    border-color: var(--h2-tone-slate, #898989);
  }

  .bot-game.is-farming .bot-game__background {
    border-color: var(--h2-tone-green, #90ba3c);
  }

  .bot-game__cover {
    aspect-ratio: 460 / 215;
    display: block;
    width: 100%;

    .game-cover-img__media {
      filter: blur(1px) brightness(0.4);
      height: 100%;
      object-fit: cover;
      width: 100%;
    }
  }

  .bot-games-text {
    display: flex;
    flex-wrap: wrap;
    width: 100%;
  }

  .bot-games-text__link {
    color: var(--h2-ink, var(--color-text-dark));
  }

  .bot-games-text__link.is-farming {
    font-weight: 700;
  }
</style>
