<template>
  <div :class="$style.failure">
    <p role="status">{{ $t('lx_ui_search_failed') }}</p>
    <button type="button" class="lx-action" @click="$emit('retry')">{{ $t('lx_ui_retry') }}</button>
  </div>
</template>

<script setup>
defineEmits(['retry'])
</script>

<style module>
.failure {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  height: 100%;
  color: var(--lx-muted);
  font-size: 14px;
}
</style>
