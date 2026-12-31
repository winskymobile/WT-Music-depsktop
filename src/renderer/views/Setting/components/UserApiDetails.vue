<template>
  <span class="originCover" :class="{ rose: emoji === '🌷', sand: emoji === '🌾' }" aria-hidden="true">
    <template v-if="emoji">{{ emoji }}</template>
    <Icon v-else name="wave" />
  </span>
  <div class="originText" :title="[source.name, details, source.description].filter(Boolean).join('\n')">
    <div class="originTitle">
      <strong>{{ name }}</strong>
      <span v-if="active" class="originCurrent"><i />{{ $t('user_api__active') }}</span>
    </div>
    <div v-if="details" class="originMeta">{{ details }}</div>
    <div v-if="source.description" class="originMeta">{{ source.description }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Icon from '@renderer/components/music-ui/Icon.vue'

const props = defineProps({ source: { type: Object, required: true }, active: Boolean })
const emoji = computed(() => props.source.name.match(/\p{Extended_Pictographic}\uFE0F?$/u)?.[0])
const name = computed(() => props.source.name.slice(0, emoji.value ? -emoji.value.length : undefined).trim() || props.source.name)
const details = computed(() => {
  const { version, author } = props.source
  return [/^\d/.test(version) ? 'v' + version : version, author].filter(Boolean).join('  ·  ')
})
</script>
