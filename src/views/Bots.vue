<template>
  <main class="bots-overview home2-page-body">
    <AsfFarmingInfo></AsfFarmingInfo>
    <AsfBots></AsfBots>
    <AsfBotsFilter></AsfBotsFilter>
  </main>
</template>

<script>
  import AsfFarmingInfo from '../components/ASF/FarmingInfo.vue';
  import AsfBots from '../components/ASF/Bots.vue';
  import AsfBotsFilter from '../components/ASF/BotsFilter.vue';
  import '../style/bots-overview.scss';

  export default {
    name: 'BotsOverview',
    metaInfo() {
      return {
        title: this.$t('bots'),
      };
    },
    components: { AsfBots, AsfFarmingInfo, AsfBotsFilter },
  };
</script>

<style lang="scss">
  .bots-overview {
    display: grid;
    grid-gap: 1rem;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: min-content min-content;
    min-width: 0;
    width: 100%;
  }

  .home2-page-body {
    margin: 0;
    min-width: 0;
  }
</style>
