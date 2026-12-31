<template>
  <div class="lx-track-info">
    <Artwork :src="cover || undefined" :file="file" class="lx-track-art" />
    <span class="lx-track-text">
      <strong class="select lx-ellipsize" :title="name">{{ name }}</strong>
      <small v-if="artist" class="select lx-ellipsize" :title="artist">{{ artist }}</small>
    </span>
    <slot />
  </div>
</template>

<script setup lang="ts">
import Artwork from './Artwork.vue'
defineProps<{ name: string, artist?: string, cover?: string | null, file?: string }>()
</script>

<style lang="less">
.lx-track-info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
  text-align: start;
  .lx-track-art {
    width: 32px;
    height: 32px;
    border-radius: 4px;
    .lx-icon { width: 16px; height: 16px; }
  }
}
.lx-track-text {
  min-width: 0;
  strong, small { display: block; }
  strong { font-size: 13px; font-weight: 650; line-height: 1.35; }
  small { font-size: 11.5px; color: var(--lx-muted); line-height: 1.4; }
}
</style>
