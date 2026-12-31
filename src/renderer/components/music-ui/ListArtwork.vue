<template>
  <span ref="target" class="lx-list-preview">
    <Artwork :src="cover" :file="file" />
    <slot :count="count" />
  </span>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from '@common/utils/vueTools'
import { getListMusics } from '@renderer/store/list/action'
import Artwork from './Artwork.vue'
import { localPath } from './localArtwork'

const props = defineProps<{ listId: string }>()
const target = ref<HTMLElement | null>(null)
const cover = ref<string>()
const file = ref<string>()
const count = ref<number>()
let visible = false
let dirty = true
let request = 0
async function refresh() {
  if (!dirty || !visible) return
  dirty = false
  const current = ++request
  try {
    const songs = await getListMusics(props.listId)
    if (current !== request) return
    count.value = songs.length
    const preview = songs.find(song => song.meta.picUrl) ?? songs[0]
    cover.value = preview?.meta.picUrl ?? undefined
    file.value = preview && localPath(preview)
  } catch (error) {
    console.warn(error)
  }
}
function invalidate(ids: string[]) {
  if (!ids.includes(props.listId)) return
  dirty = true
  void refresh()
}
const observer = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  if (visible) void refresh()
})
watch(() => props.listId, id => { invalidate([id]) })
onMounted(() => {
  if (target.value) observer.observe(target.value)
  window.app_event.on('myListUpdate', invalidate)
})
onBeforeUnmount(() => {
  request++
  observer.disconnect()
  window.app_event.off('myListUpdate', invalidate)
})
</script>

<style lang="less">
.lx-list-preview {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 14px;
  .lx-artwork { width: 42px; height: 42px; border-radius: 6px; }
  strong { flex: 1; min-width: 0; font-weight: 560; }
  small { color: var(--lx-faint); font-size: 12px; }
}
</style>
