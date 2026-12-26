<template>
  <div class="form-item input-machine-name" :class="{ 'is-help-open': showDescription, 'has-field-error': hasErrors }">
    <input-label
      :label="$t('machine-identity-title')"
      :field="field"
      :hasDescription="hasDescription"
      :helpOpen="showDescription"
      @toggle-help="toggleDescription"
    ></input-label>

    <div class="form-item__value">
      <p class="input-machine-name__lead">{{ $t('machine-identity-lead') }}</p>

      <div class="input-machine-name__modes" role="radiogroup" :aria-label="$t('machine-name-label')">
        <label class="input-machine-name__mode">
          <input v-model="mode" type="radio" value="default">
          <span>{{ $t('machine-name-default') }}</span>
        </label>
        <label class="input-machine-name__mode">
          <input v-model="mode" type="radio" value="custom">
          <span>{{ $t('machine-name-custom') }}</span>
        </label>
      </div>

      <div v-if="mode === 'custom'" class="input-machine-name__custom">
        <label class="input-machine-name__label" :for="field">{{ $t('machine-name-label') }}</label>
        <input
          :id="field"
          v-model="customValue"
          class="form-item__input"
          type="text"
          :placeholder="$t('machine-name-placeholder')"
        >
        <div class="input-machine-name__tokens">
          <button type="button" class="button" @click.prevent="insertToken('{0}')">{{ $t('machine-token-host') }}</button>
          <button type="button" class="button" @click.prevent="insertToken('{1}')">{{ $t('machine-token-id') }}</button>
          <button type="button" class="button" @click.prevent="insertToken('{2}')">{{ $t('machine-token-version') }}</button>
        </div>
        <button type="button" class="button button--link" @click.prevent="restoreDefault">
          {{ $t('machine-name-restore') }}
        </button>
      </div>

      <div class="input-machine-name__preview">
        <p class="input-machine-name__preview-label">{{ $t('machine-name-preview') }}</p>
        <p class="input-machine-name__preview-value">{{ previewText }}</p>
        <p class="input-machine-name__note">{{ $t('machine-name-preview-note') }}</p>
        <p class="input-machine-name__note">{{ $t('machine-name-restart-note') }}</p>
      </div>

      <span v-if="hasErrors" class="form-item__error" role="alert">{{ errorText }}</span>
    </div>

    <input-description v-if="hasDescription" :shown="showDescription" :description="description"></input-description>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import Input from './Input.vue';
  import { isValidMachineNameFormat, previewMachineName } from '../../../utils/machineName';

  export default {
    name: 'InputMachineName',
    mixins: [Input],
    data() {
      const current = String(this.currentValue || this.schema.defaultValue || '');
      return {
        mode: current ? 'custom' : 'default',
        customValue: current,
      };
    },
    computed: {
      ...mapGetters({
        version: 'asf/version',
      }),
      errors() {
        if (this.mode !== 'custom') return [];
        if (!isValidMachineNameFormat(this.customValue)) return [this.$t('machine-name-invalid')];
        return [];
      },
      errorText() {
        return this.errors.join(' ');
      },
      previewText() {
        const format = this.mode === 'custom' && this.customValue
          ? this.customValue
          : '{0} ({1}/{2})';
        return previewMachineName(format, {
          host: '',
          identifier: '',
          version: this.version || '',
        }) || this.$t('machine-name-preview-default');
      },
    },
    watch: {
      mode() {
        this.syncValue();
      },
      customValue() {
        this.syncValue();
      },
    },
    methods: {
      syncValue() {
        this.value = this.mode === 'custom' ? String(this.customValue || '') : '';
      },
      insertToken(token) {
        this.customValue = `${this.customValue || ''}${token}`;
      },
      restoreDefault() {
        this.mode = 'default';
        this.customValue = '';
        this.syncValue();
      },
    },
  };
</script>

<style lang="scss" scoped>
  .input-machine-name__lead,
  .input-machine-name__note,
  .input-machine-name__preview-label {
    color: var(--h2-muted-2, var(--color-text-secondary));
    font-size: 0.82rem;
    margin: 0 0 0.45rem;
  }

  .input-machine-name__modes,
  .input-machine-name__tokens {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-bottom: 0.55rem;
  }

  .input-machine-name__mode {
    align-items: center;
    display: inline-flex;
    gap: 0.35rem;
  }

  .input-machine-name__preview {
    background: var(--h2-soft, rgba(15, 23, 42, 0.05));
    border-radius: 0.55rem;
    margin-top: 0.55rem;
    padding: 0.65rem 0.75rem;
  }

  .input-machine-name__preview-value {
    color: var(--h2-ink, inherit);
    font-weight: 700;
    margin: 0 0 0.35rem;
  }
</style>
