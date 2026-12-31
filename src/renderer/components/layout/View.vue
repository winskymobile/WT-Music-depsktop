<template>
  <main class="lx-view" :class="{ 'lx-history-back': direction < 0 }">
    <router-view v-if="pageRoute" v-slot="{ Component, route }" :route="pageRoute">
      <Transition name="lx-route" @before-enter="activateRoute" @before-leave="deactivateRoute">
        <component
          :is="Component" :key="route.name"
          class="lx-route-page view-container" :class="{ 'lx-edge-to-edge': edgeToEdge.has(route.name) }"
        />
      </Transition>
    </router-view>
  </main>
</template>

<script setup>
import { shallowRef, watch } from '@common/utils/vueTools'
import { useRouter } from '@common/utils/vueRouter'

// Retain the current view and its scroll position under the settings sheet.
const pageRoute = shallowRef(null)
watch(useRouter().currentRoute, route => {
  if (route.name !== 'Setting') pageRoute.value = route
}, { immediate: true })

defineProps({ direction: { type: Number, default: 1 } })
const edgeToEdge = new Set(['SongListDetail', 'SongList'])

function activateRoute(element) {
  element.inert = false
  element.removeAttribute('aria-hidden')
}
function deactivateRoute(element) {
  element.inert = true
  element.setAttribute('aria-hidden', 'true')
}
</script>

<style lang="less">
.lx-view {
  z-index: 1;
  overflow: hidden;
  --lx-enter-shift: 14px;
  --lx-leave-shift: -10px;
}
.lx-history-back {
  --lx-enter-shift: -14px;
  --lx-leave-shift: 10px;
}
.lx-view > .lx-route-page {
  position: absolute !important;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  &:not(.lx-edge-to-edge) {
    padding: calc(var(--lx-tool-height) + 14px) var(--lx-content-inset) calc(var(--lx-player-height) + 12px);
  }
}
.lx-route-enter-active {
  transition: opacity 205ms var(--lx-ease), transform 205ms var(--lx-ease);
}
.lx-route-leave-active {
  transition: opacity 150ms var(--lx-ease), transform 150ms var(--lx-ease);
  pointer-events: none;
}
.lx-route-enter-from { opacity: .38; transform: translateX(var(--lx-enter-shift)); }
.lx-route-leave-to { opacity: 0; transform: translateX(var(--lx-leave-shift)); }

@media (max-height: 640px), (max-width: 925px) {
  .lx-view > .lx-route-page:not(.lx-edge-to-edge) { padding-top: calc(var(--lx-tool-height) + 10px); }
}
</style>
