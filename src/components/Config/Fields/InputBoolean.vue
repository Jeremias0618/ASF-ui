<template>
  <div class="form-item" :class="{ 'is-help-open': showDescription }">
    <input-label
      :label="label"
      :field="field"
      :hasDescription="hasDescription"
      :helpOpen="showDescription"
      @toggle-help="toggleDescription"
    ></input-label>

    <div class="form-item__value">
      <button
        type="button"
        class="config-switch"
        :class="{ 'is-on': value }"
        role="switch"
        :aria-checked="value ? 'true' : 'false'"
        :aria-label="label"
        :disabled="disabled"
        @click.prevent="toggle"
        @keydown.enter.prevent="toggle"
        @keydown.space.prevent
        @keyup.space.prevent="toggle"
      >
        <span class="config-switch__track" aria-hidden="true">
          <span class="config-switch__thumb"></span>
        </span>
        <span class="config-switch__text">{{ value ? $t('config-bool-on') : $t('config-bool-off') }}</span>
      </button>
    </div>

    <input-description v-if="hasDescription" :shown="showDescription" :description="description"></input-description>
  </div>
</template>

<script>
  import Input from './Input.vue';

  export default {
    name: 'InputBoolean',
    mixins: [Input],
    props: {
      disabled: { type: Boolean, default: false },
    },
    methods: {
      toggle() {
        if (this.disabled) return;
        this.value = !this.value;
      },
    },
  };
</script>

<style lang="scss" scoped>
  .config-switch {
    align-items: center;
    appearance: none;
    background: transparent;
    border: 0;
    color: var(--h2-ink, inherit);
    cursor: pointer;
    display: inline-flex;
    font: inherit;
    gap: 0.55rem;
    padding: 0;
  }

  .config-switch:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }

  .config-switch__track {
    background: var(--h2-soft, #d0d5dd);
    border-radius: 999px;
    box-sizing: border-box;
    display: block;
    flex: 0 0 auto;
    height: 26px;
    position: relative;
    transition: background-color 200ms ease;
    width: 46px;
  }

  .config-switch.is-on .config-switch__track {
    background: var(--h2-brand, var(--color-theme));
  }

  .config-switch__thumb {
    background: #fff;
    border-radius: 50%;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.18);
    display: block;
    height: 20px;
    left: 3px;
    position: absolute;
    top: 3px;
    transform: translateX(0);
    transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
    width: 20px;
  }

  .config-switch.is-on .config-switch__thumb {
    transform: translateX(20px);
  }

  .config-switch:hover:not(:disabled) .config-switch__track {
    filter: brightness(0.97);
  }

  .config-switch:focus-visible {
    outline: none;
  }

  .config-switch:focus-visible .config-switch__track {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--h2-brand, var(--color-theme)) 34%, transparent);
  }

  .config-switch__text {
    display: inline-block;
    min-width: 6.4rem;
    text-align: left;
  }

  @media (prefers-reduced-motion: reduce) {
    .config-switch__track,
    .config-switch__thumb {
      transition: none;
    }
  }
</style>
