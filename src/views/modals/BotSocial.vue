<template>
  <main
    v-if="bot"
    class="main-container bot-social"
    :class="{
      'bot-social--inventory': feature === 'inventory',
      'bot-social--games': feature === 'games',
      'bot-social--wishlist': feature === 'wishlist',
      'bot-social--reviews': feature === 'reviews'
    }"
  >
    <header class="bot-social__header">
      <p class="bot-social__eyebrow">{{ bot.viewableName }}</p>
      <h2 class="bot-social__title">{{ title }}</h2>
      <p v-if="feature !== 'inventory'" class="bot-social__lead">{{ lead }}</p>
    </header>

    <div
      class="bot-social__body"
      :class="{
        'bot-social__body--inventory': feature === 'inventory',
        'bot-social__body--games': feature === 'games',
        'bot-social__body--wishlist': feature === 'wishlist',
        'bot-social__body--reviews': feature === 'reviews'
      }"
    >
      <InventoryTab
        v-if="feature === 'inventory'"
        :botName="bot.name"
        @plugin-missing="pluginMissing = true"
      ></InventoryTab>
      <FriendsTab
        v-else-if="feature === 'friends'"
        :botName="bot.name"
        :pluginMissing="pluginMissing"
        @plugin-missing="pluginMissing = true"
      ></FriendsTab>
      <CommunityTab
        v-else-if="feature === 'community'"
        :botName="bot.name"
        :pluginMissing="pluginMissing"
        @plugin-missing="pluginMissing = true"
      ></CommunityTab>
      <OwnReviewsTab
        v-else-if="feature === 'reviews'"
        :botName="bot.name"
        :pluginMissing="pluginMissing"
        @plugin-missing="pluginMissing = true"
      ></OwnReviewsTab>
      <GamesTab
        v-else-if="feature === 'games'"
        :botName="bot.name"
        :pluginMissing="pluginMissing"
        @plugin-missing="pluginMissing = true"
      ></GamesTab>
      <WishlistTab
        v-else-if="feature === 'wishlist'"
        :botName="bot.name"
        :pluginMissing="pluginMissing"
        @plugin-missing="pluginMissing = true"
      ></WishlistTab>
    </div>
  </main>
</template>

<script>
  import FriendsTab from '../../features/bot-social/components/FriendsTab.vue';
  import CommunityTab from '../../features/bot-social/components/CommunityTab.vue';
  import GamesTab from '../../features/bot-social/components/GamesTab.vue';
  import InventoryTab from '../../features/bot-social/components/InventoryTab.vue';
  import OwnReviewsTab from '../../features/bot-social/components/OwnReviewsTab.vue';
  import WishlistTab from '../../features/bot-social/components/WishlistTab.vue';
  import { isPluginMissingError } from '../../features/bot-social/api/bot-social';
  import { loadStatus } from '../../features/bot-social/cache/bot-social-queries';

  const FEATURES = new Set(['inventory', 'friends', 'community', 'reviews', 'games', 'wishlist']);

  export default {
    name: 'BotSocial',
    components: {
      InventoryTab, FriendsTab, CommunityTab, OwnReviewsTab, GamesTab, WishlistTab,
    },
    data() {
      return {
        pluginMissing: false,
      };
    },
    computed: {
      bot() {
        return this.$store.getters['bots/bot'](this.$route.params.bot);
      },
      feature() {
        const fromMeta = this.$route.meta?.feature;
        return FEATURES.has(fromMeta) ? fromMeta : 'inventory';
      },
      title() {
        return this.$t(`bot-social-tab-${this.feature}`);
      },
      lead() {
        return this.$t(`bot-social-lead-${this.feature}`);
      },
    },
    watch: {
      'feature': {
        immediate: true,
        handler() {
          if (this.bot && this.feature !== 'inventory') this.probePlugin();
        },
      },
      'bot.name': function onBotNameChange(name) {
        if (!name) {
          this.$router.replace({ name: 'bots' });
          return;
        }
        this.pluginMissing = false;
        if (this.feature !== 'inventory') this.probePlugin();
      },
    },
    created() {
      if (!this.bot) this.$router.replace({ name: 'bots' });
    },
    methods: {
      async probePlugin() {
        try {
          await loadStatus(this.bot.name, { force: false });
          this.pluginMissing = false;
        } catch (err) {
          this.pluginMissing = isPluginMissingError(err);
        }
      },
    },
  };
</script>
