<template>
  <img v-if="name === 'mark'" class="lx-icon" src="../../assets/images/icon.svg" alt="" aria-hidden="true" draggable="false">
  <svg v-else class="lx-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <template v-if="name === 'search'">
      <circle cx="10.4" cy="10.4" r="5.8" />
      <path d="m14.7 14.7 4.6 4.6" />
    </template>
    <template v-else-if="name === 'display'">
      <rect x="3.2" y="4" width="17.6" height="13" rx="2" />
      <path d="M8 20h8m-4-3v3" />
    </template>
    <template v-else-if="name === 'desktop'">
      <rect x="3.2" y="4" width="17.6" height="13" rx="2" />
      <path d="M8 20h8m-4-3v3m-5-6 3-3 2 2 3-4" />
    </template>
    <template v-else-if="name === 'key'">
      <circle cx="8" cy="15" r="4.3" />
      <path d="m11 12 8-8 2 2-1.7 1.7 1.2 1.2-2 2-1.2-1.2-3.4 3.4" />
    </template>
    <template v-else-if="name === 'sync'">
      <path d="M20 7v5h-5M4 17v-5h5M5.6 9A7 7 0 0 1 18 6l2 2m0 8a7 7 0 0 1-12.4 3L4 17" />
    </template>
    <template v-else-if="name === 'api'">
      <path d="m8 8-4 4 4 4m8-8 4 4-4 4m-2-11-4 14" />
    </template>
    <template v-else-if="name === 'network'">
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="5" cy="18" r="2.2" />
      <circle cx="19" cy="18" r="2.2" />
      <path d="m10.9 7-4.7 8.8m6.9-8.8 4.7 8.8M7.2 18h9.6" />
    </template>
    <template v-else-if="name === 'tune'">
      <path d="M4 7h9m4 0h3M4 17h3m4 0h9m-6-13v6m-6 4v6" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </template>
    <template v-else-if="name === 'backup'">
      <path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3" />
    </template>
    <template v-else-if="name === 'info'">
      <circle cx="12" cy="12" r="8.7" />
      <path d="M12 11v5m0-8h.01" />
    </template>
    <template v-else-if="name === 'playlist'">
      <path d="M4.6 6.2h14.6M4.6 10.7h10.1m-10.1 4.5h6m6.8 1.7V10.8l2.8 1" />
      <ellipse cx="15.45" cy="17.43" rx="2.1" ry="1.6" transform="rotate(-14 15.45 17.43)" />
    </template>
    <template v-else-if="name === 'chart'">
      <path d="M4.7 19.1h14.6m-12-4v-4.2m4.7 4.2V5m4.7 10.1V8.1" />
    </template>
    <template v-else-if="name === 'library'">
      <rect x="7.5" y="4.4" width="12.4" height="15.2" rx="2" />
      <path d="M4.15 7.4v9.2m10.4-2.1V9.1l2.15.7" />
      <ellipse cx="13.15" cy="14.94" rx="1.5" ry="1.17" transform="rotate(-12 13.15 14.94)" />
    </template>
    <template v-else-if="name === 'heart'">
      <path d="M12 19.6c-.23-.13-8-4.68-8-9.98a4.13 4.13 0 0 1 8-1.46 4.13 4.13 0 0 1 8 1.46c0 5.3-7.77 9.85-8 9.98Z" />
    </template>
    <template v-else-if="name === 'liked'">
      <path fill="currentColor" stroke="none" d="M12 20.55c-.22 0-.43-.06-.61-.17-2.7-1.61-8.63-5.67-8.63-10.86A5 5 0 0 1 12 6.76a5 5 0 0 1 9.24 2.76c0 5.19-5.93 9.25-8.63 10.86-.18.11-.4.17-.61.17Z" />
    </template>
    <template v-else-if="name === 'download'">
      <path d="M12 4.5v10.1m-3.6-3.5 3.6 3.6 3.6-3.6M5.2 15.4v2.8c0 1 .8 1.8 1.8 1.8h10c1 0 1.8-.8 1.8-1.8v-2.8" />
    </template>
    <template v-else-if="name === 'settings'">
      <path d="m10.25 4.3-.43 1.7a6.3 6.3 0 0 0-1.4.8l-1.68-.49-1.8 3.11 1.27 1.22a7 7 0 0 0 0 1.6l-1.27 1.22 1.8 3.11 1.68-.49a6.3 6.3 0 0 0 1.4.8l.43 1.7h3.5l.43-1.7a6.3 6.3 0 0 0 1.4-.8l1.68.49 1.8-3.11-1.27-1.22a7 7 0 0 0 0-1.6l1.27-1.22-1.8-3.11-1.68.49a6.3 6.3 0 0 0-1.4-.8l-.43-1.7Z" />
      <circle cx="12" cy="11.44" r="2.42" />
    </template>
    <template v-else-if="name === 'left'">
      <path d="m14.5 5.9-6.1 6.1 6.1 6.1" />
    </template>
    <template v-else-if="name === 'right'">
      <path d="m9.5 5.9 6.1 6.1-6.1 6.1" />
    </template>
    <template v-else-if="name === 'up'">
      <path d="m6.1 14.55 5.9-5.9 5.9 5.9" />
    </template>
    <template v-else-if="name === 'down'">
      <path d="m6.1 9.45 5.9 5.9 5.9-5.9" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="m6.6 6.6 10.8 10.8m0-10.8L6.6 17.4" />
    </template>
    <template v-else-if="name === 'moon'">
      <path d="M20.05 14.9A8.05 8.05 0 0 1 9.1 3.95 8.38 8.38 0 1 0 20.05 14.9Z" />
    </template>
    <template v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64 7 7m10 10 1.36 1.36m0-12.72L17 7M7 17l-1.36 1.36" />
    </template>
    <template v-else-if="name === 'play'">
      <path fill="currentColor" stroke="none" d="M6.6 4.75c0-1.02 1.12-1.65 1.98-1.11l11.67 7.26a1.3 1.3 0 0 1 0 2.2L8.58 20.36c-.86.54-1.98-.09-1.98-1.11Z" />
    </template>
    <template v-else-if="name === 'pause'">
      <rect fill="currentColor" stroke="none" x="6.35" y="4.35" width="4.25" height="15.3" rx="1.1" />
      <rect fill="currentColor" stroke="none" x="13.4" y="4.35" width="4.25" height="15.3" rx="1.1" />
    </template>
    <template v-else-if="name === 'prev'">
      <path fill="currentColor" stroke="none" d="M3.25 5.8c0-.76.62-1.38 1.38-1.38h.4c.76 0 1.37.62 1.37 1.38v5.5l11.97-6.78c.88-.5 1.98.14 1.98 1.15v12.66c0 1.01-1.1 1.65-1.98 1.15L6.4 12.7v5.5c0 .76-.61 1.38-1.37 1.38h-.4c-.76 0-1.38-.62-1.38-1.38Z" />
    </template>
    <template v-else-if="name === 'next'">
      <path fill="currentColor" stroke="none" transform="translate(24 0) scale(-1 1)" d="M3.25 5.8c0-.76.62-1.38 1.38-1.38h.4c.76 0 1.37.62 1.37 1.38v5.5l11.97-6.78c.88-.5 1.98.14 1.98 1.15v12.66c0 1.01-1.1 1.65-1.98 1.15L6.4 12.7v5.5c0 .76-.61 1.38-1.37 1.38h-.4c-.76 0-1.38-.62-1.38-1.38Z" />
    </template>
    <template v-else-if="name === 'shuffle'">
      <path d="M3.8 6.1h2c5.2 0 5.3 11.8 10.4 11.8h4m-3.25-3.25 3.25 3.25-3.25 3.25m0-18.3 3.25 3.25-3.25 3.25m3.25-3.25h-4c-1.65 0-2.9 1.37-3.93 3.06m-2.5 5.58C8.7 16.52 7.5 17.9 5.8 17.9h-2" />
    </template>
    <template v-else-if="name === 'repeat'">
      <path d="m16.1 3.1 3.1 3.1-3.1 3.1M4.4 10.7v-1.2a3.3 3.3 0 0 1 3.3-3.3h11.5M7.9 20.9l-3.1-3.1 3.1-3.1m11.7-1.4v1.2a3.3 3.3 0 0 1-3.3 3.3H4.8" />
    </template>
    <template v-else-if="name === 'volume'">
      <path d="M3.6 9.3h3.1l4.2-3.6v12.6l-4.2-3.6H3.6Zm10.9.3c1.2 1.2 1.2 3.6 0 4.8m2.3-7a6.4 6.4 0 0 1 0 9.2" />
    </template>
    <template v-else-if="name === 'mute'">
      <path d="M3.6 9.3h3.1l4.2-3.6v12.6l-4.2-3.6H3.6Zm11.2.75 4 3.9m0-3.9-4 3.9" />
    </template>
    <template v-else-if="name === 'typography'">
      <path d="M4 7V4h16v3M12 4v16m-4 0h8" />
    </template>
    <template v-else-if="name === 'lyrics'">
      <path d="M7 5.4h10a2.55 2.55 0 0 1 2.55 2.55v6.48A2.55 2.55 0 0 1 17 17h-5.75l-4.5 2.85v-2.9a2.5 2.5 0 0 1-2.3-2.52V7.95A2.55 2.55 0 0 1 7 5.4Z" />
      <path d="M9.9 9.2c-.68.55-1.04 1.16-1.04 1.98m1 .65h-1v-.97h1zm5.4-2.63c-.68.55-1.04 1.16-1.04 1.98m1 .65h-1v-.97h1z" />
    </template>
    <template v-else-if="name === 'queue'">
      <path d="M4.5 6.65h15m-15 5.4h15m-6.5 5.4h6.5" />
      <path fill="currentColor" stroke="none" d="M4.65 15.2c0-.45.49-.72.87-.49l3.96 2.3a.56.56 0 0 1 0 .98l-3.96 2.3a.58.58 0 0 1-.87-.49Z" />
    </template>
    <template v-else-if="name === 'more'">
      <g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.65" /><circle cx="12" cy="12" r="1.65" /><circle cx="19" cy="12" r="1.65" /></g>
    </template>
    <template v-else-if="name === 'clock'">
      <circle cx="12" cy="12" r="7.35" />
      <path d="M12 7.55v4.6l2.7 1.5" />
    </template>
    <template v-else-if="name === 'sort'">
      <path d="M5 6.8h14M5 12h10M5 17.2h6" />
    </template>
    <template v-else-if="name === 'remove'">
      <path d="M5.5 7.3h13m-9.3 0V5.1h5.6v2.2m2.45 0-.77 12H7.52l-.77-12m3.7 3.1v5.5m3.1-5.5v5.5" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5.6 12.6 4.2 4.1 8.6-9" />
    </template>
    <template v-else-if="name === 'wave'">
      <path d="M5.1 10.4v3.2m4.6-7.5v11.8m4.6-14.5v17.2m4.6-10.9v4.6" />
    </template>
    <template v-else-if="name === 'plus'">
      <path d="M12 5.3v13.4m-6.7-6.7h13.4" />
    </template>
    <template v-else-if="name === 'minus'">
      <path d="M5.6 12h12.8" />
    </template>
    <template v-else-if="name === 'expand'">
      <path d="M9 5.3H5.3V9m9.7-3.7h3.7V9M5.3 15v3.7H9m9.7-3.7v3.7H15" />
    </template>
    <template v-else-if="name === 'collapse'">
      <path d="M5.3 9H9V5.3M15 5.3V9h3.7M9 18.7V15H5.3m9.7 3.7V15h3.7" />
    </template>
    <template v-else-if="name === 'speaker'">
      <path d="M4 6.2h16v10.5H4zm5.2 13.1h5.6m-2.8-2.6v2.6M7.6 11h8.8m-6.4 2.7h4" />
    </template>
    <template v-else-if="name === 'repeatOne'">
      <path d="m16.1 3.1 3.1 3.1-3.1 3.1M4.4 10.7V9.5a3.3 3.3 0 0 1 3.3-3.3h11.5M7.9 20.9l-3.1-3.1 3.1-3.1m11.7-1.4v1.2a3.3 3.3 0 0 1-3.3 3.3H4.8m6-7.2 1.2-1v4.6" />
    </template>
    <template v-else-if="name === 'order'">
      <path d="M5 7h14M5 12h14m-14 5h8" />
    </template>
    <template v-else-if="name === 'comment'">
      <path d="M7.6 5.4h8.8A3.6 3.6 0 0 1 20 9v4.5a3.6 3.6 0 0 1-3.6 3.6H12l-5.05 2.73v-2.75A3.6 3.6 0 0 1 4 13.5V9a3.6 3.6 0 0 1 3.6-3.6Zm.6 4.8h7.6m-7.6 3.3h5.3" />
    </template>
    <template v-else-if="name === 'location'">
      <circle cx="12" cy="12" r="6.4" />
      <circle cx="12" cy="12" r="2.4" />
      <path d="M12 3.7v1.9m0 12.8v1.9M3.7 12h1.9m12.8 0h1.9" />
    </template>
    <template v-else-if="name === 'folder'">
      <path d="M3 19V5a1 1 0 0 1 1-1h5l2 3h8a1 1 0 0 1 1 1v3M3 19l3-8h16l-3 9H4z" />
    </template>
    <template v-else-if="name === 'book'">
      <path d="M2 4h6q4 0 4 4 0-4 4-4h6v15h-6q-4 0-4 2-1-2-4-2H2zM12 8v13" />
    </template>
    <template v-else-if="name === 'external'">
      <path d="M6 18 18 6M7 6h11v11" />
    </template>
    <template v-else-if="name === 'link'">
      <path d="M9.5 14.5l5-5m-.9-2.1 1.9-1.9a3.2 3.2 0 1 1 4.5 4.5l-3 3m-6.6 3.6-1.9 1.9A3.2 3.2 0 0 1 4 14l3-3" />
    </template>
    <template v-else-if="name === 'copy'">
      <rect x="8" y="8" width="11" height="11" rx="1.8" />
      <path d="M16 5.2H6.8A1.6 1.6 0 0 0 5.2 6.8V16" />
    </template>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ name: string }>()
</script>
