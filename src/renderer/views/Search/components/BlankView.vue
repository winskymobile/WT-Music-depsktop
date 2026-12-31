<template>
  <button v-if="visible" type="button" class="lx-search-empty" @click="focusSearch">
    <Icon name="search" />
    <strong>{{ $t('lx_ui_search_placeholder') }}</strong>
    <span>{{ $t('lx_ui_search_prompt') }}</span>
  </button>
</template>

<script setup>
import Icon from '@renderer/components/music-ui/Icon.vue'

defineProps({ visible: Boolean })
const focusSearch = () => { document.querySelector('.lx-sidebar-search input')?.focus() }
</script>

<style lang="less">
.lx-search-empty {
  position: absolute;
  inset: 0 0 15%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 0;
  background: none;
  color: var(--lx-faint);
  cursor: text;
  font-size: 13px;
  strong { color: var(--lx-text); font-size: 18px; font-weight: 650; }
  .lx-icon { width: 39px; height: 39px; opacity: .56; }
}
</style>
