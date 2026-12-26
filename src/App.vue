<template>
  <div class="app" :class="[{ 'app--not-authorized': !authenticated, 'app--small-navigation': smallNavigation, 'app--boxed-layout': boxedLayout, 'app--dark-mode': darkMode, 'app--home-shell': isHomeShell, 'app--bare': isBareLayout }, themeClass]">
    <HomeShell v-if="isHomeShell">
      <router-view></router-view>
    </HomeShell>

    <template v-else>
      <router-view></router-view>
    </template>

    <AppSideMenu></AppSideMenu>
    <AppModal></AppModal>
    <PluginMissingModal></PluginMissingModal>
    <vue-snotify></vue-snotify>
  </div>
</template>

<script>
  import { mapGetters, mapActions } from 'vuex';
  import AppSideMenu from './components/App/SideMenu.vue';
  import AppModal from './components/App/Modal.vue';
  import PluginMissingModal from './features/bot-social/plugin-gate/missing-modal.vue';
  import HomeShell from './components/Home/Shell.vue';
  import { STATUS } from './utils/getStatus';
  import './style/home.scss';

  const BARE_ROUTES = new Set(['login', 'setup', 'welcome']);

  export default {
    name: 'App',
    metaInfo: {
      title: 'ArchiSteamFarm',
      titleTemplate: 'ASF | %s',
    },
    components: {
      AppSideMenu, AppModal, PluginMissingModal, HomeShell,
    },
    computed: {
      ...mapGetters({
        authenticated: 'auth/authenticated',
        smallNavigation: 'layout/smallNavigation',
        sideMenu: 'layout/sideMenu',
        boxedLayout: 'layout/boxed',
        theme: 'storage/theme',
        darkMode: 'storage/darkMode',
        version: 'asf/version',
        buildVariant: 'asf/buildVariant',
        status: 'auth/status',
      }),
      themeClass() {
        return `theme-${this.theme}`;
      },
      isBareLayout() {
        const { name } = this.$route;
        const path = this.$route.path || '';
        if (this.$route.meta && this.$route.meta.bare) return true;
        if (name && BARE_ROUTES.has(name)) return true;
        return BARE_ROUTES.has(path.replace(/^\//, '').split('/')[0]);
      },
      isHomeShell() {
        // All authenticated app routes use home2. Never fall back to classic chrome (FOUC).
        return !this.isBareLayout;
      },
    },
    watch: {
      darkMode: {
        immediate: true,
        handler(value) {
          document.documentElement.style.setProperty('--color-background-dark', (value) ? '#0c0c0c' : '#a7a7a7');
        },
      },
      $route: {
        immediate: true,
        handler(value) {
          document.body.style.overflowY = (value.meta && value.meta.modal) ? 'hidden' : 'auto';
        },
      },
      status: {
        immediate: true,
        handler(value) {
          const routeName = this.$route.name;
          switch (value) {
            case STATUS.UNAUTHORIZED:
              if (routeName && routeName !== 'login' && routeName !== 'welcome') {
                this.$router.replace({ name: 'login' });
              }
              break;
            case STATUS.GATEWAY_TIMEOUT:
            case STATUS.RATE_LIMITED:
            case STATUS.NETWORK_ERROR:
              if (routeName && routeName !== 'setup' && routeName !== 'login' && routeName !== 'welcome') {
                this.$router.replace({ name: 'setup' });
              }
              break;
          }
        },
      },
    },
    mounted() {
      window.addEventListener('resize', this.handleResize);
    },
    beforeDestroy() {
      window.removeEventListener('resize', this.handleResize);
    },
    methods: {
      ...mapActions({
        toggleNavigation: 'layout/toggleNavigation',
      }),
      handleResize() {
        const width = document.body.clientWidth;

        if ((width <= 700 && !this.smallNavigation) || (width > 700 && this.smallNavigation)) {
          this.toggleNavigation();
        }
      },
    },
  };
</script>

<style lang="scss">
  @import './style/settings';
  @import './style/components';

  :root {
    --navigation-width: #{$size-navigation};
    --navigation-height: #{$size-navigation-small};
    --color-theme: #{$color-theme-blue};
    --color-theme-dark: #{darken($color-theme-blue, 5)};
    --color-theme-light: #{lighten($color-theme-blue, 5)};
    --color-text: #{$color-text};
    --color-text-dark: #{$color-text-dark};
    --color-text-info: #{$color-text-info};
    --color-text-secondary: #{darken($color-text, 10)};
    --color-text-disabled: #{darken($color-text, 25)};
    --color-border: #{darken($color-text, 25)};
    --color-background: #ecf0f5;
    --color-background-modal: #ecf0f5;
    --color-background-light: #fff;
    --color-background-dark: #a7a7a7;
    --color-navigation: #222d32;
    --color-navigation-dark: #{darken(#222d32, 3)};
    --color-navigation-darker: #{darken(#222d32, 10)};

    --color-button-cancel: #{$color-theme-red};
    --color-button-cancel-active: #{lighten($color-theme-red, 5)};
    --color-button-default: #222d32;

    --color-releases-pre: var(--color-text-secondary);
    --color-releases-code: rgb(27 31 35 / 5%);
  }

  html {
    font-family: 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif;
    font-size: 16px;
    height: 100%;
  }

  body {
    background: var(--color-background-dark);
    height: 100%;
    margin: 0;
  }

  body:has(.app--home-shell.app--dark-mode) {
    background: #111827;
  }

  body:has(.app--home-shell:not(.app--dark-mode)) {
    background: #f7f9fb;
  }

  body:has(.app--bare) {
    background: var(--color-background-dark);
  }

  @media screen and (max-height: 835px), screen and (max-width: 1366px) {
    html {
      font-size: 14px;
    }
  }

  @media screen and (max-height: 720px), screen and (max-width: 1000px) {
    html {
      font-size: 12px;
    }
  }

  ::-webkit-scrollbar {
    background: transparent;
    height: 8px;
    width: 8px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: #c4c9d4;
    background-clip: padding-box;
    border: 2px solid transparent;
    border-radius: 999px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: #98a2b3;
    background-clip: padding-box;
    border: 2px solid transparent;
  }

  * {
    scrollbar-color: #c4c9d4 transparent;
    scrollbar-width: thin;
  }

  .app--dark-mode {
    * {
      scrollbar-color: #64748b transparent;
    }

    *::-webkit-scrollbar-thumb {
      background: #475569;
      background-clip: padding-box;
      border: 2px solid transparent;
    }

    *::-webkit-scrollbar-thumb:hover {
      background: #64748b;
      background-clip: padding-box;
      border: 2px solid transparent;
    }
  }

  a {
    text-decoration: none;
  }

  .app {
    background: var(--color-background);
    color: var(--color-text-dark);
    width: 100%;
    -webkit-overflow-scrolling: touch;
  }

  .app--small-navigation {
    --navigation-width: #{$size-navigation-small};
  }

  .app--boxed-layout {
    @media screen and (min-width: 1250px) {
      box-shadow: 0 0 25px 0 var(--color-navigation-dark);
      max-width: 1250px;
      margin: 0 auto;
      overflow-x: hidden;
      position: relative;
    }
  }

  .app--dark-mode {
    --color-background: #111;
    --color-background-light: #222;
    --color-background-modal: #2d2d2d;
    --color-text: #e0e0e0;
    --color-text-dark: #94999b;
    --color-text-info: #ffa500;
    --color-border: rgba(0, 0, 0, .5);
    --color-text-secondary: #{darken(#bfbfbf, 10)};
    --color-text-disabled: #{darken(#bfbfbf, 20)};
    --color-button-default: #4f5454;
    --color-releases-pre: var(--color-text-dark);
    --color-releases-code: rgb(205 217 229 / 15%);
  }

  .theme-blue {
    --color-theme: #{$color-theme-blue};
    --color-theme-dark: #{darken($color-theme-blue, 5)};
    --color-theme-light: #{lighten($color-theme-blue, 5)};
  }

  .theme-red {
    --color-theme: #{$color-theme-red};
    --color-theme-dark: #{darken($color-theme-red, 5)};
    --color-theme-light: #{lighten($color-theme-red, 5)};
    --color-button-cancel: #{darken($color-theme-orange, 5)};
    --color-button-cancel-active: #{$color-theme-orange};
  }

  .theme-teal {
    --color-theme: #{$color-theme-teal};
    --color-theme-dark: #{darken($color-theme-teal, 5)};
    --color-theme-light: #{lighten($color-theme-teal, 5)};
  }

  .theme-purple {
    --color-theme: #{$color-theme-purple};
    --color-theme-dark: #{darken($color-theme-purple, 5)};
    --color-theme-light: #{lighten($color-theme-purple, 5)};
  }

  .theme-green {
    --color-theme: #{$color-theme-green};
    --color-theme-dark: #{darken($color-theme-green, 5)};
    --color-theme-light: #{lighten($color-theme-green, 5)};
  }

  .theme-orange {
    --color-theme: #{$color-theme-orange};
    --color-theme-dark: #{darken($color-theme-orange, 5)};
    --color-theme-light: #{lighten($color-theme-orange, 5)};
  }

  /* Brighter accents in dark home2 so theme selection stays readable. */
  .app--home-shell.app--dark-mode {
    &.theme-blue {
      --color-theme: #5b9fff;
      --color-theme-dark: #4f8cff;
      --color-theme-light: #7eb3ff;
    }

    &.theme-red {
      --color-theme: #f87171;
      --color-theme-dark: #ef4444;
      --color-theme-light: #fca5a5;
    }

    &.theme-teal {
      --color-theme: #2dd4bf;
      --color-theme-dark: #14b8a6;
      --color-theme-light: #5eead4;
    }

    &.theme-purple {
      --color-theme: #a78bfa;
      --color-theme-dark: #8b5cf6;
      --color-theme-light: #c4b5fd;
    }

    &.theme-green {
      --color-theme: #34d399;
      --color-theme-dark: #10b981;
      --color-theme-light: #6ee7b7;
    }

    &.theme-orange {
      --color-theme: #fbbf24;
      --color-theme-dark: #f59e0b;
      --color-theme-light: #fcd34d;
    }
  }

  .content {
    box-sizing: border-box;
    display: grid;
    grid-template-rows: 1fr auto;
    grid-template-areas: 'main' 'footer';
    min-height: 100vh;
    padding-left: var(--navigation-width);
    padding-top: var(--navigation-height);
    position: relative;
    transition: ease-in-out padding .3s;

    > main {
      box-sizing: border-box;
      grid-area: main;
      min-width: 0;

      &.main-container--fullheight {
        height: calc(100vh - 2 * var(--navigation-height));
      }
    }

    @media screen and (max-width: 700px) {
      padding-left: $size-navigation-small;
    }
  }

  .app--home-shell {
    /* Field controls must live on .app — modals are outside .home2-shell. */
    --h2-surface: #f7f9fb;
    --h2-shell: #ffffff;
    --h2-soft: #eef2f6;
    --h2-field: #ffffff;
    --h2-border: #e4e7ec;
    --h2-ink: #101828;
    --h2-muted: #667085;
    --h2-muted-2: #475467;
    --h2-brand: var(--color-theme, #367fa9);
    --h2-brand-600: var(--color-theme-dark, #2f6d91);
    --h2-brand-50: color-mix(in srgb, var(--color-theme, #367fa9) 12%, transparent);
    --h2-tone-blue: #1d4ed8;
    --h2-tone-blue-bg: rgba(29, 78, 216, 0.1);
    --h2-tone-green: #15803d;
    --h2-tone-green-bg: rgba(21, 128, 61, 0.11);
    --h2-tone-cyan: #0e7490;
    --h2-tone-cyan-bg: rgba(14, 116, 144, 0.11);
    --h2-tone-purple: #6d28d9;
    --h2-tone-purple-bg: rgba(109, 40, 217, 0.1);
    --h2-tone-amber: #b45309;
    --h2-tone-amber-bg: rgba(180, 83, 9, 0.12);
    --h2-tone-slate: #475467;
    --h2-tone-slate-bg: rgba(71, 84, 103, 0.1);

    background: #f7f9fb;
    font-family: 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif;
    font-variant-numeric: normal;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;

    &.app--dark-mode {
      --h2-surface: #111827;
      --h2-shell: #1b2233;
      --h2-soft: #2a3347;
      /* Field surface: dark enough for near-white text to read clearly. */
      --h2-field: #334155;
      --h2-border: rgba(255, 255, 255, 0.1);
      --h2-ink: #f8fafc;
      --h2-muted: #cbd5e1;
      --h2-muted-2: #a5b4c8;
      --h2-brand: var(--color-theme-light, var(--color-theme, #5b9fff));
      --h2-brand-600: var(--color-theme-light, var(--color-theme, #5b9fff));
      --h2-brand-50: color-mix(in srgb, var(--color-theme, #5b9fff) 26%, transparent);
      --h2-tone-blue: #93c5fd;
      --h2-tone-blue-bg: rgba(147, 197, 253, 0.16);
      --h2-tone-green: #6ee7b7;
      --h2-tone-green-bg: rgba(110, 231, 183, 0.16);
      --h2-tone-cyan: #67e8f9;
      --h2-tone-cyan-bg: rgba(103, 232, 249, 0.16);
      --h2-tone-purple: #c4b5fd;
      --h2-tone-purple-bg: rgba(196, 181, 253, 0.16);
      --h2-tone-amber: #fcd34d;
      --h2-tone-amber-bg: rgba(252, 211, 77, 0.16);
      --h2-tone-slate: #cbd5e1;
      --h2-tone-slate-bg: rgba(203, 213, 225, 0.12);
      background: #111827;
    }

    .content {
      padding: 0;
    }

    .content > main.main-container--fullheight,
    .content > main.home-page,
    .home2-shell__content-inner > main.bots-overview {
      height: auto;
      min-height: 0;
    }
  }

  .app--bare {
    background: var(--color-background-dark);
    min-height: 100vh;
    min-height: 100dvh;

    .main-container {
      padding-left: 0;
      padding-top: 0;
    }

    .main-container--center {
      min-height: 100vh;
      min-height: 100dvh;
    }
  }
</style>
