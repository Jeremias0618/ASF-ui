<template>
  <SocialComposeForm
    :eyebrow="$t('bot-social-community-mode-curators')"
    :title="$t('bot-social-community-curators-title')"
    :lead="$t('bot-social-community-curators-lead')"
    :accountLabel="$t('social-compose-account', { bot: botName })"
    :fieldLabel="$t('bot-social-community-curators-target-label')"
    inputId="community-curator-target"
    :value="curatorTarget"
    :placeholder="$t('bot-social-community-curators-placeholder')"
    :disabled="submitLocked"
    :submitDisabled="!curatorTarget || submitLocked"
    :busy="mutating"
    :examplesLabel="$t('bot-social-community-curators-formats')"
    :examples="examples"
    @input="curatorTarget = $event"
    @submit="onFollow"
  >
    <template #submit>
      <FontAwesomeIcon v-if="mutating" icon="spinner" spin aria-hidden="true"></FontAwesomeIcon>
      <span v-else-if="cooldownSeconds > 0">
        {{ $t('bot-social-community-submit-cooldown', { s: cooldownSeconds }) }}
      </span>
      <span v-else>{{ $t('bot-social-community-curators-submit') }}</span>
    </template>
  </SocialComposeForm>
</template>

<script>
  import { followCurators, isPluginMissingError } from '../../api/bot-social';
  import { createSubmitCooldownMixin } from '../../mixins/submit-cooldown';
  import { firstMutationResult, mutationSucceeded } from '../../utils/mutation-result';
  import { isLikelyCuratorTarget, normalizeCuratorTarget } from '../../utils/curator-target';
  import SocialComposeForm from '../social-compose-form.vue';

  /** UI ≥ CuratorsWriteLimiter (3s). */
  const SUBMIT_COOLDOWN_MS = 5000;

  export default {
    name: 'BotSocialCommunityCuratorsPanel',
    components: { SocialComposeForm },
    mixins: [createSubmitCooldownMixin(SUBMIT_COOLDOWN_MS)],
    props: {
      botName: { type: String, required: true },
    },
    data() {
      return {
        curatorTarget: '',
        mutating: false,
      };
    },
    computed: {
      examples() {
        return [
          this.$t('bot-social-community-curators-example-url'),
          this.$t('bot-social-community-curators-example-id'),
        ];
      },
    },
    watch: {
      botName() {
        this.curatorTarget = '';
        this.mutating = false;
        this.resetSubmitCooldown();
      },
    },
    methods: {
      async onFollow() {
        if (this.submitLocked) return;
        const target = normalizeCuratorTarget(this.curatorTarget);
        if (!isLikelyCuratorTarget(this.curatorTarget) || !target) {
          this.$error(this.$t('bot-social-community-curators-invalid'));
          return;
        }
        this.mutating = true;
        try {
          const payloadTarget = /steampowered\.com\/curator\//i.test(this.curatorTarget)
            ? this.curatorTarget.trim()
            : target;
          const payload = await followCurators(this.botName, [payloadTarget]);
          const first = firstMutationResult(payload, this.botName);
          if (!mutationSucceeded(first)) {
            const detail = first?.Message || first?.message || this.$t('bot-social-community-curators-failed');
            this.$error(detail);
            return;
          }
          this.$success(this.$t('bot-social-community-curators-success', { id: target }));
          this.curatorTarget = '';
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
