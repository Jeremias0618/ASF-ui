import Vue from 'vue';

const asfCategories = [
  { name: Vue.i18n.translate('basic'), fields: ['SteamOwnerID'] },
  { name: Vue.i18n.translate('trade'), fields: ['MaxTradeHoldDuration', 'FilterBadBots', 'LicenseID'] },
  { name: Vue.i18n.translate('customization'), fields: ['AutoRestart', 'Blacklist', 'CommandPrefix', 'CurrentCulture', 'SteamMessagePrefix'] },
  { name: Vue.i18n.translate('remote-access'), fields: ['Headless', 'IPC', 'IPCPassword', 'IPCPasswordFormat'] },
  { name: Vue.i18n.translate('connection'), fields: ['ConnectionTimeout', 'SteamProtocols', 'WebProxy', 'WebProxyPassword', 'WebProxyUsername'] },
  { name: Vue.i18n.translate('farming'), fields: ['FarmingDelay', 'IdleFarmingPeriod', 'MaxFarmingTime', 'MinFarmingDelayAfterBlock', 'ShutdownIfPossible'] },
  { name: Vue.i18n.translate('performance'), fields: ['OptimizationMode', 'ConfirmationsLimiterDelay', 'GiftsLimiterDelay', 'InventoryLimiterDelay', 'LoginLimiterDelay', 'WebLimiterDelay'] },
  { name: Vue.i18n.translate('updates'), fields: ['UpdateChannel', 'UpdatePeriod'] },
  { name: Vue.i18n.translate('plugins'), fields: ['PluginsUpdateMode', 'PluginsUpdateList'] },
  { name: Vue.i18n.translate('advanced'), fields: ['Debug', 'DefaultBot'] },
];

const asfConfigCategories = [
  { id: 'general', nameKey: 'asf-config-cat-general', fields: ['SteamOwnerID', 'AutoRestart', 'CurrentCulture', 'CommandPrefix', 'Headless', 'SteamMessagePrefix'] },
  { id: 'security', nameKey: 'asf-config-cat-security', fields: ['IPC', 'IPCPassword', 'IPCPasswordFormat'] },
  { id: 'farming', nameKey: 'asf-config-cat-farming', fields: ['FarmingDelay', 'IdleFarmingPeriod', 'MaxFarmingTime', 'MinFarmingDelayAfterBlock', 'ShutdownIfPossible'] },
  { id: 'trade', nameKey: 'asf-config-cat-trade', fields: ['MaxTradeHoldDuration', 'FilterBadBots', 'LicenseID'] },
  { id: 'network', nameKey: 'asf-config-cat-network', fields: ['ConnectionTimeout', 'SteamProtocols', 'WebProxy', 'WebProxyPassword', 'WebProxyUsername'] },
  { id: 'performance', nameKey: 'asf-config-cat-performance', fields: ['OptimizationMode', 'ConfirmationsLimiterDelay', 'GiftsLimiterDelay', 'InventoryLimiterDelay', 'LoginLimiterDelay', 'WebLimiterDelay'] },
  { id: 'updates', nameKey: 'asf-config-cat-updates', fields: ['UpdateChannel', 'UpdatePeriod'] },
  { id: 'plugins', nameKey: 'asf-config-cat-plugins', fields: ['PluginsUpdateMode', 'PluginsUpdateList'] },
  { id: 'advanced', nameKey: 'asf-config-cat-advanced', fields: ['Debug', 'DefaultBot', 'Blacklist'] },
];

const ASF_BASIC_FIELDS = [
  'SteamOwnerID', 'AutoRestart', 'CurrentCulture', 'CommandPrefix', 'Headless',
  'IPC', 'IPCPassword', 'MaxTradeHoldDuration', 'FilterBadBots',
  'FarmingDelay', 'ConnectionTimeout', 'UpdateChannel', 'UpdatePeriod',
];

const ASF_SENSITIVE_FIELDS = ['IPC', 'IPCPassword', 'IPCPasswordFormat', 'Headless', 'SteamOwnerID'];
const ASF_SECRET_FIELDS = ['IPCPassword', 'WebProxyPassword', 'LicenseID'];

const botCategories = [
  { name: Vue.i18n.translate('basic'), fields: ['Name', 'SteamLogin', 'SteamPassword', 'Enabled', 'OnlineStatus', 'BotBehaviour'] },
  { name: Vue.i18n.translate('security'), fields: ['PasswordFormat', 'UseLoginKeys'] },
  { name: Vue.i18n.translate('access'), fields: ['SteamUserPermissions', 'SteamParentalCode'] },
  { name: Vue.i18n.translate('connection'), fields: ['WebProxy', 'WebProxyUsername', 'WebProxyPassword'] },
  { name: Vue.i18n.translate('trade'), fields: ['SteamTradeToken', 'AcceptGifts', 'TradeCheckPeriod', 'SendTradePeriod', 'CompleteTypesToSend', 'TradingPreferences', 'LootableTypes', 'TransferableTypes', 'MatchableTypes'] },
  { name: Vue.i18n.translate('farming'), fields: ['FarmingPreferences', 'FarmingOrders'] },
  { name: Vue.i18n.translate('customization'), fields: ['RemoteCommunication', 'SteamMasterClanID', 'UserInterfaceMode', 'GamingDeviceType', 'MachineName', 'OnlinePreferences', 'OnlineFlags', 'RedeemingPreferences', 'GamesPlayedWhileIdle', 'CustomGamePlayedWhileFarming', 'CustomGamePlayedWhileIdle'] },
  { name: Vue.i18n.translate('performance'), fields: ['HoursUntilCardDrops'] },
];

const newBotCategories = [
  { name: Vue.i18n.translate('basic'), fields: ['Name', 'SteamLogin', 'SteamPassword'] },
];

const uiCategories = [
  { name: Vue.i18n.translate('general'), fields: [Vue.i18n.translate('default-page'), Vue.i18n.translate('notification-position'), Vue.i18n.translate('notify-release'), Vue.i18n.translate('display-categories'), Vue.i18n.translate('tooltip-delay')] },
  { name: Vue.i18n.translate('bots'), fields: [Vue.i18n.translate('bot-nicknames'), Vue.i18n.translate('bot-game-name'), Vue.i18n.translate('bot-order-numeric'), Vue.i18n.translate('bot-order-disabled'), Vue.i18n.translate('bot-fav-buttons')] },
  { name: Vue.i18n.translate('commands'), fields: [Vue.i18n.translate('timestamps')] },
  { name: Vue.i18n.translate('log'), fields: [Vue.i18n.translate('log-previous-amount'), Vue.i18n.translate('log-information'), Vue.i18n.translate('log-timestamp')] },
];

export {
  asfCategories,
  asfConfigCategories,
  ASF_BASIC_FIELDS,
  ASF_SENSITIVE_FIELDS,
  ASF_SECRET_FIELDS,
  botCategories,
  newBotCategories,
  uiCategories,
};
