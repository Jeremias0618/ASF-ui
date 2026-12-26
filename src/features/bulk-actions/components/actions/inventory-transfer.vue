<template>
  <section class="bulk-actions-setup-panel bulk-actions-setup-panel--inventory" :aria-label="title">
    <BulkJobBanner
      v-if="jobBlocked && blockedJob"
      :job="blockedJob"
      :showResume="false"
    ></BulkJobBanner>

    <div class="bulk-actions-setup-panel__body">
      <div class="bulk-actions__inv-toolbar">
        <label class="bulk-actions-bots__search">
          <FontAwesomeIcon icon="search" aria-hidden="true"></FontAwesomeIcon>
          <input
            v-model.trim="query"
            type="search"
            :placeholder="$t('bulk-action-inventory-search')"
            :aria-label="$t('bulk-action-inventory-search')"
          >
        </label>
        <button
          type="button"
          class="bulk-actions-bots__chip"
          :disabled="loading"
          @click="loadAll(true)"
        >
          <FontAwesomeIcon :icon="loading ? 'spinner' : 'redo-alt'" :spin="loading"></FontAwesomeIcon>
          {{ $t('bot-social-refresh') }}
        </button>
      </div>

      <div class="bulk-actions__inv-filters" role="group" :aria-label="$t('bulk-action-inventory-filters')">
        <label class="bulk-actions-field bulk-actions-field--compact">
          <span id="bulk-inv-filter-bot" class="bulk-actions-field__label">{{ $t('bulk-action-inventory-filter-bot') }}</span>
          <AsfSelect
            v-model="botFilter"
            compact
            searchable
            :options="botFilterOptions"
            :placeholder="$t('bulk-action-inventory-filter-bot-all')"
            ariaLabelledby="bulk-inv-filter-bot"
          ></AsfSelect>
        </label>
        <label class="bulk-actions-field bulk-actions-field--compact">
          <span id="bulk-inv-filter-kind" class="bulk-actions-field__label">{{ $t('bulk-action-inventory-filter-kind') }}</span>
          <AsfSelect
            v-model="kindFilter"
            compact
            :searchable="kindOptions.length > 6"
            :options="kindFilterOptions"
            :placeholder="$t('bot-social-inventory-filter-all')"
            ariaLabelledby="bulk-inv-filter-kind"
          ></AsfSelect>
        </label>
        <label class="bulk-actions-field bulk-actions-field--compact">
          <span id="bulk-inv-filter-game" class="bulk-actions-field__label">{{ $t('bulk-action-inventory-filter-game') }}</span>
          <AsfSelect
            v-model="gameFilter"
            compact
            searchable
            :options="gameFilterOptions"
            :placeholder="$t('bulk-action-inventory-filter-game-all')"
            :searchPlaceholder="$t('bulk-action-inventory-filter-game-search')"
            ariaLabelledby="bulk-inv-filter-game"
          ></AsfSelect>
        </label>
        <label class="bulk-actions-field bulk-actions-field--compact">
          <span id="bulk-inv-filter-status" class="bulk-actions-field__label">{{ $t('bulk-action-inventory-filter-status') }}</span>
          <AsfSelect
            v-model="statusFilter"
            compact
            :options="statusFilterOptions"
            ariaLabelledby="bulk-inv-filter-status"
          ></AsfSelect>
        </label>
      </div>

      <p v-if="loadError" class="bot-social__inline-error">{{ loadError }}</p>
      <div class="bulk-actions__inv-count-row">
        <p class="bulk-actions__inv-count">
          {{ $t('bulk-action-inventory-showing', { shown: filteredItems.length, selected: selectedIds.length }) }}
        </p>
        <div class="bulk-actions__inv-count-actions">
          <button
            type="button"
            class="bulk-actions-bots__chip"
            :disabled="!selectableFilteredCount"
            @click="selectAllFiltered"
          >
            {{ $t('bulk-action-inventory-select-all') }}
          </button>
          <span class="bulk-actions__inv-select-hint">{{ $t('bulk-action-inventory-select-filtered-hint') }}</span>
          <button
            type="button"
            class="bulk-actions-bots__chip"
            :disabled="!selectedIds.length"
            @click="clearSelection"
          >
            {{ $t('bulk-action-inventory-clear-selection') }}
          </button>
        </div>
      </div>

      <div v-if="loading && !allItems.length" class="bulk-actions__inv-loading" role="status">
        <FontAwesomeIcon icon="spinner" spin></FontAwesomeIcon>
        {{ $t('bot-social-loading') }}
      </div>

      <div v-else-if="!filteredItems.length" class="bulk-actions__empty">
        {{ $t('bulk-action-inventory-empty') }}
      </div>

      <ul v-else class="bulk-actions__inv-grid" role="listbox" :aria-label="$t('bulk-action-inventory-grid')">
        <li v-for="item in pageItems" :key="item.botName + ':' + item.id">
          <button
            type="button"
            class="bulk-actions__inv-cell"
            :class="{ 'is-checked': isSelected(item), 'is-locked': !item.tradable }"
            :disabled="!item.tradable"
            :aria-pressed="isSelected(item) ? 'true' : 'false'"
            :title="item.name + ' · ' + item.botName"
            @click="toggleItem(item)"
          >
            <span class="bulk-actions__inv-check" :class="{ 'is-on': isSelected(item) }" aria-hidden="true"></span>
            <img v-if="item.iconUrl" class="bulk-actions__inv-thumb" :src="item.iconUrl" :alt="item.name">
            <span class="bulk-actions__inv-meta">{{ item.botName }}</span>
          </button>
        </li>
      </ul>

      <div v-if="totalPages > 1" class="bulk-actions__pager">
        <button type="button" class="button button--link" :disabled="page <= 1" @click="page -= 1">&lsaquo;</button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button type="button" class="button button--link" :disabled="page >= totalPages" @click="page += 1">&rsaquo;</button>
      </div>
    </div>

    <footer class="bulk-actions-setup-bar">
      <div class="bulk-actions-setup-bar__copy">
        <p class="bulk-actions-setup-bar__hint">{{ $t('bulk-actions-setup-hint') }}</p>
      </div>
      <div class="bulk-actions-setup-bar__actions">
        <button
          type="button"
          class="bulk-actions-bots__chip"
          :disabled="!selectedIds.length"
          @click="clearSelection"
        >
          {{ $t('bulk-action-inventory-clear-selection') }}
        </button>
        <button
          type="button"
          class="button button--confirm bulk-actions-setup-bar__cta"
          :disabled="!canSubmit || busy || jobBlocked"
          @click="openReview"
        >
          {{ $t('bulk-action-inventory-review') }}
        </button>
      </div>
    </footer>

    <BulkInventoryReviewDialog
      :open="reviewOpen"
      :snapshot="reviewSnapshot"
      :destinationBot="destinationModel"
      :sourceBotModels="sourceBotModels"
      :mode="messageMode"
      :customMessage="customMessage"
      :refreshing="loading"
      @update:mode="messageMode = $event"
      @update:customMessage="customMessage = $event"
      @cancel="closeReview"
      @back="closeReview"
      @confirm="onReviewConfirm"
    ></BulkInventoryReviewDialog>

    <BulkProgressModal
      :open="progressOpen"
      :running="runner.running"
      :current="runner.current"
      :total="runner.total"
      :label="runner.label"
      :results="runner.results"
      :summaryTarget="destinationBot"
      :botsTotal="progressSourceCount"
      :paced="true"
      @cancel="onBulkProgressCancel"
      @close="onBulkProgressClose"
    ></BulkProgressModal>
  </section>
</template>

<script>
  import { isPluginMissingError, transferInventory } from '../../../bot-social/api/bot-social';
  import { loadInventory } from '../../../bot-social/cache/bot-social-queries';
  import { STEAM_APP_ID, STEAM_COMMUNITY_CONTEXT_ID } from '../../../bot-social/constants/steam-inventory';
  import { INVENTORY_FILTERS } from '../../../bot-social/utils/inventory';
  import {
    filterInventoryItems, gameKey, NO_GAME_ID, paginateItems,
  } from '../../../bot-social/utils/filter-inventory';
  import { createBulkRunner } from '../../composables/use-bulk-runner';
  import { pacingMsForApi } from '../../constants/bulk-pacing';
  import bulkJobLifecycle from '../../mixins/bulk-job-lifecycle';
  import { writeDestinationBotName } from '../../utils/action-session';
  import { checkpointBulkJob, finishBulkJob } from '../../utils/bulk-run';
  import {
    freezeInventoryTransferSnapshot,
    snapshotToJobParams,
  } from '../../utils/inventory-transfer-snapshot';
  import { summarizeMutationResults } from '../../utils/result-outcomes';
  import { validateTradeMessage } from '../../utils/trade-message';
  import { interpretTransferError, interpretTransferResponse } from '../../utils/transfer-result';
  import BulkInventoryReviewDialog from '../inventory-review-dialog.vue';
  import BulkJobBanner from '../job-banner.vue';
  import BulkProgressModal from '../progress-modal.vue';

  const PAGE_SIZE = 40;
  const LOAD_CONCURRENCY = 3;

  function emptySnapshot() {
    return freezeInventoryTransferSnapshot({ items: [], destinationBot: '' });
  }

  export default {
    name: 'BulkInventoryTransferAction',
    components: { BulkInventoryReviewDialog, BulkJobBanner, BulkProgressModal },
    mixins: [bulkJobLifecycle],
    props: {
      action: { type: Object, required: true },
      bots: { type: Array, default: () => [] },
      destinationBot: { type: String, required: true },
    },
    data() {
      return {
        allItems: [],
        selectedKeys: {},
        query: '',
        botFilter: '',
        kindFilter: 'all',
        gameFilter: '',
        statusFilter: 'tradable',
        page: 1,
        loading: false,
        loadError: '',
        reviewOpen: false,
        reviewSnapshot: emptySnapshot(),
        messageMode: 'default',
        customMessage: '',
        runner: createBulkRunner(),
        kindOptions: INVENTORY_FILTERS.filter(k => k !== 'all'),
      };
    },
    computed: {
      title() { return this.$t(this.action.titleKey); },
      farmBots() {
        return this.$store.getters['bots/bots'] || [];
      },
      destinationModel() {
        return this.farmBots.find(bot => bot.name === this.destinationBot) || null;
      },
      sourceBotModels() {
        const names = new Set(this.reviewSnapshot.sourceBots || []);
        return this.farmBots.filter(bot => names.has(bot.name));
      },
      botNamesWithItems() {
        return [...new Set(this.allItems.map(i => i.botName))].sort();
      },
      gameOptions() {
        const map = new Map();
        this.allItems.forEach(item => {
          const key = gameKey(item);
          if (key === NO_GAME_ID) return;
          if (!map.has(key)) {
            const name = item.gameName || key;
            const appId = item.gameAppId ? ` (${item.gameAppId})` : '';
            map.set(key, `${name}${appId}`);
          }
        });
        return [...map.entries()]
          .map(([value, label]) => ({ value, label }))
          .sort((a, b) => a.label.localeCompare(b.label));
      },
      botFilterOptions() {
        return [
          { value: '', label: this.$t('bulk-action-inventory-filter-bot-all') },
          ...this.botNamesWithItems.map(name => ({ value: name, label: name })),
        ];
      },
      kindFilterOptions() {
        return [
          { value: 'all', label: this.$t('bot-social-inventory-filter-all') },
          ...this.kindOptions.map(kind => ({ value: kind, label: this.kindLabel(kind) })),
        ];
      },
      gameFilterOptions() {
        return [
          { value: '', label: this.$t('bulk-action-inventory-filter-game-all') },
          ...this.gameOptions,
        ];
      },
      statusFilterOptions() {
        return [
          { value: 'tradable', label: this.$t('bot-social-inventory-tradable') },
          { value: 'all', label: this.$t('bot-social-inventory-filter-status-all') },
          { value: 'marketable', label: this.$t('bot-social-inventory-marketable') },
        ];
      },
      filteredItems() {
        let list = this.allItems;
        if (this.botFilter) list = list.filter(i => i.botName === this.botFilter);
        return filterInventoryItems(list, {
          query: this.query,
          kind: this.kindFilter,
          game: this.gameFilter,
          status: this.statusFilter,
        });
      },
      pagination() {
        return paginateItems(this.filteredItems, this.page, PAGE_SIZE);
      },
      pageItems() {
        return this.pagination.pageItems;
      },
      totalPages() {
        return this.pagination.totalPages;
      },
      selectedIds() {
        return Object.keys(this.selectedKeys).filter(k => this.selectedKeys[k]);
      },
      selectedItems() {
        const set = new Set(this.selectedIds);
        return this.allItems.filter(item => set.has(this.itemKey(item)));
      },
      selectedSourceBots() {
        return [...new Set(this.selectedItems.map(i => i.botName))];
      },
      selectableFilteredCount() {
        return this.filteredItems.filter(item => item.tradable).length;
      },
      canSubmit() {
        return this.selectedItems.length > 0
          && Boolean(this.destinationBot)
          && !this.selectedSourceBots.includes(this.destinationBot)
          && !this.hasSameAccountSelection
          && !this.loading
          && !this.jobBlocked;
      },
      hasSameAccountSelection() {
        const destId = String(this.destinationModel?.steamid || '');
        if (!destId) return false;
        return this.selectedSourceBots.some(name => {
          const bot = this.farmBots.find(entry => entry.name === name);
          return bot && String(bot.steamid || '') === destId;
        });
      },
      progressSourceCount() {
        return this.reviewSnapshot.sourceBots.length || this.selectedSourceBots.length;
      },
    },
    watch: {
      query() { this.page = 1; },
      botFilter() { this.page = 1; },
      kindFilter() { this.page = 1; },
      gameFilter() { this.page = 1; },
      statusFilter() { this.page = 1; },
      filteredItems() {
        if (this.page > this.totalPages) this.page = this.totalPages;
      },
      bots: {
        immediate: true,
        handler() {
          this.loadAll(false);
        },
      },
    },
    methods: {
      kindLabel(kind) {
        return this.$t(`bot-social-inventory-filter-${kind}`);
      },
      itemKey(item) {
        return `${item.botName}:${item.id}`;
      },
      isSelected(item) {
        return Boolean(this.selectedKeys[this.itemKey(item)]);
      },
      toggleItem(item) {
        if (!item.tradable) return;
        const key = this.itemKey(item);
        this.$set(this.selectedKeys, key, !this.selectedKeys[key]);
      },
      selectAllFiltered() {
        const next = { ...this.selectedKeys };
        this.filteredItems.forEach(item => {
          if (!item.tradable) return;
          next[this.itemKey(item)] = true;
        });
        this.selectedKeys = next;
      },
      clearSelection() {
        this.selectedKeys = {};
      },
      currentAvailableItems() {
        const available = new Map(this.allItems.map(item => [this.itemKey(item), item]));
        return this.selectedItems
          .map(item => available.get(this.itemKey(item)))
          .filter(item => item && item.tradable);
      },
      async loadAll(force) {
        if (!this.bots.length) {
          this.allItems = [];
          return;
        }
        this.loading = true;
        this.loadError = '';
        const aggregated = [];
        const names = this.bots.map(b => b.name);
        try {
          for (let i = 0; i < names.length; i += LOAD_CONCURRENCY) {
            const chunk = names.slice(i, i + LOAD_CONCURRENCY);
            const results = await Promise.all(chunk.map(async botName => {
              try {
                const result = await loadInventory(botName, { force });
                const items = (result && result.data) || [];
                return items.map(item => ({
                  ...item,
                  botName,
                  appId: STEAM_APP_ID,
                  contextId: STEAM_COMMUNITY_CONTEXT_ID,
                }));
              } catch (err) {
                if (isPluginMissingError(err)) {
                  this.$emit('plugin-missing');
                  throw err;
                }
                return [];
              }
            }));
            results.forEach(list => aggregated.push(...list));
          }
          this.allItems = aggregated;
        } catch (err) {
          this.loadError = (err && err.message) || String(err);
        } finally {
          this.loading = false;
        }
      },
      openReview() {
        if (!this.canSubmit || this.loading) return;
        const snapshot = freezeInventoryTransferSnapshot({
          items: this.currentAvailableItems(),
          destinationBot: this.destinationBot,
          destinationSteamId: this.destinationModel?.steamid,
          bots: this.farmBots,
          messageMode: this.messageMode,
          customMessage: this.customMessage,
        });
        if (!snapshot.itemCount) return;
        this.reviewSnapshot = snapshot;
        this.reviewOpen = true;
      },
      closeReview() {
        this.reviewOpen = false;
      },
      onReviewConfirm(validation) {
        if (this.loading) return;
        const checked = validation || validateTradeMessage({
          mode: this.messageMode,
          customMessage: this.customMessage,
          targetBotName: this.destinationBot,
          version: this.$store.getters['asf/version'],
        });
        if (!checked.ok) return;

        const snapshot = freezeInventoryTransferSnapshot({
          items: this.reviewSnapshot.items,
          destinationBot: this.reviewSnapshot.destinationBot,
          destinationSteamId: this.reviewSnapshot.destinationSteamId,
          bots: this.farmBots,
          messageMode: checked.mode,
          customMessage: checked.customMessage,
          sendMessage: checked.sendMessage,
          effectiveMessage: checked.effectiveMessage,
        });
        if (!snapshot.itemCount) return;

        this.reviewOpen = false;
        this.reviewSnapshot = snapshot;
        const params = snapshotToJobParams(snapshot);
        writeDestinationBotName(this.action.slug, snapshot.destinationBot);
        const job = this.beginBulkJob({
          api: 'inventoryTransfer',
          params,
          botNames: snapshot.batches.map(batch => batch.sourceBotName),
          summaryTarget: snapshot.destinationBot,
        });
        if (!job) return;
        this.continueBulkJob(job);
      },
      applyJobParams(job) {
        if (job.params?.destinationBot) {
          writeDestinationBotName(this.action.slug, job.params.destinationBot);
        }
        if (job.params?.messageMode === 'custom') {
          this.messageMode = 'custom';
          this.customMessage = String(job.params.message || '');
        }
      },
      formatTransferResult(row) {
        const parts = [];
        if (row.outcome === 'ok') {
          parts.push(this.$t('bulk-action-inventory-offer-sent'));
          parts.push(this.$t('bulk-action-inventory-pending-acceptance'));
        } else if (row.outcome === 'partial') {
          parts.push(this.$t('bulk-action-inventory-partial'));
          parts.push(this.$t('bulk-action-inventory-pending-acceptance'));
        } else if (row.outcome === 'rate-limited') {
          parts.push(this.$t('bot-social-rate-limited'));
        } else if (row.unconfirmed) {
          parts.push(this.$t('bulk-action-inventory-unconfirmed'));
        }
        if (row.requested || row.transferred || row.skippedCount) {
          parts.push(this.$t('bulk-action-inventory-result-counts', {
            transferred: row.transferred || 0,
            requested: row.requested || 0,
            skipped: row.skippedCount || 0,
          }));
        }
        if (row.message) parts.push(row.message);
        return {
          ...row,
          message: parts.filter(Boolean).join(' · '),
        };
      },
      async continueBulkJob(job) {
        const batches = Array.isArray(job.params?.batches) ? job.params.batches : [];
        const target = String(job.params?.destinationBot || this.destinationBot || '').trim();
        const message = job.params?.message ? String(job.params.message) : undefined;
        const start = Math.min(Math.max(0, job.nextIndex || 0), batches.length);
        const remaining = batches.slice(start);
        this.busy = true;
        this.progressOpen = true;
        this.completedOk = false;
        try {
          await this.runner.runSteps(remaining.map(batch => ({
            label: batch.sourceBotName,
            run: async () => {
              try {
                const payload = await transferInventory(batch.sourceBotName, {
                  assetIds: (batch.assetIds || []).map(id => String(id)),
                  targetBotName: target,
                  appId: batch.appId,
                  contextId: batch.contextId,
                  message,
                });
                return this.formatTransferResult(interpretTransferResponse(payload, batch.sourceBotName, {
                  requestedFallback: (batch.assetIds || []).length,
                }));
              } catch (err) {
                if (isPluginMissingError(err)) this.$emit('plugin-missing');
                const interpreted = interpretTransferError(err, batch.sourceBotName);
                if (interpreted.unconfirmed || interpreted.rateLimited) {
                  return this.formatTransferResult(interpreted);
                }
                throw err;
              }
            },
          })), {
            delayMs: pacingMsForApi('inventoryTransfer'),
            startOffset: start,
            initialResults: Array.isArray(job.results) ? job.results : [],
            onStepDone: ({ absoluteIndex, results }) => {
              checkpointBulkJob(results, absoluteIndex + 1);
            },
          });
          const { cancelled } = this.runner;
          finishBulkJob(cancelled ? 'cancelled' : 'done', this.runner.results);
          const summary = summarizeMutationResults(this.runner.results);
          this.completedOk = summary.ok > 0 || summary.skipped > 0 || summary.partial > 0;
        } finally {
          this.busy = false;
          this._bulkResuming = false;
        }
      },
      afterProgressCloseIncomplete() {
        this.clearSelection();
        this.loadAll(true);
      },
    },
  };
</script>
