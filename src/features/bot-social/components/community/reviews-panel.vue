<template>
  <SocialComposeForm
    :eyebrow="$t('bot-social-community-mode-reviews')"
    :title="$t('bot-social-community-reviews-title')"
    :lead="$t('bot-social-community-reviews-lead')"
    :accountLabel="$t('social-compose-account', { bot: botName })"
    :fieldLabel="$t('bot-social-community-reviews-url-label')"
    inputId="community-review-url"
    :value="reviewUrl"
    :placeholder="$t('bot-social-community-reviews-placeholder')"
    :disabled="submitLocked"
    :submitDisabled="!canSubmit || submitLocked"
    :busy="mutating"
    :examplesLabel="$t('bot-social-community-reviews-formats')"
    :examples="[$t('bot-social-community-reviews-example')]"
    @input="reviewUrl = $event"
    @submit="onSubmit"
  >
    <template #submit>
      <FontAwesomeIcon v-if="mutating" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
      <span v-else-if="cooldownSeconds > 0">
        {{ $t('bot-social-community-submit-cooldown', { s: cooldownSeconds }) }}
      </span>
      <span v-else>{{ $t('bot-social-community-reviews-submit') }}</span>
    </template>

    <p id="community-review-vote-label" class="community-hub__field-label">
      {{ $t('bot-social-community-reviews-vote-label') }}
    </p>
    <div
      class="community-hub__vote-bar"
      role="radiogroup"
      aria-labelledby="community-review-vote-label"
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
          name="community-review-vote"
          :value="opt.value"
          :disabled="submitLocked"
        >
        <FontAwesomeIcon :icon="opt.icon" aria-hidden="true"></FontAwesomeIcon>
        <span>{{ opt.label }}</span>
      </label>
    </div>
  </SocialComposeForm>
</template>

<script>
  import { isPluginMissingError, voteReview } from '../../api/bot-social';
  import { createSubmitCooldownMixin } from '../../mixins/submit-cooldown';
  import { firstMutationResult, mutationSucceeded } from '../../utils/mutation-result';
  import { isLikelyReviewUrl } from '../../utils/review-target';
  import SocialComposeForm from '../social-compose-form.vue';

  /** UI ≥ ReviewsWriteLimiter (3s); multi-hop Steam. */
  const SUBMIT_COOLDOWN_MS = 5500;

  export default {
    name: 'BotSocialCommunityReviewsPanel',
    components: { SocialComposeForm },
    mixins: [createSubmitCooldownMixin(SUBMIT_COOLDOWN_MS)],
    props: {
      botName: { type: String, required: true },
    },
    data() {
      return {
        reviewUrl: '',
        vote: 'yes',
        mutating: false,
      };
    },
    computed: {
      voteOptions() {
        return [
          {
            value: 'yes', tone: 'positive', icon: 'thumbs-up', label: this.$t('bot-social-community-reviews-vote-yes'),
          },
          {
            value: 'no', tone: 'negative', icon: 'thumbs-down', label: this.$t('bot-social-community-reviews-vote-no'),
          },
          {
            value: 'funny', tone: 'funny', icon: 'smile', label: this.$t('bot-social-community-reviews-vote-funny'),
          },
        ];
      },
      canSubmit() {
        return isLikelyReviewUrl(this.reviewUrl) && !!this.vote;
      },
    },
    watch: {
      botName() {
        this.reviewUrl = '';
        this.vote = 'yes';
        this.mutating = false;
        this.resetSubmitCooldown();
      },
    },
    methods: {
      async onSubmit() {
        if (this.submitLocked || !this.canSubmit) return;
        if (!isLikelyReviewUrl(this.reviewUrl)) {
          this.$error(this.$t('bot-social-community-reviews-invalid'));
          return;
        }
        this.mutating = true;
        try {
          const payload = await voteReview(this.botName, {
            url: this.reviewUrl.trim(),
            vote: this.vote,
          });
          const first = firstMutationResult(payload, this.botName);
          if (!mutationSucceeded(first)) {
            const detail = first?.Message || first?.message || this.$t('bot-social-community-reviews-failed');
            this.$error(detail);
            return;
          }
          this.$success(this.$t('bot-social-community-reviews-success'));
          this.reviewUrl = '';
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
