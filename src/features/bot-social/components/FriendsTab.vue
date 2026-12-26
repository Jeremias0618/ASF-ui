<template>
  <div class="friends-hub" :class="{ 'is-refreshing': refreshing }">
    <PluginMissing v-if="pluginMissing"></PluginMissing>

    <template v-else>
      <AsfIconTabs
        :value="panelMode"
        :tabs="modeTabs"
        :aria-label="$t('bot-social-friends-modes')"
        @input="setPanelMode"
      ></AsfIconTabs>

      <FriendsComposePanel
        v-if="panelMode === 'send'"
        :target.sync="addTarget"
        :submitting="mutating"
        :cooldownSeconds="sendCooldownSec"
        :botName="botName"
        @submit="onAdd"
      ></FriendsComposePanel>

      <template v-else>
        <FriendsSearchChrome
          :query.sync="query"
          :countLabel="countLabel"
          :hasActiveFilters="hasActiveFilters"
          :refreshing="refreshing"
          :refreshDisabled="loading || refreshing || actionsLocked"
          @clear="clearFilters"
          @refresh="refresh"
        ></FriendsSearchChrome>

        <FriendsSkeleton v-if="loading && !hasAnyData"></FriendsSkeleton>
        <div v-else-if="error && !hasAnyData" class="bot-social__state bot-social__state--error">
          {{ error }}
        </div>
        <FriendsListPanel
          v-else
          :panelMode="panelMode"
          :items="pageList"
          :activeCount="activeList.length"
          :emptyLabel="emptyLabel"
          :error="error"
          :refreshing="refreshing"
          :mutating="actionsLocked"
          :brokenAvatars="brokenAvatars"
          :page.sync="page"
          :totalPages="totalPages"
          :dangerTitle="actionLabel"
          @clear-filters="clearFilters"
          @profile-click="onProfileClick"
          @avatar-error="onAvatarError"
          @accept="friend => askAction(friend, 'accept')"
          @danger="friend => askAction(friend, dangerActionMode)"
        ></FriendsListPanel>
      </template>
    </template>

    <RemoveDialog
      :open="Boolean(pendingAction)"
      :friendName="pendingActionName"
      :submitting="mutating || mutationCooldownSec > 0"
      :titleKey="dialogTitleKey"
      :bodyKey="dialogBodyKey"
      :confirmKey="dialogConfirmKey"
      :confirmTone="dialogConfirmTone"
      @cancel="pendingAction = null"
      @confirm="confirmAction"
    ></RemoveDialog>
  </div>
</template>

<script>
  import {
    addFriends, isPluginMissingError, removeFriends,
  } from '../api/bot-social';
  import { invalidateFriends, loadFriends } from '../cache/bot-social-queries';
  import { resolveLocalData } from '../cache/load-policy';
  import { normalizeFriendTarget } from '../utils/friend-target';
  import {
    STEAM_ID64_RE,
    friendDisplayName,
    isValidSteamId64,
  } from '../utils/friend-display';
  import { readModalView, replaceModalView } from '../../../utils/modal-view-query';
  import PluginMissing from './PluginMissing.vue';
  import FriendsComposePanel from './friends/compose-panel.vue';
  import FriendsListPanel from './friends/list-panel.vue';
  import RemoveDialog from './friends/remove-dialog.vue';
  import FriendsSearchChrome from './friends/search-chrome.vue';
  import FriendsSkeleton from './friends/skeleton.vue';

  const PAGE_SIZE = 20;
  const FRIEND_VIEWS = new Set(['friends', 'sent', 'received', 'send']);
  const FRIEND_VIEW_DEFAULT = 'friends';
  /** UI guard aligned with plugin FriendsAddLimiter (~4s) — slightly longer to absorb retries. */
  const SEND_COOLDOWN_MS = 6000;
  /** UI guard aligned with FriendsRemoveLimiter / accept Add (~3–4s). */
  const MUTATION_COOLDOWN_MS = 2500;

  export default {
    name: 'BotSocialFriendsTab',
    components: {
      PluginMissing,
      RemoveDialog,
      FriendsComposePanel,
      FriendsSearchChrome,
      FriendsSkeleton,
      FriendsListPanel,
    },
    props: {
      botName: { type: String, required: true },
      pluginMissing: { type: Boolean, default: false },
    },
    data() {
      return {
        panelMode: readModalView(this.$route, FRIEND_VIEWS, FRIEND_VIEW_DEFAULT),
        loading: false,
        refreshing: false,
        mutating: false,
        error: '',
        friends: [],
        sentRequests: [],
        receivedRequests: [],
        addTarget: '',
        query: '',
        page: 1,
        pendingAction: null,
        brokenAvatars: {},
        sendCooldownEndsAt: 0,
        mutationCooldownEndsAt: 0,
        nowMs: Date.now(),
        cooldownTick: null,
      };
    },
    computed: {
      sendCooldownSec() {
        return Math.max(0, Math.ceil((this.sendCooldownEndsAt - this.nowMs) / 1000));
      },
      mutationCooldownSec() {
        return Math.max(0, Math.ceil((this.mutationCooldownEndsAt - this.nowMs) / 1000));
      },
      actionsLocked() {
        return this.mutating || this.mutationCooldownSec > 0;
      },
      modeTabs() {
        return [
          {
            id: 'friends',
            icon: 'users',
            label: this.$t('bot-social-friends-mode-friends'),
            count: this.friends.length,
          },
          {
            id: 'sent',
            icon: 'paper-plane',
            label: this.$t('bot-social-friends-mode-sent'),
            count: this.sentRequests.length,
          },
          {
            id: 'received',
            icon: 'inbox',
            label: this.$t('bot-social-friends-mode-received'),
            count: this.receivedRequests.length,
          },
          {
            id: 'send',
            icon: 'plus',
            label: this.$t('bot-social-friends-mode-send'),
          },
        ];
      },
      hasAnyData() {
        return this.friends.length > 0 || this.sentRequests.length > 0 || this.receivedRequests.length > 0;
      },
      hasActiveFilters() {
        return Boolean(this.query);
      },
      activeList() {
        if (this.panelMode === 'sent') return this.sentRequests;
        if (this.panelMode === 'received') return this.receivedRequests;
        return this.friends;
      },
      filteredList() {
        const q = this.query.trim().toLowerCase();
        if (!q) return this.activeList;
        return this.activeList.filter(f => String(f.name || '').toLowerCase().includes(q));
      },
      totalPages() {
        return Math.max(1, Math.ceil(this.filteredList.length / PAGE_SIZE) || 1);
      },
      pageList() {
        const safe = Math.min(Math.max(1, this.page), this.totalPages);
        const start = (safe - 1) * PAGE_SIZE;
        return this.filteredList.slice(start, start + PAGE_SIZE);
      },
      countLabel() {
        if (this.panelMode === 'sent') {
          return this.$t('bot-social-friends-sent-total', { n: this.sentRequests.length });
        }
        if (this.panelMode === 'received') {
          return this.$t('bot-social-friends-received-total', { n: this.receivedRequests.length });
        }
        return this.$t('bot-social-friends-total', { n: this.friends.length });
      },
      emptyLabel() {
        if (this.panelMode === 'sent') return this.$t('bot-social-friends-sent-empty');
        if (this.panelMode === 'received') return this.$t('bot-social-friends-received-empty');
        return this.$t('bot-social-friends-empty');
      },
      dangerActionMode() {
        if (this.panelMode === 'sent') return 'sent';
        if (this.panelMode === 'received') return 'received';
        return 'friends';
      },
      actionLabel() {
        if (this.panelMode === 'sent') return this.$t('bot-social-friends-cancel-request');
        if (this.panelMode === 'received') return this.$t('bot-social-friends-decline');
        return this.$t('delete');
      },
      pendingActionName() {
        if (!this.pendingAction) return '';
        return friendDisplayName(this.pendingAction.friend);
      },
      pendingMode() {
        return this.pendingAction?.mode || this.panelMode;
      },
      dialogTitleKey() {
        if (this.pendingMode === 'accept') return 'bot-social-friends-accept-title';
        if (this.pendingMode === 'sent') return 'bot-social-friends-cancel-request-title';
        if (this.pendingMode === 'received') return 'bot-social-friends-decline-title';
        return 'bot-social-friends-remove-title';
      },
      dialogBodyKey() {
        if (this.pendingMode === 'accept') return 'bot-social-friends-accept-body';
        if (this.pendingMode === 'sent') return 'bot-social-friends-cancel-request-body';
        if (this.pendingMode === 'received') return 'bot-social-friends-decline-body';
        return 'bot-social-friends-remove-body';
      },
      dialogConfirmKey() {
        if (this.pendingMode === 'accept') return 'bot-social-friends-accept';
        if (this.pendingMode === 'sent') return 'bot-social-friends-cancel-request';
        if (this.pendingMode === 'received') return 'bot-social-friends-decline';
        return 'bot-social-friends-remove-confirm-btn';
      },
      dialogConfirmTone() {
        return this.pendingMode === 'accept' ? 'primary' : 'danger';
      },
    },
    watch: {
      'botName': {
        immediate: true,
        handler() {
          this.resetView();
          this.bootstrap();
        },
      },
      pluginMissing(value) {
        if (!value) this.bootstrap();
      },
      query() {
        this.page = 1;
      },
      panelMode() {
        this.page = 1;
        this.query = '';
        this.pendingAction = null;
      },
      filteredList() {
        if (this.page > this.totalPages) this.page = this.totalPages;
      },
      '$route.query.view': function syncFriendsView() {
        this.syncPanelFromRoute();
      },
    },
    beforeDestroy() {
      this.stopCooldownTick();
    },
    methods: {
      startCooldownTick() {
        if (this.cooldownTick) return;
        this.cooldownTick = setInterval(() => {
          this.nowMs = Date.now();
          if (this.sendCooldownEndsAt <= this.nowMs && this.mutationCooldownEndsAt <= this.nowMs) {
            this.stopCooldownTick();
          }
        }, 250);
      },
      stopCooldownTick() {
        if (!this.cooldownTick) return;
        clearInterval(this.cooldownTick);
        this.cooldownTick = null;
      },
      armSendCooldown() {
        this.sendCooldownEndsAt = Date.now() + SEND_COOLDOWN_MS;
        this.nowMs = Date.now();
        this.startCooldownTick();
      },
      armMutationCooldown() {
        this.mutationCooldownEndsAt = Date.now() + MUTATION_COOLDOWN_MS;
        this.nowMs = Date.now();
        this.startCooldownTick();
      },
      syncPanelFromRoute() {
        const next = readModalView(this.$route, FRIEND_VIEWS, FRIEND_VIEW_DEFAULT);
        if (next !== this.panelMode) this.panelMode = next;
      },
      setPanelMode(mode) {
        if (!FRIEND_VIEWS.has(mode) || mode === this.panelMode) return;
        this.panelMode = mode;
        replaceModalView(this.$router, this.$route, mode, FRIEND_VIEW_DEFAULT);
      },
      resetView() {
        this.syncPanelFromRoute();
        this.query = '';
        this.page = 1;
        this.pendingAction = null;
        this.brokenAvatars = {};
        this.error = '';
      },
      clearFilters() {
        this.query = '';
        this.page = 1;
      },
      applyPayload(data) {
        this.friends = data?.friends || [];
        this.sentRequests = data?.sentRequests || [];
        this.receivedRequests = data?.receivedRequests || [];
      },
      bootstrap() {
        if (this.pluginMissing) return;
        const resolved = resolveLocalData({
          resource: 'friends',
          botName: this.botName,
          isUsable: data => Array.isArray(data?.friends)
            && Array.isArray(data?.sentRequests)
            && Array.isArray(data?.receivedRequests)
            && data.friends.every(f => STEAM_ID64_RE.test(String(f.steamId || ''))),
        });
        if (resolved.hasData) {
          this.applyPayload(resolved.data);
          this.$emit('loaded', { total: resolved.data.total ?? this.friends.length });
          return;
        }
        this.load(true);
      },
      async load(force) {
        if (this.pluginMissing) return;
        const hasData = this.hasAnyData;
        this.loading = !hasData;
        this.refreshing = force && hasData;
        if (force) this.error = '';

        try {
          const result = await loadFriends(this.botName, { force });
          this.applyPayload(result.data);
          if (result.rateLimited) this.$error(this.$t('bot-social-rate-limited'));
          else if (result.error && result.stale) this.error = result.error.message || String(result.error);
          else this.error = '';
          this.$emit('loaded', { total: result.data?.total ?? this.friends.length });
        } catch (err) {
          if (isPluginMissingError(err)) {
            this.$emit('plugin-missing');
            return;
          }
          if (err?.code === 'RATE_LIMITED') this.$error(this.$t('bot-social-rate-limited'));
          else if (!hasData) {
            this.error = err.message || String(err);
            this.applyPayload(null);
          } else this.error = err.message || String(err);
        } finally {
          this.loading = false;
          this.refreshing = false;
        }
      },
      refresh() {
        if (this.loading || this.refreshing || this.actionsLocked) return;
        this.load(true);
      },
      onProfileClick(friend, event) {
        if (!isValidSteamId64(friend.steamId)) {
          event.preventDefault();
          this.$error(this.$t('bot-social-friends-profile-invalid'));
        }
      },
      onAvatarError(steamId) {
        this.$set(this.brokenAvatars, steamId, true);
      },
      mutationSucceeded(entry) {
        if (!entry || typeof entry !== 'object') return false;
        const ok = entry.Success ?? entry.success;
        return ok === true;
      },
      firstMutationResult(payload) {
        if (!payload || typeof payload !== 'object') return null;
        const botResult = payload[this.botName]
          || payload[Object.keys(payload).find(k => k.toLowerCase() === String(this.botName || '').toLowerCase())]
          || payload[Object.keys(payload)[0]];
        if (!botResult) return null;
        if (Array.isArray(botResult)) return botResult[0] || null;
        const list = botResult.Results || botResult.results;
        return Array.isArray(list) ? (list[0] || null) : null;
      },
      async onAdd() {
        if (this.mutating || this.sendCooldownSec > 0) return;
        const target = normalizeFriendTarget(this.addTarget);
        if (!target) {
          this.$error(this.$t('bot-social-friends-send-invalid'));
          return;
        }
        this.mutating = true;
        try {
          const payload = await addFriends(this.botName, [target]);
          const first = this.firstMutationResult(payload);
          if (!this.mutationSucceeded(first)) {
            const detail = first?.Message || first?.message || this.$t('bot-social-friends-add-failed');
            this.$error(detail);
            return;
          }
          this.$success(this.$t('bot-social-friends-add-success'));
          this.addTarget = '';
          invalidateFriends(this.botName);
          await this.load(true);
          this.setPanelMode('sent');
        } catch (err) {
          if (isPluginMissingError(err)) this.$emit('plugin-missing');
          else this.$error(err.message || String(err));
        } finally {
          this.mutating = false;
          this.armSendCooldown();
        }
      },
      askAction(friend, mode) {
        if (this.actionsLocked || !friend) return;
        this.pendingAction = { friend, mode: mode || this.dangerActionMode };
      },
      async confirmAction() {
        const pending = this.pendingAction;
        if (!pending?.friend || this.actionsLocked) return;
        this.mutating = true;
        try {
          if (pending.mode === 'accept') {
            await addFriends(this.botName, [pending.friend.steamId]);
            this.$success(this.$t('bot-social-friends-accept-success'));
          } else {
            await removeFriends(this.botName, [pending.friend.steamId]);
            if (pending.mode === 'sent') this.$success(this.$t('bot-social-friends-cancel-request-success'));
            else if (pending.mode === 'received') this.$success(this.$t('bot-social-friends-decline-success'));
            else this.$success(this.$t('bot-social-friends-remove-success'));
          }
          this.pendingAction = null;
          invalidateFriends(this.botName);
          await this.load(true);
        } catch (err) {
          if (isPluginMissingError(err)) this.$emit('plugin-missing');
          else this.$error(err.message || String(err));
        } finally {
          this.mutating = false;
          this.armMutationCooldown();
        }
      },
    },
  };
</script>
