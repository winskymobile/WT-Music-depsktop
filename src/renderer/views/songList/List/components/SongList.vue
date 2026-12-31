<template>
  <div :class="$style.container">
    <div v-show="!props.listInfo.noItemLabel" ref="dom_list_ref" :class="$style.listContent" class="scroll">
      <ul class="lx-card-grid">
        <li v-for="item in props.listInfo.list" :key="item.id">
          <button type="button" class="lx-cover-card" :title="item.name" @click="toDetail(item)">
            <Artwork :src="item.img" />
            <strong class="lx-ellipsize">{{ item.name }}</strong>
            <small class="lx-ellipsize">
              <template v-if="item.total">{{ $t('lx_ui_count', { count: item.total }) }}</template>
              <template v-else>{{ item.author }}</template>
            </small>
            <small v-if="item.author && item.total" class="lx-ellipsize">{{ item.author }}</small>
            <small v-if="item.time || item.play_count || visibleSource" class="lx-card-details">
              <span v-if="item.time">{{ item.time }}</span>
              <span v-if="item.play_count" :title="item.play_count"><Icon name="play" />{{ item.play_count }}</span>
              <span v-if="visibleSource">{{ item.source }}</span>
            </small>
          </button>
        </li>
      </ul>
      <div :class="$style.pagination">
        <material-pagination :count="props.listInfo.total" :limit="props.listInfo.limit" :page="props.listInfo.page" @btn-click="togglePage" />
      </div>
    </div>
    <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
      <div v-show="props.listInfo.noItemLabel" :class="$style.noitem">
        <p v-text="props.listInfo.noItemLabel" />
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from '@common/utils/vueTools'
import Artwork from '@renderer/components/music-ui/Artwork.vue'
import Icon from '@renderer/components/music-ui/Icon.vue'
import type { ListInfo, ListInfoItem } from '@renderer/store/songList/state'
import { useRoute, useRouter } from '@common/utils/vueRouter'


const props = withDefaults(defineProps<{
  listInfo: ListInfo
  visibleSource?: boolean
}>(), {
  visibleSource: false,
})

const router = useRouter()
const route = useRoute()

const dom_list_ref = ref<HTMLElement | null>(null)

const emit = defineEmits(['toggle-page'])


const togglePage = (page: number) => {
  emit('toggle-page', page)
}

const toDetail = (info: ListInfoItem) => {
  void router.push({
    path: '/songList/detail',
    query: {
      source: info.source,
      id: info.id,
      picUrl: info.img,
      fromName: route.name as string,
    },
  })
}

defineExpose({
  scrollTo(top: number) {
    dom_list_ref.value?.scrollTo({
      top,
      // behavior: 'smooth',
    })
  },
  getScrollTop() {
    return dom_list_ref.value?.scrollTop ?? 0
  },
})


</script>


<style lang="less" module>
.container { min-height: 0; flex: 1; position: relative; }
.listContent { height: 100%; overflow: auto; padding: 4px 0 22px; scrollbar-gutter: stable; }
.pagination { text-align: center; padding-block: 22px 9px; }
.noitem { color: var(--lx-muted); font-size: 14px; padding: 22px 2px; }
</style>

<style lang="less">
.lx-cover-card .lx-card-details {
  display: flex;
  align-items: center;
  gap: 9px;
  span { display: inline-flex; align-items: center; gap: 3px; }
  .lx-icon { width: 12px; height: 12px; }
}
</style>
