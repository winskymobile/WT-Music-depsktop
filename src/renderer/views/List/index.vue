<template>
  <div id="my-list" :class="$style.container">
    <div class="lx-library-layout">
      <MyList ref="myList" :list-id="listId" @show-menu="$refs.musicList?.handleMenuClick()" />
      <MusicList v-if="listId" ref="musicList" :list-id="listId" @show-menu="$refs.myList.handleMenuClick()" />
    </div>
  </div>
</template>

<script>
import MyList from './MyList/index.vue'
import MusicList from './MusicList/index.vue'

export default {
  name: 'List',
  components: {
    MyList,
    MusicList,
  },
  beforeRouteUpdate(to, from) {
    if (to.query.id !== from.query.id) this.$refs.musicList?.saveListPosition()
    if (!to.query.updated && to.query.scrollIndex != null && from.query.id === to.query.id) {
      this.$refs.musicList?.handleRestoreScroll(to.query.scrollIndex, true)
      return { path: '/list', query: { id: to.query.id, updated: true } }
    }
  },
  beforeRouteLeave() {
    this.$refs.musicList?.saveListPosition()
  },
  props: {
    listId: { type: String, required: true },
  },
  watch: {
    '$route.query.create'() { this.openNewList() },
  },
  mounted() { this.openNewList() },
  methods: {
    openNewList() {
      if (!this.$route.query.create) return
      this.$refs.myList.isShowNewList = true
      void this.$router.replace({ name: 'List' })
    },
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}

</style>

<style lang="less">
.lx-library-layout {
  display: flex;
  flex: 1;
  min-height: 0;
  gap: 12px;
  min-width: 0;
}
</style>
