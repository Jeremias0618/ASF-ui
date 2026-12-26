<template>
  <section class="bulk-inv-review__message" :aria-labelledby="headingId">
    <h3 :id="headingId" class="bulk-inv-review__section-title">{{ $t('bulk-action-inventory-message') }}</h3>

    <div class="bulk-inv-review__modes" role="radiogroup" :aria-label="$t('bulk-action-inventory-message')">
      <label class="bulk-inv-review__mode">
        <input
          type="radio"
          name="bulk-inv-message-mode"
          value="default"
          :checked="mode === 'default'"
          @change="$emit('update:mode', 'default')"
        >
        <span>{{ $t('bulk-action-inventory-message-default') }}</span>
      </label>
      <label class="bulk-inv-review__mode">
        <input
          type="radio"
          name="bulk-inv-message-mode"
          value="custom"
          :checked="mode === 'custom'"
          @change="$emit('update:mode', 'custom')"
        >
        <span>{{ $t('bulk-action-inventory-message-custom') }}</span>
      </label>
    </div>

    <label v-if="mode === 'custom'" class="bulk-inv-review__editor">
      <textarea
        :value="customMessage"
        rows="3"
        :aria-label="$t('bulk-action-inventory-message-custom')"
        :aria-invalid="validation.reason ? 'true' : 'false'"
        :placeholder="$t('bulk-action-inventory-message-placeholder')"
        @input="$emit('update:customMessage', $event.target.value)"
      ></textarea>
      <span
        class="bulk-inv-review__counter"
        :class="{ 'is-over': validation.reason === 'too-long' }"
      >
        {{ $t('bulk-action-inventory-message-counter', { n: validation.customLength, max: validation.maxCustomLength }) }}
      </span>
    </label>

    <p class="bulk-inv-review__same-message">{{ $t('bulk-action-inventory-message-same-all') }}</p>
    <p v-if="validation.reason === 'empty'" class="bulk-inv-review__error" role="alert">
      {{ $t('bulk-action-inventory-message-empty') }}
    </p>
    <p v-else-if="validation.reason === 'too-long'" class="bulk-inv-review__error" role="alert">
      {{ $t('bulk-action-inventory-message-too-long', { max: validation.maxCustomLength }) }}
    </p>

    <div class="bulk-inv-review__preview">
      <p class="bulk-inv-review__preview-label">{{ $t('bulk-action-inventory-message-preview') }}</p>
      <p class="bulk-inv-review__preview-text">{{ validation.preview }}</p>
      <p v-if="validation.approximate" class="bulk-inv-review__approx">
        {{ $t('bulk-action-inventory-message-approx') }}
      </p>
      <p class="bulk-inv-review__prefix-note">{{ $t('bulk-action-inventory-message-prefix-note') }}</p>
    </div>
  </section>
</template>

<script>
  import { validateTradeMessage } from '../utils/trade-message';

  let messageSeq = 0;

  export default {
    name: 'BulkTradeMessageFields',
    props: {
      mode: { type: String, default: 'default' },
      customMessage: { type: String, default: '' },
      targetBotName: { type: String, default: '' },
      version: { type: String, default: '' },
      publicIdentifier: { type: String, default: '' },
    },
    data() {
      messageSeq += 1;
      return { headingId: `bulk-inv-message-${messageSeq}` };
    },
    computed: {
      validation() {
        return validateTradeMessage({
          mode: this.mode,
          customMessage: this.customMessage,
          targetBotName: this.targetBotName,
          version: this.version,
          publicIdentifier: this.publicIdentifier,
          displayIdentifier: this.$t('bulk-action-inventory-message-identifier-unknown'),
        });
      },
    },
  };
</script>
