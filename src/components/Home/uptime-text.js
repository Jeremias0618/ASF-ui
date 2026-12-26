function compactDuration(raw) {
  if (!raw) return '';
  const parts = String(raw).trim().split(/\s+/);
  // humanizer outputs pairs like "1 h 12 m 36 s" -> keep the two largest units for KPI readability.
  if (parts.length >= 6) return parts.slice(0, 4).join(' ');
  return raw;
}

export default {
  name: 'HomeUptimeText',
  props: {
    compact: {
      type: Boolean,
      default: false,
    },
    ipcState: {
      type: String,
      default: 'connected',
    },
  },
  computed: {
    startTime() {
      return this.$store.getters['asf/startTime'];
    },
    uptime() {
      return this.$store.getters['asf/uptime'];
    },
    hasUptime() {
      return Boolean(this.startTime && this.$store.getters['asf/version']);
    },
    fullText() {
      if (!this.hasUptime) {
        return this.ipcState === 'loading'
          ? this.$t('home-state-loading')
          : this.$t('home-state-unavailable');
      }
      return this.uptime || this.$t('home-state-unavailable');
    },
    displayText() {
      if (!this.hasUptime || !this.compact) return this.fullText;
      return compactDuration(this.fullText);
    },
  },
  render(h) {
    return h(
      'span',
      {
        class: 'home2-uptime-text',
        attrs: this.hasUptime ? { title: this.fullText } : {},
      },
      this.displayText,
    );
  },
};
