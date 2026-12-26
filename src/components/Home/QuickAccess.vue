<template>
  <section class="home2-panel home2-panel--access" :aria-label="$t('home-quick-access')">
    <header class="home2-panel__head home2-panel__head--stack">
      <div class="home2-panel__title-group">
        <span class="home2-panel__badge-icon" aria-hidden="true">
          <FontAwesomeIcon icon="compass" fixedWidth></FontAwesomeIcon>
        </span>
        <div>
          <h2 class="home2-panel__title">{{ $t('home-quick-access') }}</h2>
          <p class="home2-panel__sub">{{ $t('home-quick-access-lead') }}</p>
        </div>
      </div>
    </header>

    <div class="home2-access-grid">
      <HomeAccessCard
        v-for="item in items"
        :key="item.route"
        :to="{ name: item.route }"
        :icon="item.icon"
        :title="$t(item.titleKey)"
        :hint="$t(item.hintKey)"
      ></HomeAccessCard>
    </div>
  </section>
</template>

<script>
  import HomeAccessCard from './AccessCard.vue';

  /** Secondary administration tools — primary operational actions live in the dashboard header. */
  const ACCESS_ITEMS = [
    {
      route: 'mass-editor',
      icon: 'paste',
      titleKey: 'mass-editor',
      hintKey: 'home-hint-mass-editor',
    },
    {
      route: 'plugins',
      icon: 'puzzle-piece',
      titleKey: 'plugins',
      hintKey: 'home-hint-plugins',
    },
    {
      route: 'asf-config',
      icon: 'edit',
      titleKey: 'asf-config',
      hintKey: 'home-hint-asf-config',
    },
    {
      route: 'ui-config',
      icon: 'wrench',
      titleKey: 'ui-config',
      hintKey: 'home-hint-ui-config',
    },
    {
      route: 'configuration',
      icon: 'cogs',
      titleKey: 'configuration',
      hintKey: 'home-hint-configuration',
    },
    {
      route: 'releases',
      icon: 'code-branch',
      titleKey: 'releases',
      hintKey: 'home-hint-releases',
    },
    {
      route: 'asf-bans',
      icon: 'ban',
      titleKey: 'asf-bans',
      hintKey: 'home-hint-asf-bans',
    },
  ];

  export default {
    name: 'HomeQuickAccess',
    components: { HomeAccessCard },
    data() {
      return {
        items: ACCESS_ITEMS,
      };
    },
  };
</script>

<style lang="scss">
  .home2-panel__sub {
    color: var(--h2-muted);
    font-size: var(--dash-secondary, 13px);
    line-height: 1.4;
    margin: 2px 0 0;
  }

  .home2-access-grid {
    display: grid;
    gap: 10px;
    grid-template-columns: 1fr;

    @media screen and (min-width: 560px) {
      grid-template-columns: repeat(auto-fill, minmax(min(275px, 100%), 1fr));
    }
  }

  @container dashboard (min-width: 1850px) {
    .home2-access-grid {
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
    }
  }

  @container dashboard (min-width: 2150px) {
    .home2-access-grid {
      grid-template-columns: repeat(7, minmax(0, 1fr));
    }
  }
</style>
