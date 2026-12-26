<template>
  <section :class="rootClass" :aria-label="title">
    <div :class="panelClass">
      <header :class="headerClass">
        <p :class="eyebrowClass">{{ eyebrow }}</p>
        <h3 :class="titleClass">{{ title }}</h3>
        <p :class="leadClass">{{ lead }}</p>
        <p v-if="accountLabel" class="social-compose__account">{{ accountLabel }}</p>
      </header>

      <form :class="formClass" @submit.prevent="$emit('submit')">
        <label :class="labelClass" :for="inputId">{{ fieldLabel }}</label>
        <div class="social-compose__fields" :class="comboClass">
          <input
            :id="inputId"
            :class="inputClass"
            type="text"
            :value="value"
            :placeholder="placeholder"
            :disabled="disabled"
            autocomplete="off"
            spellcheck="false"
            @input="$emit('input', $event.target.value)"
          >
          <button
            type="submit"
            :class="submitClass"
            :disabled="submitDisabled"
          >
            <slot name="submit">
              <FontAwesomeIcon v-if="busy" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
              <span v-else>{{ submitLabel }}</span>
            </slot>
          </button>
        </div>
        <slot></slot>
        <p v-if="status" class="social-compose__status" role="status">{{ status }}</p>
      </form>

      <details v-if="examples.length" class="social-compose__examples">
        <summary>{{ examplesLabel }}</summary>
        <ul>
          <li v-for="example in examples" :key="example"><code>{{ example }}</code></li>
        </ul>
      </details>
    </div>
  </section>
</template>

<script>
  export default {
    name: 'SocialComposeForm',
    props: {
      variant: { type: String, default: 'community' },
      eyebrow: { type: String, default: '' },
      title: { type: String, required: true },
      lead: { type: String, default: '' },
      accountLabel: { type: String, default: '' },
      fieldLabel: { type: String, required: true },
      inputId: { type: String, required: true },
      value: { type: String, default: '' },
      placeholder: { type: String, default: '' },
      disabled: { type: Boolean, default: false },
      submitDisabled: { type: Boolean, default: false },
      submitLabel: { type: String, default: '' },
      busy: { type: Boolean, default: false },
      status: { type: String, default: '' },
      examplesLabel: { type: String, default: '' },
      examples: { type: Array, default: () => [] },
    },
    computed: {
      isFriends() {
        return this.variant === 'friends';
      },
      rootClass() {
        return this.isFriends ? 'friends-hub__compose' : 'community-hub__compose';
      },
      panelClass() {
        return this.isFriends ? 'friends-hub__compose-panel' : 'community-hub__compose-panel';
      },
      headerClass() {
        return this.isFriends ? 'friends-hub__compose-header' : 'community-hub__compose-header';
      },
      eyebrowClass() {
        return this.isFriends ? 'friends-hub__compose-eyebrow' : 'community-hub__compose-eyebrow';
      },
      titleClass() {
        return this.isFriends ? 'friends-hub__compose-title' : 'community-hub__compose-title';
      },
      leadClass() {
        return this.isFriends ? 'friends-hub__compose-lead' : 'community-hub__compose-lead';
      },
      formClass() {
        return this.isFriends ? 'friends-hub__compose-form' : 'community-hub__compose-form';
      },
      labelClass() {
        return this.isFriends ? 'friends-hub__field-label' : 'community-hub__field-label';
      },
      inputClass() {
        return this.isFriends ? 'friends-hub__compose-input' : 'community-hub__compose-input';
      },
      submitClass() {
        return this.isFriends ? 'friends-hub__compose-submit' : 'community-hub__compose-submit';
      },
      comboClass() {
        return this.isFriends ? 'friends-hub__compose-combo' : 'community-hub__compose-combo';
      },
    },
  };
</script>

<style lang="scss">
  .social-compose__account,
  .social-compose__status {
    color: var(--h2-muted-2, var(--friends-muted, var(--community-muted)));
    font-size: 0.84rem;
    margin: 0.2rem 0 0;
  }

  .social-compose__fields {
    display: flex;
    gap: 0.55rem;
    width: 100%;
  }

  .social-compose__fields input {
    flex: 1 1 auto;
    min-width: 0;
  }

  .social-compose__examples {
    color: var(--h2-muted-2, var(--friends-muted, var(--community-muted)));
    font-size: 0.84rem;
  }

  .social-compose__examples summary {
    cursor: pointer;
    font-weight: 600;
  }

  .social-compose__examples ul {
    margin: 0.45rem 0 0;
    padding-left: 1.1rem;
  }

  @media screen and (max-width: 640px) {
    .social-compose__fields {
      flex-direction: column;
    }
  }
</style>
