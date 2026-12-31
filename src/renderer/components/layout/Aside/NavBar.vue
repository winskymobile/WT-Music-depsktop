<template>
  <nav class="lx-side-nav scroll" :aria-label="$t('lx_ui_navigation')">
    <div class="lx-nav-group">
      <div class="lx-nav-label">{{ $t('lx_ui_music') }}</div>
      <router-link v-for="item in musicLinks" :key="item.name" :to="item.to" :class="{ 'lx-nav-active': route.meta.name === item.name }">
        <Icon :name="item.icon" /><span>{{ $t(item.label) }}</span>
      </router-link>
    </div>
    <div class="lx-nav-group">
      <div class="lx-nav-label">{{ $t('lx_ui_library') }}</div>
      <router-link
        to="/list" :class="{ 'lx-nav-active': activeList === null }"
        :aria-current-value="activeList === null ? 'page' : 'false'"
      >
        <Icon name="library" /><span>{{ $t('my_list') }}</span>
      </router-link>
      <router-link
        :to="{ name: 'List', query: { id: loveList.id } }" :class="{ 'lx-nav-active': activeList === loveList.id }"
        :aria-current-value="activeList === loveList.id ? 'page' : 'false'"
      >
        <Icon name="heart" /><span>{{ $t('lx_ui_favorites') }}</span>
      </router-link>
      <router-link v-if="appSetting['download.enable']" to="/download" :class="{ 'lx-nav-active': route.name === 'Download' }">
        <Icon name="download" /><span>{{ $t('download') }}</span>
      </router-link>
    </div>
    <div class="lx-nav-group">
      <div class="lx-nav-label lx-playlists-heading">
        {{ $t('lx_ui_playlists') }}
        <button type="button" class="lx-icon-button" :aria-label="$t('lists__new_list_btn')" :title="$t('lists__new_list_btn')" @click="$router.push({ name: 'List', query: { create: '1' } })">
          <Icon name="plus" />
        </button>
      </div>
      <router-link
        v-for="list in userLists" :key="list.id" :to="{ name: 'List', query: { id: list.id } }"
        :class="{ 'lx-nav-active': activeList === list.id }"
        :aria-current-value="activeList === list.id ? 'page' : 'false'" :title="list.name"
      >
        <ListArtwork :list-id="list.id" /><span>{{ list.name }}</span>
      </router-link>
    </div>
  </nav>
  <div class="lx-nav-group lx-side-footer">
    <router-link to="/setting" :class="{ 'lx-nav-active': route.name === 'Setting' }">
      <Icon name="settings" /><span>{{ $t('setting') }}</span>
    </router-link>
  </div>
</template>

<script setup>
import { computed } from '@common/utils/vueTools'
import { useRoute } from '@common/utils/vueRouter'
import { loveList, userLists } from '@renderer/store/list/state'
import { appSetting } from '@renderer/store/setting'
import ListArtwork from '../../music-ui/ListArtwork.vue'
import Icon from '../../music-ui/Icon.vue'

const route = useRoute()
const activeList = computed(() => {
  if (route.name !== 'List') return undefined
  const id = route.query.id
  return id === loveList.id || userLists.some(list => list.id === id) ? id : null
})
const musicLinks = [
  { to: '/search', icon: 'search', label: 'search', name: 'Search' },
  { to: '/songList/list', icon: 'playlist', label: 'song_list', name: 'SongList' },
  { to: '/leaderboard', icon: 'chart', label: 'leaderboard', name: 'Leaderboard' },
]
</script>

<style lang="less">
.lx-side-nav {
  min-height: 0;
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
}
.lx-desktop .lx-sidebar .lx-side-nav {
  &::-webkit-scrollbar { width: 6px; }
}
.lx-nav-group {
  margin: 0 0 14px;
  a {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    min-height: 36px;
    margin-block: 2px;
    border-radius: 7px;
    color: var(--lx-text);
    line-height: 1.45;
    text-decoration: none;
    font-size: 13px;
    font-weight: 510;
    &:hover { background: var(--lx-hover); }
    &.lx-nav-active { background: var(--lx-selected); color: var(--lx-accent); font-weight: 650; }
    span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  }
  .lx-icon { width: 19px; height: 19px; color: var(--lx-accent); }
}
.lx-nav-label {
  margin: 0 0 5px 10px;
  color: var(--lx-faint);
  font-size: 11px;
  font-weight: 650;
}
.lx-side-footer {
  border-top: 1px solid var(--lx-line);
  margin: 0;
  padding: 9px 0 11px;
}
@media (max-height: 640px), (max-width: 925px) {
  .lx-side-footer { padding: 4px 0; }
  .lx-nav-group:not(.lx-side-footer) { margin-bottom: 9px; }
  .lx-nav-label { margin-bottom: 3px; }
  .lx-nav-group a { min-height: 27px; padding-block: 4px; }
}
.lx-playlists-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  .lx-icon-button { width: 30px; height: 22px; }
  .lx-icon { width: 16px; height: 16px; color: var(--lx-faint); }
}
.lx-sidebar .lx-list-preview {
  flex: none;
  .lx-artwork { width: 22px; height: 22px; border-radius: 5px; background: var(--lx-hover); }
  .lx-icon { width: 14px; height: 14px; }
}

</style>
