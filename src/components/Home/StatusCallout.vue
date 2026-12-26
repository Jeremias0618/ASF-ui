<template>
  <section class="home2-panel home2-instance-panel" :aria-label="$t('home-instance-title')">
    <header class="home2-panel__head">
      <div class="home2-panel__title-group">
        <span class="home2-panel__badge-icon" aria-hidden="true">
          <FontAwesomeIcon icon="server" fixedWidth></FontAwesomeIcon>
        </span>
        <h2 class="home2-panel__title">{{ $t('home-instance-title') }}</h2>
      </div>

      <router-link class="home2-panel__link" :to="{ name: 'asf-config' }">
        <span>{{ $t('asf-config') }}</span>
        <FontAwesomeIcon icon="chevron-right" fixedWidth aria-hidden="true"></FontAwesomeIcon>
      </router-link>
    </header>

    <dl class="home2-instance-list">
      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-instance-ipc') }}</dt>
        <dd class="home2-instance-row__val">
          <span class="home2-status-pill" :class="`is-${ipcBadge.tone}`">
            <span class="home2-status-pill__dot" aria-hidden="true"></span>
            <span>{{ ipcBadge.label }}</span>
          </span>
        </dd>
      </div>

      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-instance-asf') }}</dt>
        <dd class="home2-instance-row__val home2-instance-row__val--mono">
          {{ versionValue }}
        </dd>
      </div>

      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-instance-arch') }}</dt>
        <dd class="home2-instance-row__val home2-instance-row__val--mono">
          {{ archValue }}
        </dd>
      </div>

      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-uptime') }}</dt>
        <dd class="home2-instance-row__val home2-instance-row__val--mono">
          <HomeUptimeText :ipcState="ipcState"></HomeUptimeText>
        </dd>
      </div>

      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-memory') }}</dt>
        <dd class="home2-instance-row__val home2-instance-row__val--mono">
          {{ memoryValue }}
        </dd>
      </div>

      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-instance-channel') }}</dt>
        <dd class="home2-instance-row__val">
          {{ channelValue }}
        </dd>
      </div>

      <div v-if="botSocialPlugin.loaded" class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-instance-plugin-botsocial') }}</dt>
        <dd class="home2-instance-row__val">
          <router-link class="home2-instance-link home2-instance-row__val--mono" :to="{ name: 'plugins' }">
            <FontAwesomeIcon icon="puzzle-piece" fixedWidth aria-hidden="true"></FontAwesomeIcon>
            <span>{{ botSocialPlugin.version || $t('plugin-unknown-version') }}</span>
          </router-link>
        </dd>
      </div>

      <div class="home2-instance-row">
        <dt class="home2-instance-row__term">{{ $t('home-instance-updates') }}</dt>
        <dd class="home2-instance-row__val">
          <router-link class="home2-status-pill is-link" :class="`is-${updateBadge.tone}`" :to="{ name: 'releases' }">
            <span>{{ updateBadge.label }}</span>
            <FontAwesomeIcon icon="chevron-right" fixedWidth aria-hidden="true"></FontAwesomeIcon>
          </router-link>
        </dd>
      </div>
    </dl>
  </section>
</template>

<script>
  import { mapGetters } from 'vuex';
  import { UPDATECHANNEL } from '../../store/modules/asf';
  import compareVersion from '../../utils/compareVersion';
  import { get as getStorage } from '../../utils/storage';
  import { getBotSocialPluginInfo } from '../../features/bot-social/plugin-gate/detect';
  import HomeUptimeText from './uptime-text';

  export default {
    name: 'HomeStatusCallout',
    components: { HomeUptimeText },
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
        botSocialPlugin: { loaded: false, version: null },
      };
    },
    computed: {
      ...mapGetters({
        version: 'asf/version',
        buildVariant: 'asf/buildVariant',
        memory: 'asf/memory',
        updateChannel: 'asf/updateChannel',
        updatesEnabled: 'asf/updatesEnabled',
        canUpdate: 'asf/canUpdate',
      }),
      hasData() {
        return Boolean(this.version);
      },
      fallbackText() {
        return this.ipcState === 'loading'
          ? this.$t('home-state-loading')
          : this.$t('home-state-unavailable');
      },
      ipcBadge() {
        if (this.ipcState === 'connected') {
          return { tone: 'green', label: this.$t('home-instance-ipc-ok') };
        }
        if (this.ipcState === 'loading') {
          return { tone: 'blue', label: this.$t('home-ipc-loading') };
        }
        if (this.hasStaleData) {
          return { tone: 'amber', label: this.$t('home-instance-ipc-stale') };
        }
        return { tone: 'red', label: this.$t('home-instance-ipc-down') };
      },
      versionValue() {
        return this.hasData ? String(this.version) : this.fallbackText;
      },
      archValue() {
        if (!this.hasData) return this.fallbackText;
        return this.buildVariant || this.$t('home-state-unavailable');
      },
      memoryValue() {
        return this.hasData ? this.memory : this.fallbackText;
      },
      channelValue() {
        if (!this.hasData) return this.fallbackText;
        if (this.updateChannel === UPDATECHANNEL.NONE) return this.$t('home-instance-channel-none');
        if (this.updateChannel === UPDATECHANNEL.PRERELEASE) return this.$t('home-instance-channel-prerelease');
        return this.$t('stable');
      },
      updateBadge() {
        if (!this.hasData) {
          return { tone: 'slate', label: this.fallbackText };
        }
        if (!this.updatesEnabled || !this.canUpdate) {
          return { tone: 'slate', label: this.$t('home-instance-updates-disabled') };
        }
        const lastChecked = getStorage('last-checked-for-update');
        const latestRelease = getStorage('latest-release');
        if (lastChecked && latestRelease) {
          if (compareVersion(String(latestRelease), String(this.version)) > 0) {
            return {
              tone: 'amber',
              label: this.$t('home-instance-updates-available', { version: latestRelease }),
            };
          }
          return { tone: 'green', label: this.$t('home-instance-updates-current') };
        }
        return { tone: 'slate', label: this.$t('home-instance-updates-unverified') };
      },
    },
    watch: {
      ipcState: {
        immediate: true,
        handler(value) {
          if (value === 'connected') this.loadPluginInfo();
        },
      },
    },
    methods: {
      async loadPluginInfo() {
        try {
          const info = await getBotSocialPluginInfo();
          this.botSocialPlugin = info;
        } catch (err) {
          // Stock ASF or transient IPC failure — keep /home working without plugin assumptions.
          this.botSocialPlugin = { loaded: false, version: null };
        }
      },
    },
  };
</script>

<style lang="scss">
  .home2-instance-panel {
    display: flex;
    flex-direction: column;
    padding: 15px 18px;

    .home2-panel__head {
      margin-bottom: 10px;
    }
  }

  .home2-instance-list {
    display: flex;
    flex-direction: column;
    margin: 0;
  }

  .home2-instance-row {
    align-items: center;
    border-bottom: 1px solid var(--h2-border);
    display: flex;
    gap: 12px;
    justify-content: space-between;
    min-height: 34px;
    padding: 4px 0;

    &:first-child {
      padding-top: 0;
    }

    &:last-child {
      border-bottom: 0;
      padding-bottom: 0;
    }
  }

  .home2-instance-row__term {
    color: var(--h2-muted);
    font-size: var(--dash-secondary, 12.5px);
    font-weight: 500;
    margin: 0;
  }

  .home2-instance-row__val {
    align-items: center;
    color: var(--h2-ink);
    display: inline-flex;
    font-size: calc(var(--dash-secondary, 12.5px) + 0.5px);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    margin: 0;
    text-align: right;

    &--mono {
      font-family: var(--h2-font-mono);
      font-size: var(--dash-secondary, 12.5px);
    }
  }

  @container dashboard (min-width: 1850px) {
    .home2-instance-panel {
      padding: 18px 22px;

      .home2-panel__head {
        margin-bottom: 12px;
      }
    }

    .home2-instance-row {
      min-height: 38px;
      padding: 5px 0;
    }
  }

  .home2-instance-link {
    align-items: center;
    color: var(--h2-brand-600);
    display: inline-flex;
    gap: 6px;
    text-decoration: none;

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
