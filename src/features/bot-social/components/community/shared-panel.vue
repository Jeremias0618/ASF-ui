<template>
  <SocialComposeForm
    :eyebrow="$t('bot-social-community-mode-shared')"
    :title="$t('bot-social-community-shared-title')"
    :lead="$t('bot-social-community-shared-lead')"
    :accountLabel="$t('social-compose-account', { bot: botName })"
    :fieldLabel="$t('bot-social-community-shared-url-label')"
    inputId="community-shared-url"
    :value="sharedUrl"
    :placeholder="$t('bot-social-community-shared-placeholder')"
    :disabled="submitLocked"
    :submitDisabled="!canSubmit || submitLocked"
    :busy="mutating"
    :examplesLabel="$t('bot-social-community-shared-formats')"
    :examples="[$t('bot-social-community-shared-example-a'), $t('bot-social-community-shared-example-b')]"
    @input="sharedUrl = $event"
    @submit="onSubmit"
  >
    <template #submit>
      <FontAwesomeIcon v-if="mutating" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
      <span v-else-if="cooldownSeconds > 0">
        {{ $t('bot-social-community-submit-cooldown', { s: cooldownSeconds }) }}
      </span>
      <span v-else>{{ $t('bot-social-community-shared-submit') }}</span>
    </template>

    <p id="community-shared-vote-label" class="community-hub__field-label">
      {{ $t('bot-social-community-shared-vote-label') }}
    </p>
    <div class="community-hub__vote-row">
      <div
        class="community-hub__vote-bar"
        role="radiogroup"
        aria-labelledby="community-shared-vote-label"
      >
        <label
          v-for="opt in voteOptions"
          :key="opt.value"
          class="community-hub__vote-chip"
          :class="[
            `community-hub__vote-chip--${opt.tone}`,
            { 'is-active': vote === opt.value }
          ]"
        >
          <input
            v-model="vote"
            type="radio"
            name="community-shared-vote"
            :value="opt.value"
            :disabled="submitLocked"
          >
          <FontAwesomeIcon :icon="opt.icon" aria-hidden="true"></FontAwesomeIcon>
          <span>{{ opt.label }}</span>
        </label>
      </div>

      <label class="community-hub__vote-chip community-hub__vote-chip--check" :class="{ 'is-active': favorite }">
        <input v-model="favorite" type="checkbox" :disabled="submitLocked">
        <FontAwesomeIcon icon="star" aria-hidden="true"></FontAwesomeIcon>
        <span>{{ $t('bot-social-community-shared-favorite') }}</span>
      </label>
    </div>
  </SocialComposeForm>
</template>

<script>
  import { actSharedFile, isPluginMissingError } from '../../api/bot-social';
  import { createSubmitCooldownMixin } from '../../mixins/submit-cooldown';
  import { firstMutationResult, mutationSucceeded } from '../../utils/mutation-result';
  import { isLikelySharedFileUrl } from '../../utils/shared-file-target';
  import SocialComposeForm from '../social-compose-form.vue';

  /** UI ≥ SharedFilesWriteLimiter (3s); vote + optional favorite. */
  const SUBMIT_COOLDOWN_MS = 5500;

  export default {
    name: 'BotSocialCommunitySharedPanel',
    components: { SocialComposeForm },
    mixins: [createSubmitCooldownMixin(SUBMIT_COOLDOWN_MS)],
    props: {
      botName: { type: String, required: true },
    },
    data() {
      return {
        sharedUrl: '',
        vote: '',
        favorite: false,
        mutating: false,
      };
    },
    computed: {
      voteOptions() {
        return [
          {
            value: 'like', tone: 'positive', icon: 'thumbs-up', label: this.$t('bot-social-community-shared-vote-like'),
          },
          {
            value: 'dislike', tone: 'negative', icon: 'thumbs-down', label: this.$t('bot-social-community-shared-vote-dislike'),
          },
        ];
      },
      canSubmit() {
        return isLikelySharedFileUrl(this.sharedUrl) && (!!this.vote || this.favorite);
      },
    },
    watch: {
      botName() {
        this.sharedUrl = '';
        this.vote = '';
        this.favorite = false;
        this.mutating = false;
        this.resetSubmitCooldown();
      },
    },
    methods: {
      async onSubmit() {
        if (this.submitLocked || !this.canSubmit) return;
        if (!isLikelySharedFileUrl(this.sharedUrl)) {
          this.$error(this.$t('bot-social-community-shared-invalid'));
          return;
        }
        if (!this.vote && !this.favorite) {
          this.$error(this.$t('bot-social-community-shared-need-action'));
          return;
        }
        this.mutating = true;
        try {
          const payload = await actSharedFile(this.botName, {
            url: this.sharedUrl.trim(),
            vote: this.vote || null,
            favorite: this.favorite,
          });
          const first = firstMutationResult(payload, this.botName);
          if (!mutationSucceeded(first)) {
            const detail = first?.Message || first?.message || this.$t('bot-social-community-shared-failed');
            this.$error(detail);
            return;
          }
          this.$success(this.$t('bot-social-community-shared-success'));
          this.sharedUrl = '';
          this.favorite = false;
        } catch (err) {
          if (isPluginMissingError(err)) this.$emit('plugin-missing');
          else this.$error(err.message || String(err));
        } finally {
          this.mutating = false;
          this.armSubmitCooldown();
        }
      },
    },
  };
</script>
