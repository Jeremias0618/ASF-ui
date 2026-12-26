<template>
  <div v-if="open" class="bulk-actions__dialog" role="presentation">
    <div
      ref="panel"
      class="bulk-inv-review"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
    >
      <header class="bulk-inv-review__head">
        <h2 :id="titleId" class="bulk-inv-review__title">{{ $t('bulk-action-inventory-review') }}</h2>
        <p class="bulk-inv-review__lead">{{ $t('bulk-action-inventory-review-lead') }}</p>
      </header>

      <div class="bulk-inv-review__body">
        <dl class="bulk-inv-review__stats">
          <div>
            <dt>{{ $t('bulk-action-inventory-origin') }}</dt>
            <dd>{{ $t('bulk-action-inventory-origin-count', { n: snapshot.sourceBots.length }) }}</dd>
          </div>
          <div class="bulk-inv-review__dest">
            <dt>{{ $t('bulk-action-inventory-destination') }}</dt>
            <dd>
              <img
                v-if="destination.avatarURL"
                class="bulk-inv-review__avatar"
                :src="destination.avatarURL"
                :alt="destinationLabel"
              >
              <span class="bulk-inv-review__dest-copy">
                <strong>{{ destinationLabel }}</strong>
                <span class="bulk-inv-review__status" :class="{ 'is-online': destination.isConnected }">
                  {{ destination.isConnected ? $t('bot-status-online') : $t('bot-status-offline') }}
                </span>
              </span>
            </dd>
          </div>
          <div>
            <dt>{{ $t('bulk-action-inventory-selected-items') }}</dt>
            <dd>{{ snapshot.itemCount }}</dd>
          </div>
          <div>
            <dt>{{ $t('bulk-action-inventory-games') }}</dt>
            <dd>{{ snapshot.gameCount }}</dd>
          </div>
          <div>
            <dt>{{ $t('bulk-action-inventory-lots') }}</dt>
            <dd>{{ snapshot.estimatedLots }}</dd>
          </div>
        </dl>

        <p class="bulk-inv-review__lots-hint">{{ $t('bulk-action-inventory-lots-hint') }}</p>

        <section class="bulk-inv-review__items" :aria-label="$t('bulk-action-inventory-items-you-send')">
          <div class="bulk-inv-review__items-head">
            <h3 class="bulk-inv-review__section-title">{{ $t('bulk-action-inventory-items-you-send') }}</h3>
          </div>

          <article
            v-for="group in groupedItems"
            :key="group.botName"
            class="bulk-inv-review__group"
          >
            <header class="bulk-inv-review__group-head">
              <strong>{{ group.label }}</strong>
              <span>{{ $t('bulk-action-inventory-group-count', { n: group.items.length, units: group.units }) }}</span>
              <button
                type="button"
                class="button button--link"
                @click="toggleGroup(group.botName)"
              >
                {{ expanded[group.botName] ? $t('bulk-action-inventory-collapse') : $t('bulk-action-inventory-view-all') }}
              </button>
            </header>

            <ul
              class="bulk-inv-review__thumbs"
              :class="{ 'is-expanded': expanded[group.botName] }"
            >
              <li
                v-for="item in visibleItems(group)"
                :key="item.botName + ':' + item.id"
                class="bulk-inv-review__thumb"
              >
                <img v-if="item.iconUrl" :src="item.iconUrl" :alt="item.name">
                <span class="bulk-inv-review__thumb-name">{{ item.name }}</span>
                <span class="bulk-inv-review__thumb-meta">
                  {{ kindLabel(item.kind) }}
                  <template v-if="item.gameName"> · {{ item.gameName }}</template>
                  · {{ $t('bot-social-inventory-amount', { n: item.amount }) }}
                </span>
              </li>
            </ul>
            <p
              v-if="!expanded[group.botName] && group.items.length > previewLimit"
              class="bulk-inv-review__more"
            >
              +{{ group.items.length - previewLimit }}
            </p>
          </article>
        </section>

        <BulkTradeMessageFields
          :mode="mode"
          :customMessage="customMessage"
          :targetBotName="snapshot.destinationBot"
          :version="version"
          :publicIdentifier="publicIdentifier"
          @update:mode="$emit('update:mode', $event)"
          @update:customMessage="$emit('update:customMessage', $event)"
        ></BulkTradeMessageFields>

        <p class="bulk-inv-review__warn">{{ $t('bulk-action-inventory-review-warning') }}</p>
        <p v-if="refreshing" class="bulk-inv-review__error" role="alert">
          {{ $t('bulk-action-inventory-review-refreshing') }}
        </p>
        <p v-if="blockReason" class="bulk-inv-review__error" role="alert">{{ blockReason }}</p>
      </div>

      <footer class="bulk-inv-review__actions">
        <button type="button" class="button" @click="$emit('cancel')">
          {{ $t('cancel') }}
        </button>
        <button type="button" class="button" @click="$emit('back')">
          {{ $t('bulk-action-inventory-review-back') }}
        </button>
        <button
          ref="confirmBtn"
          type="button"
          class="button button--confirm"
          :disabled="!canConfirm"
          @click="onConfirm"
        >
          {{ $t('bulk-action-inventory-confirm-send') }}
        </button>
      </footer>
    </div>
  </div>
</template>

<script>
  import { mapGetters } from 'vuex';
  import { validateTradeMessage } from '../utils/trade-message';
  import BulkTradeMessageFields from './trade-message-fields.vue';

  const PREVIEW_LIMIT = 6;
  let reviewSeq = 0;

  export default {
    name: 'BulkInventoryReviewDialog',
    components: { BulkTradeMessageFields },
    props: {
      open: { type: Boolean, default: false },
      snapshot: { type: Object, required: true },
      destinationBot: { type: Object, default: null },
      sourceBotModels: { type: Array, default: () => [] },
      mode: { type: String, default: 'default' },
      customMessage: { type: String, default: '' },
      refreshing: { type: Boolean, default: false },
    },
    data() {
      reviewSeq += 1;
      return {
        titleId: `bulk-inv-review-title-${reviewSeq}`,
        previewLimit: PREVIEW_LIMIT,
        expanded: {},
      };
    },
    computed: {
      ...mapGetters({
        version: 'asf/version',
      }),
      publicIdentifier() {
        return '';
      },
      destination() {
        return this.destinationBot || {
          name: this.snapshot.destinationBot,
          viewableName: this.snapshot.destinationBot,
          isConnected: false,
          avatarURL: '',
        };
      },
      destinationLabel() {
        return this.destination.viewableName || this.destination.name || this.snapshot.destinationBot;
      },
      groupedItems() {
        const labels = new Map(this.sourceBotModels.map(bot => [
          bot.name,
          bot.viewableName || bot.name,
        ]));
        const map = new Map();
        (this.snapshot.items || []).forEach(item => {
          if (!map.has(item.botName)) {
            map.set(item.botName, {
              botName: item.botName,
              label: labels.get(item.botName) || item.botName,
              items: [],
              units: 0,
            });
          }
          const group = map.get(item.botName);
          group.items.push(item);
          group.units += Number(item.amount) || 1;
        });
        return [...map.values()];
      },
      validation() {
        return validateTradeMessage({
          mode: this.mode,
          customMessage: this.customMessage,
          targetBotName: this.snapshot.destinationBot,
          version: this.version,
          publicIdentifier: this.publicIdentifier,
          displayIdentifier: this.$t('bulk-action-inventory-message-identifier-unknown'),
        });
      },
      blockReason() {
        if (!this.snapshot.itemCount) return this.$t('bulk-action-inventory-review-empty');
        if (!this.snapshot.destinationBot) return this.$t('bulk-action-inventory-review-empty');
        if (this.snapshot.sourceBots.includes(this.snapshot.destinationBot)) {
          return this.$t('bulk-action-inventory-review-same-bot');
        }
        return '';
      },
      canConfirm() {
        return this.validation.ok && !this.refreshing && !this.blockReason;
      },
    },
    watch: {
      open(value) {
        if (!value) return;
        this.expanded = {};
        this.$nextTick(() => {
          const target = this.$refs.confirmBtn || this.$refs.panel;
          if (target && typeof target.focus === 'function') target.focus();
        });
      },
    },
    methods: {
      kindLabel(kind) {
        return this.$t(`bot-social-inventory-filter-${kind || 'other'}`);
      },
      visibleItems(group) {
        if (this.expanded[group.botName]) return group.items;
        return group.items.slice(0, this.previewLimit);
      },
      toggleGroup(botName) {
        this.$set(this.expanded, botName, !this.expanded[botName]);
      },
      onConfirm() {
        if (!this.canConfirm) return;
        this.$emit('confirm', this.validation);
      },
    },
  };
</script>
