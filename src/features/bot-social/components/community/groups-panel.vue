<template>
  <SocialComposeForm
    :eyebrow="$t('bot-social-community-mode-groups')"
    :title="$t('bot-social-friends-groups-title')"
    :lead="$t('bot-social-friends-groups-lead')"
    :accountLabel="$t('social-compose-account', { bot: botName })"
    :fieldLabel="$t('bot-social-friends-groups-target-label')"
    inputId="community-group-target"
    :value="groupTarget"
    :placeholder="$t('bot-social-friends-groups-placeholder')"
    :disabled="submitLocked"
    :submitDisabled="!groupTarget || submitLocked"
    :busy="mutating"
    :examplesLabel="$t('bot-social-friends-groups-formats')"
    :examples="examples"
    @input="groupTarget = $event"
    @submit="onJoinGroup"
  >
    <template #submit>
      <FontAwesomeIcon v-if="mutating" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
      <span v-else-if="cooldownSeconds > 0">
        {{ $t('bot-social-community-submit-cooldown', { s: cooldownSeconds }) }}
      </span>
      <span v-else>{{ $t('bot-social-friends-groups-submit') }}</span>
    </template>
  </SocialComposeForm>
</template>

<script>
  import { isPluginMissingError, joinGroups } from '../../api/bot-social';
  import { createSubmitCooldownMixin } from '../../mixins/submit-cooldown';
  import { firstMutationResult, mutationSucceeded } from '../../utils/mutation-result';
  import { isLikelyGroupTarget, normalizeGroupTarget } from '../../utils/group-target';
  import SocialComposeForm from '../social-compose-form.vue';

  /** UI ≥ GroupsJoinLimiter (3s). */
  const SUBMIT_COOLDOWN_MS = 5000;

  export default {
    name: 'BotSocialCommunityGroupsPanel',
    components: { SocialComposeForm },
    mixins: [createSubmitCooldownMixin(SUBMIT_COOLDOWN_MS)],
    props: {
      botName: { type: String, required: true },
    },
    data() {
      return {
        groupTarget: '',
        mutating: false,
      };
    },
    computed: {
      examples() {
        return [
          this.$t('bot-social-friends-groups-example-url'),
          this.$t('bot-social-friends-groups-example-vanity'),
          this.$t('bot-social-friends-groups-example-gid'),
        ];
      },
    },
    watch: {
      botName() {
        this.groupTarget = '';
        this.mutating = false;
        this.resetSubmitCooldown();
      },
    },
    methods: {
      async onJoinGroup() {
        if (this.submitLocked) return;
        const target = normalizeGroupTarget(this.groupTarget);
        if (!isLikelyGroupTarget(this.groupTarget) || !target) {
          this.$error(this.$t('bot-social-friends-groups-invalid'));
          return;
        }
        this.mutating = true;
        try {
          const payloadTarget = /steamcommunity\.com\/(?:groups|gid)\//i.test(this.groupTarget)
            ? this.groupTarget.trim()
            : target;
          const payload = await joinGroups(this.botName, [payloadTarget]);
          const first = firstMutationResult(payload, this.botName);
          if (!mutationSucceeded(first)) {
            const detail = first?.Message || first?.message || this.$t('bot-social-friends-groups-failed');
            this.$error(detail);
            return;
          }
          const detail = first?.Message || first?.message || '';
          this.$success(
            detail && detail !== 'OK'
              ? this.$t('bot-social-friends-groups-success-named', { detail: detail.replace(/^OK\s*—\s*/i, '') })
              : this.$t('bot-social-friends-groups-success'),
          );
          this.groupTarget = '';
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
