<template>
  <span ref="element" class="lx-artwork">
    <img v-if="image && !failed" :key="image" :src="image" alt="" decoding="async" @load="finish" @error="fail">
    <Icon v-else name="mark" />
  </span>
</template>

<script setup lang="ts">
import { ref, watch } from '@common/utils/vueTools'
import Icon from './Icon.vue'
import { requestImage } from './imageSlots'
import { readArtwork } from './localArtwork'

const props = defineProps<{ src?: string, file?: string }>()
const element = ref<HTMLElement | null>(null)
const image = ref('')
const failed = ref(false)
let release: (() => void) | undefined
function finish() { release?.() }
function fail() {
  failed.value = true
  finish()
}
watch([element, () => props.file, () => props.src], ([el, file, src], _, onCleanup) => {
  image.value = ''
  failed.value = false
  release = undefined
  if (!el || (!file && !src)) return
  let active = true
  const observer = new IntersectionObserver(([entry]) => {
    if (!active || !entry.isIntersecting) return
    observer.disconnect()
    if (src) {
      if (/^https?:/i.test(src)) {
        release = requestImage(() => { image.value = src })
      } else image.value = src
    } else if (file) {
      void readArtwork(file, () => active).then(url => {
        if (active) image.value = url
      })
    }
  }, { rootMargin: '80px' })
  observer.observe(el)
  onCleanup(() => {
    active = false
    observer.disconnect()
    release?.()
  })
})
</script>

<style>
@keyframes lx-art-appear { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: no-preference) {
  .lx-artwork > img:not(.lx-icon) { animation: lx-art-appear 140ms ease-out; }
}
</style>
