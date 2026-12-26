<template>
  <main class="asf-config-page home2-page-body">
    <header class="home2-page-intro">
      <p class="home2-page-eyebrow">{{ $t('home2-section-config') }}</p>
      <h1 class="home2-page-title">{{ $t('asf-config') }}</h1>
      <p class="home2-page-lead">{{ $t('asf-config-lead') }}</p>
    </header>

    <div class="home2-page-panel asf-config">
      <div v-if="loading" class="home2-page-loading" role="status">
        <FontAwesomeIcon icon="spinner" size="lg" spin></FontAwesomeIcon>
      </div>

      <div v-else-if="loadError" class="asf-config__error" role="alert">
        <p>{{ loadError }}</p>
        <button type="button" class="button button--confirm" @click="loadConfig">{{ $t('retry') }}</button>
      </div>

      <template v-else>
        <div class="asf-config__toolbar">
          <div class="asf-config__modes" role="tablist" :aria-label="$t('asf-config-mode')">
            <button
              type="button"
              class="asf-config__mode"
              :class="{ 'is-active': mode === 'basic' }"
              @click="mode = 'basic'"
            >
              {{ $t('asf-config-mode-basic') }}
            </button>
            <button
              type="button"
              class="asf-config__mode"
              :class="{ 'is-active': mode === 'advanced' }"
              @click="mode = 'advanced'"
            >
              {{ $t('asf-config-mode-advanced') }}
            </button>
          </div>

          <label class="asf-config__search">
            <span class="asf-config__search-label">{{ $t('asf-config-search') }}</span>
            <input
              v-model.trim="query"
              type="search"
              :placeholder="$t('asf-config-search')"
            >
          </label>
        </div>

        <nav class="asf-config__nav" :aria-label="$t('asf-config-categories')">
          <button
            v-for="category in visibleCategories"
            :key="category.id"
            type="button"
            class="asf-config__nav-btn"
            :class="{ 'is-active': category.id === activeCategory }"
            @click="activeCategory = category.id"
          >
            {{ category.name }}
          </button>
        </nav>

        <ConfigEditor
          ref="editor"
          :fields="visibleFields"
          :model="model"
          :categories="null"
          :deleteDefaultValues="false"
          @change="onModelChange"
        ></ConfigEditor>

        <div v-if="confirmOpen" class="asf-config__confirm" role="dialog" :aria-label="$t('asf-config-confirm-title')">
          <h2>{{ $t('asf-config-confirm-title') }}</h2>
          <p>{{ $t('asf-config-confirm-lead') }}</p>
          <ul>
            <li v-for="key in changedKeys" :key="key">{{ translateKey(key) }}</li>
          </ul>
          <p v-if="hasSensitiveChanges" class="asf-config__warn">{{ $t('asf-config-ipc-warning') }}</p>
          <p>{{ $t('asf-config-restart-warning') }}</p>
          <div class="asf-config__confirm-actions">
            <button type="button" class="button" @click="confirmOpen = false">{{ $t('cancel') }}</button>
            <button type="button" class="button button--confirm" :disabled="saving" @click="saveConfirmed">
              {{ $t('save') }}
            </button>
          </div>
        </div>

        <footer class="asf-config__footer">
          <p>{{ isDirty ? $t('asf-config-pending', { n: changedKeys.length }) : $t('asf-config-clean') }}</p>
          <div class="form-item__buttons">
            <button class="button button--confirm" :disabled="!isDirty || saving" @click="onSave">
              <FontAwesomeIcon v-if="saving" icon="spinner" spin></FontAwesomeIcon>
              <span v-else>{{ $t('save') }}</span>
            </button>
            <button class="button button--link pull-right" @click="onDownload">
              {{ $t('download-raw-config') }}
            </button>
          </div>
        </footer>
      </template>
    </div>
  </main>
</template>

<script>
  import { mapGetters } from 'vuex';
  import ConfigEditor from '../components/Config/Editor.vue';
  import loadParameterDescriptions, { peekParameterDescriptions } from '../utils/loadParameterDescriptions';
  import fetchConfigSchema from '../utils/fetchConfigSchema';
  import { downloadConfig } from '../utils/download';
  import {
    asfConfigCategories, ASF_BASIC_FIELDS, ASF_SENSITIVE_FIELDS, ASF_SECRET_FIELDS,
  } from '../utils/configCategories';
  import isSameConfig from '../utils/isSameConfig';
  import unsavedChangesMixin from '../mixins/unsaved-changes';
  import { markClean } from '../utils/unsaved-changes';
  import { translateConfigParam } from '../utils/config-i18n';

  export default {
    name: 'ASFConfig',
    metaInfo() {
      return {
        title: this.$t('asf-config'),
      };
    },
    components: { ConfigEditor },
    mixins: [unsavedChangesMixin],
    data() {
      return {
        loading: false,
        saving: false,
        loadError: '',
        loadSeq: 0,
        fields: [],
        model: {},
        originalConfig: null,
        categories: asfConfigCategories,
        mode: 'basic',
        query: '',
        activeCategory: 'general',
        confirmOpen: false,
        changeTick: 0,
      };
    },
    computed: {
      ...mapGetters({
        version: 'asf/version',
      }),
      isDirty() {
        if (this.loading || !this.originalConfig) return false;
        return this.changeTick >= 0 && !isSameConfig(this.model, this.originalConfig);
      },
      unsavedChangesMessage() {
        return this.$t('unsaved-changes-confirm');
      },
      changedKeys() {
        if (!this.originalConfig) return [];
        return Object.keys(this.model).filter(key => {
          const current = this.model[key];
          const original = this.originalConfig[key];
          return JSON.stringify(current) !== JSON.stringify(original);
        });
      },
      hasSensitiveChanges() {
        return this.changedKeys.some(key => ASF_SENSITIVE_FIELDS.includes(key));
      },
      visibleCategories() {
        const categorized = new Set(this.categories.flatMap(category => category.fields));
        const extras = this.fields
          .map(field => field.param)
          .filter(name => !categorized.has(name));
        const categories = extras.length
          ? [...this.categories, { id: 'other', nameKey: 'other', fields: extras }]
          : this.categories;

        return categories
          .map(category => ({
            ...category,
            name: this.$t(category.nameKey),
            fields: this.fieldsForCategory(category),
          }))
          .filter(category => category.fields.length);
      },
      visibleFields() {
        const category = this.visibleCategories.find(item => item.id === this.activeCategory)
          || this.visibleCategories[0];
        if (!category) return [];
        return this.fields.filter(field => category.fields.includes(field.param));
      },
    },
    watch: {
      $route: {
        immediate: true,
        async handler() {
          if (this.$route.name !== 'asf-config' && this.$route.name !== 'password-hash') return;
          await this.loadConfig();
        },
      },
      visibleCategories(list) {
        if (!list.some(category => category.id === this.activeCategory) && list[0]) {
          this.activeCategory = list[0].id;
        }
      },
    },
    methods: {
      translateKey(key) {
        return translateConfigParam(this, key);
      },
      fieldsForCategory(category) {
        const q = this.query.toLowerCase();
        return category.fields.filter(name => {
          if (this.mode === 'basic' && !ASF_BASIC_FIELDS.includes(name)) return false;
          if (this.mode === 'basic' && category.id === 'other') return false;
          if (!q) return this.fields.some(field => field.param === name);
          const field = this.fields.find(item => item.param === name);
          if (!field) return false;
          const label = translateConfigParam(this, name).toLowerCase();
          return name.toLowerCase().includes(q) || label.includes(q);
        });
      },
      descriptionFor(key, descriptions) {
        if (!descriptions) return '';
        if (!descriptions[key]) return this.$t('description-not-found');
        return descriptions[key].replace(/<a href="/g, '<a target="_blank" rel="noreferrer noopener" href="');
      },
      applyDescriptions(descriptions) {
        this.fields.forEach(field => {
          field.description = this.descriptionFor(field.param, descriptions);
        });
      },
      loadDescriptions(seq, version, locale) {
        loadParameterDescriptions(version, locale)
          .then(descriptions => {
            if (seq !== this.loadSeq) return;
            this.applyDescriptions(descriptions);
          })
          .catch(err => console.warn(`Could not load parameter descriptions: ${err.message}`));
      },
      onModelChange() {
        this.changeTick += 1;
      },
      async loadConfig() {
        if (this.loading) return;
        const seq = this.loadSeq + 1;
        this.loadSeq = seq;
        this.loading = true;
        this.loadError = '';

        try {
          const [
            { GlobalConfig: model },
            { body: fields },
          ] = await Promise.all([
            this.$http.get('asf'),
            fetchConfigSchema('ArchiSteamFarm.Storage.GlobalConfig'),
          ]);

          if (seq !== this.loadSeq) return;

          Object.keys(model).forEach(key => {
            if (key.startsWith('s_')) delete model[key.substr(2)];
          });

          this.model = model;
          this.originalConfig = JSON.parse(JSON.stringify(model));

          if (Object.keys(this.$route.params).length !== 0) {
            if (typeof this.$route.params.ipcPassword !== 'undefined') {
              this.model.IPCPassword = this.$route.params.ipcPassword;
            }
            if (typeof this.$route.params.ipcPasswordFormat !== 'undefined') {
              this.model.IPCPasswordFormat = this.$route.params.ipcPasswordFormat;
            }
          }

          const cachedDescriptions = peekParameterDescriptions(this.$i18n.locale);
          const extendedFields = {
            IPCPassword: { placeholder: this.$t('keep-unchanged') },
            LicenseID: { placeholder: this.$t('keep-unchanged') },
          };

          this.fields = Object.keys(fields).map(key => {
            const description = this.descriptionFor(key, cachedDescriptions);
            return { description, ...fields[key], ...(extendedFields[key] || []) };
          });

          if (!cachedDescriptions) this.loadDescriptions(seq, this.version, this.$i18n.locale);
        } catch (err) {
          if (seq === this.loadSeq) {
            this.loadError = err.message || this.$t('asf-config-load-failed');
            this.$error(this.loadError);
          }
        } finally {
          if (seq === this.loadSeq) this.loading = false;
        }
      },
      onSave() {
        if (this.saving || !this.isDirty) return;
        if (this.$refs.editor && this.$refs.editor.isValid === false) {
          this.$error(this.$t('asf-config-invalid'));
          return;
        }
        if (this.model.LicenseID) {
          const pattern = /^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$/;
          if (!pattern.test(this.model.LicenseID)) {
            this.$error(this.$t('config-invalid-license'));
            return;
          }
        }
        this.confirmOpen = true;
      },
      async saveConfirmed() {
        if (this.saving) return;
        this.saving = true;
        this.confirmOpen = false;

        try {
          const { GlobalConfig: oldConfig } = await this.$http.get('asf');
          if (isSameConfig(this.model, oldConfig)) {
            this.$info(this.$t('config-no-changes'));
            this.$info(this.$t('config-not-saved'));
            return;
          }

          await this.$http.post('asf', { globalConfig: this.model });
          this.originalConfig = JSON.parse(JSON.stringify(this.model));
          markClean();
          this.$info(this.$t('restart-initiated'));
          this.$router.push({ name: 'setup', params: { restart: true } });
        } catch (err) {
          this.$error(err.message);
        } finally {
          this.saving = false;
        }
      },
      onDownload() {
        const exported = { ...this.model };
        ASF_SECRET_FIELDS.forEach(key => {
          if (Object.prototype.hasOwnProperty.call(exported, key)) delete exported[key];
        });
        downloadConfig(exported, 'ASF');
      },
    },
  };
</script>

<style lang="scss" scoped>
  .asf-config__toolbar,
  .asf-config__footer,
  .asf-config__confirm-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    justify-content: space-between;
  }

  .asf-config__modes,
  .asf-config__nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .asf-config__mode,
  .asf-config__nav-btn {
    appearance: none;
    background: var(--h2-soft, transparent);
    border: 1px solid var(--h2-border, transparent);
    border-radius: 999px;
    color: var(--h2-ink, inherit);
    cursor: pointer;
    font: inherit;
    padding: 0.35rem 0.75rem;
  }

  .asf-config__mode.is-active,
  .asf-config__nav-btn.is-active {
    background: var(--h2-brand-50, rgba(14, 165, 233, 0.14));
    border-color: var(--h2-brand, var(--color-theme));
  }

  .asf-config__search {
    display: grid;
    gap: 0.25rem;
    min-width: min(18rem, 100%);
  }

  .asf-config__search input {
    background: var(--h2-field, #fff);
    border: 1px solid var(--h2-border, #d0d5dd);
    border-radius: 0.55rem;
    color: inherit;
    font: inherit;
    min-height: 2.4rem;
    padding: 0.4rem 0.7rem;
  }

  .asf-config__nav {
    margin: 0.85rem 0 1rem;
  }

  .asf-config__confirm {
    background: var(--h2-soft, rgba(15, 23, 42, 0.05));
    border-radius: 0.75rem;
    margin: 1rem 0;
    padding: 0.9rem 1rem;
  }

  .asf-config__warn {
    color: var(--h2-tone-amber, #b45309);
  }

  .asf-config__footer {
    align-items: center;
    margin-top: 1rem;
  }
</style>
