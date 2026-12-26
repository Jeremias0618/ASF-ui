<template>
  <SocialComposeForm
    variant="friends"
    :eyebrow="$t('bot-social-friends-mode-send')"
    :title="$t('bot-social-friends-send-title')"
    :lead="$t('bot-social-friends-send-lead')"
    :accountLabel="accountLabel"
    :fieldLabel="$t('bot-social-friends-send-target-label')"
    inputId="friends-send-target"
    :value="target"
    :placeholder="$t('bot-social-friends-send-placeholder')"
    :disabled="submitting || cooldownSeconds > 0"
    :submitDisabled="!canSubmit"
    :submitLabel="submitLabel"
    :busy="submitting"
    :examplesLabel="$t('bot-social-friends-send-formats')"
    :examples="examples"
    @input="$emit('update:target', $event)"
    @submit="onSubmit"
  >
    <template #submit>
      <FontAwesomeIcon v-if="submitting" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
      <span v-else-if="cooldownSeconds > 0">
        {{ $t('bot-social-friends-send-cooldown', { s: cooldownSeconds }) }}
      </span>
      <span v-else>{{ $t('bot-social-friends-send-submit') }}</span>
    </template>
  </SocialComposeForm>
</template>

<script>
  import SocialComposeForm from '../social-compose-form.vue';

  export default {
    name: 'FriendsComposePanel',
    components: { SocialComposeForm },
    props: {
      target: { type: String, default: '' },
      submitting: { type: Boolean, default: false },
      cooldownSeconds: { type: Number, default: 0 },
      botName: { type: String, default: '' },
    },
    computed: {
      canSubmit() {
        return Boolean(this.target)
          && !this.submitting
          && this.cooldownSeconds <= 0;
      },
      submitLabel() {
        return this.$t('bot-social-friends-send-submit');
      },
      accountLabel() {
        return this.botName ? this.$t('social-compose-account', { bot: this.botName }) : '';
      },
      examples() {
        return [
          this.$t('bot-social-friends-send-example-steamid'),
          this.$t('bot-social-friends-send-example-code'),
          this.$t('bot-social-friends-send-example-vanity'),
          this.$t('bot-social-friends-send-example-profiles'),
        ];
      },
    },
    methods: {
      onSubmit() {
        if (!this.canSubmit) return;
        this.$emit('submit');
      },
    },
  };
</script>
