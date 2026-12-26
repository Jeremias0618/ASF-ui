<template>
  <div
    v-if="disabled"
    v-show="visible"
    class="bot-action bot-action--disabled"
    role="button"
    aria-disabled="true"
    :aria-label="label || undefined"
    @click.prevent.stop
  >
    <span v-if="name" class="bot-action__label">{{ name }}</span>
    <FontAwesomeIcon v-if="icon" class="bot-action__icon" :icon="icon"></FontAwesomeIcon>
  </div>
  <div
    v-else-if="gated"
    v-show="visible"
    class="bot-action"
    role="button"
    tabindex="0"
    :aria-label="label || undefined"
    @click="$emit('activate')"
    @keydown.enter.prevent="$emit('activate')"
    @keydown.space.prevent="$emit('activate')"
  >
    <span v-if="name" class="bot-action__label">{{ name }}</span>
    <FontAwesomeIcon v-if="icon" class="bot-action__icon" :icon="icon"></FontAwesomeIcon>
  </div>
  <router-link v-else v-show="visible" v-slot="{ navigate }" custom :to="link">
    <div class="bot-action" role="link" tabindex="0" :aria-label="label || undefined" @click="navigate" @keydown.enter.prevent="navigate">
      <span v-if="name" class="bot-action__label">{{ name }}</span>
      <FontAwesomeIcon v-if="icon" class="bot-action__icon" :icon="icon"></FontAwesomeIcon>
    </div>
  </router-link>
</template>

<script>
  export default {
    name: 'BotLink',
    props: {
      icon: String,
      name: String,
      link: Object,
      condition: Function,
      disabled: { type: Boolean, default: false },
      gated: { type: Boolean, default: false },
      label: { type: String, default: '' },
    },
    computed: {
      visible() {
        if (!this.condition) return true;
        return this.condition();
      },
    },
  };
</script>

<style lang="scss">
  .bot-action {
    color: var(--h2-muted-2, var(--color-text-disabled));
    cursor: pointer;
    margin: 0 0.1em;
    padding: 0.25em;
    transition: color .3s;

    &:hover {
      color: var(--color-text-dark);

      .app--dark-mode & {
        color: var(--color-text);
      }
    }
  }

  .bot-action--disabled {
    color: rgba(148, 163, 184, 0.35);
    cursor: not-allowed;
    opacity: 0.45;

    .app--dark-mode & {
      color: rgba(148, 163, 184, 0.28);
    }

    &:hover {
      color: rgba(148, 163, 184, 0.35);

      .app--dark-mode & {
        color: rgba(148, 163, 184, 0.28);
      }
    }
  }

  .bot-action__label {
    display: none;
  }

  .bot-action__icon {
    .bot-action__label + & {
      margin-left: 0.5em;
    }
  }
</style>
