<template>
  <SocialComposeForm
    :eyebrow="$t('bot-social-community-mode-followers')"
    :title="$t('bot-social-community-followers-title')"
    :lead="$t('bot-social-community-followers-lead')"
    :accountLabel="$t('social-compose-account', { bot: botName })"
    :fieldLabel="$t('bot-social-community-followers-target-label')"
    inputId="community-follow-target"
    :value="followTarget"
    :placeholder="$t('bot-social-community-followers-placeholder')"
    :disabled="submitLocked"
    :submitDisabled="!followTarget || submitLocked"
    :busy="mutating"
    :examplesLabel="$t('bot-social-community-followers-formats')"
    :examples="examples"
    @input="followTarget = $event"
    @submit="onFollow"
  >
    <template #submit>
      <FontAwesomeIcon v-if="mutating" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
      <span v-else-if="cooldownSeconds > 0">
        {{ $t('bot-social-community-submit-cooldown', { s: cooldownSeconds }) }}
      </span>
      <span v-else>{{ $t('bot-social-community-followers-submit') }}</span>
    </template>
  </SocialComposeForm>
</template>

<script>
  import { followUsers, isPluginMissingError } from '../../api/bot-social';
  import { createSubmitCooldownMixin } from '../../mixins/submit-cooldown';
  import { firstMutationResult, mutationSucceeded } from '../../utils/mutation-result';
  import { normalizeFriendTarget } from '../../utils/friend-target';
  import SocialComposeForm from '../social-compose-form.vue';

  /** UI ≥ FollowersWriteLimiter (3s). */
  const SUBMIT_COOLDOWN_MS = 5000;

  export default {
    name: 'BotSocialCommunityFollowersPanel',
    components: { SocialComposeForm },
    mixins: [createSubmitCooldownMixin(SUBMIT_COOLDOWN_MS)],
    props: {
      botName: { type: String, required: true },
    },
    data() {
      return {
        followTarget: '',
        mutating: false,
      };
    },
    computed: {
      examples() {
        return [
          this.$t('bot-social-friends-send-example-vanity'),
          this.$t('bot-social-friends-send-example-profiles'),
          this.$t('bot-social-friends-send-example-steamid'),
        ];
      },
    },
    watch: {
      botName() {
        this.followTarget = '';
        this.mutating = false;
        this.resetSubmitCooldown();
      },
    },
    methods: {
      async onFollow() {
        if (this.submitLocked) return;
        const target = normalizeFriendTarget(this.followTarget);
        if (!target) {
          this.$error(this.$t('bot-social-community-followers-invalid'));
          return;
        }
        this.mutating = true;
        try {
          const payload = await followUsers(this.botName, [target]);
          const first = firstMutationResult(payload, this.botName);
          if (!mutationSucceeded(first)) {
            const detail = first?.Message || first?.message || this.$t('bot-social-community-followers-failed');
            this.$error(detail);
            return;
          }
          this.$success(this.$t('bot-social-community-followers-success', { target }));
          this.followTarget = '';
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
