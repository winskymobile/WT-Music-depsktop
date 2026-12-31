<template>
  <div class="lx-settings-page" role="dialog" aria-modal="true" :aria-label="$t('setting')">
    <header class="lx-settings-header">
      <strong>{{ $t('setting') }}</strong>
      <label class="lx-settings-search">
        <Icon name="search" />
        <input v-model="searchText" type="search" :placeholder="$t('lx_ui_settings_search')" :aria-label="$t('lx_ui_settings_search')" autocomplete="off" @keydown.esc="clearSearch">
      </label>
      <button type="button" class="lx-icon-button" :aria-label="$t('close')" :title="$t('close')" @click="$emit('dismiss')"><Icon name="close" /></button>
    </header>
    <aside class="lx-settings-rail">
      <nav class="lx-settings-nav scroll" aria-label="设置分类">
        <div v-for="group in categoryGroups" :key="group.id" class="lx-settings-nav-group">
          <button
            v-for="item in group.items" :key="item.id" type="button" class="lx-settings-nav-item"
            :class="{ 'is-active': activeComponentName === item.id && !isSearching }"
            :aria-current="activeComponentName === item.id && !isSearching ? 'page' : undefined"
            @click="selectCategory(item.id)"
          >
            <Icon :name="item.icon" />
            <span>{{ $t(item.title) }}</span>
          </button>
        </div>
      </nav>
    </aside>

    <main ref="contentRef" class="lx-settings-content scroll" :aria-live="isSearching ? 'polite' : 'off'">
      <div class="lx-settings-content-inner">
        <template v-if="isSearchMode">
          <header class="lx-settings-page-heading">
            <div>
              <h1>{{ $t('lx_ui_settings_search_results') }}</h1>
              <p v-if="searchResults.length">{{ $t('lx_ui_settings_results_count', { count: resultCount, query: searchText }) }}</p>
              <p v-else>{{ $t('lx_ui_settings_no_results', { query: searchText }) }}</p>
            </div>
            <span v-if="resultCount" class="lx-settings-result-count">{{ resultCount }} {{ $t('lx_ui_settings_items') }}</span>
          </header>
          <div v-if="searchResults.length" class="lx-settings-search-results">
            <section v-for="group in searchResults" :key="group.category.id" class="lx-settings-search-group">
              <h2>{{ $t(group.category.title) }}</h2>
              <button
                v-for="result in group.results" :key="result.id" type="button" class="lx-settings-search-result"
                @click="openSearchResult(group.category.id, result.anchor)"
              >
                <span><strong>{{ result.title }}</strong><small>{{ result.description }}</small></span>
                <Icon name="right" />
              </button>
            </section>
          </div>
          <div v-else class="lx-settings-empty">
            <Icon name="search" />
            <strong>{{ $t('lx_ui_settings_empty_title') }}</strong>
            <span>{{ $t('lx_ui_settings_empty_desc') }}</span>
          </div>
        </template>
        <template v-else>
          <header class="lx-settings-page-heading">
            <div>
              <h1>{{ activeTitle }}</h1>
            </div>
          </header>
          <div class="lx-settings-body">
            <dl>
              <div class="lx-settings-category-content">
                <KeepAlive :max="16">
                  <component :is="activeSettingComponent" :key="activeComponentName" />
                </KeepAlive>
              </div>
            </dl>
          </div>
        </template>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from '@common/utils/vueTools'
import { useI18n } from '@renderer/plugins/i18n'
import { useRoute } from '@common/utils/vueRouter'
import { appSetting } from '@renderer/store/setting'

import Icon from '@renderer/components/music-ui/Icon.vue'
import SettingBasic from './components/SettingBasic.vue'
import SettingPlay from './components/SettingPlay.vue'
import SettingPlayDetail from './components/SettingPlayDetail.vue'
import SettingDesktopLyric from './components/SettingDesktopLyric.vue'
import SettingSearch from './components/SettingSearch.vue'
import SettingList from './components/SettingList.vue'
import SettingDownload from './components/SettingDownload.vue'
import SettingSync from './components/SettingSync/index.vue'
import SettingOpenAPI from './components/SettingOpenAPI.vue'
import SettingHotKey from './components/SettingHotKey.vue'
import SettingNetwork from './components/SettingNetwork.vue'
import SettingOdc from './components/SettingOdc.vue'
import SettingBackup from './components/SettingBackup.vue'
import SettingOther from './components/SettingOther.vue'
import SettingUpdate from './components/SettingUpdate.vue'
import SettingAbout from './components/SettingAbout.vue'

const settingComponents = {
  SettingBasic,
  SettingPlay,
  SettingPlayDetail,
  SettingDesktopLyric,
  SettingSearch,
  SettingList,
  SettingDownload,
  SettingSync,
  SettingOpenAPI,
  SettingHotKey,
  SettingNetwork,
  SettingOdc,
  SettingBackup,
  SettingOther,
  SettingUpdate,
  SettingAbout,
}

defineOptions({
  name: 'Setting',
})

defineEmits(['dismiss'])
const route = useRoute()
const t = useI18n()
const translate = (key: string) => t(key as keyof typeof window.i18n.message)
const contentRef = ref<HTMLElement | null>(null)
const searchText = ref('')
const categoryGroups = computed(() => [
  {
    id: 'personalization',
    label: 'lx_ui_settings_group_personalization',
    items: [
      { id: 'SettingBasic', title: 'setting__basic', icon: 'display', count: 15, description: 'lx_ui_settings_desc_basic', searchPrefixes: ['setting__basic_'] },
      { id: 'SettingPlay', title: 'setting__play', icon: 'play', count: 16, description: 'lx_ui_settings_desc_play', searchPrefixes: ['setting__play_', 'setting__player_'] },
      { id: 'SettingPlayDetail', title: 'setting__play_detail', icon: 'lyrics', count: 5, description: 'lx_ui_settings_desc_play_detail', searchPrefixes: ['setting__play_detail_'] },
      { id: 'SettingDesktopLyric', title: 'setting__desktop_lyric', icon: 'desktop', count: 18, description: 'lx_ui_settings_desc_desktop_lyric', searchPrefixes: ['setting__desktop_lyric_', 'desktop_lyric__'] },
    ],
  },
  {
    id: 'data',
    label: 'lx_ui_settings_group_data',
    items: [
      { id: 'SettingSearch', title: 'setting__search', icon: 'search', count: 1, description: 'lx_ui_settings_desc_search', searchPrefixes: ['setting__search_'] },
      { id: 'SettingList', title: 'setting__list', icon: 'playlist', count: 6, description: 'lx_ui_settings_desc_list', searchPrefixes: ['setting__list_'] },
      { id: 'SettingDownload', title: 'setting__download', icon: 'download', count: 15, description: 'lx_ui_settings_desc_download', searchPrefixes: ['setting__download_', 'setting_download_'] },
      { id: 'SettingHotKey', title: 'setting__hot_key', icon: 'key', count: 14, description: 'lx_ui_settings_desc_hotkey', searchPrefixes: ['setting__hot_key_'] },
      { id: 'SettingSync', title: 'setting__sync', icon: 'sync', count: 7, description: 'lx_ui_settings_desc_sync', searchPrefixes: ['setting__sync_'] },
      { id: 'SettingOpenAPI', title: 'setting__open_api', icon: 'api', count: 5, description: 'lx_ui_settings_desc_api', searchPrefixes: ['setting__open_api_'] },
    ],
  },
  {
    id: 'app',
    label: 'lx_ui_settings_group_app',
    items: [
      { id: 'SettingNetwork', title: 'setting__network', icon: 'network', count: 2, description: 'lx_ui_settings_desc_network', searchPrefixes: ['setting__network_'] },
      { id: 'SettingOdc', title: 'setting__odc', icon: 'tune', count: 2, description: 'lx_ui_settings_desc_odc', searchPrefixes: ['setting__odc_'] },
      { id: 'SettingBackup', title: 'setting__backup', icon: 'backup', count: 8, description: 'lx_ui_settings_desc_backup', searchPrefixes: ['setting__backup_'] },
      { id: 'SettingOther', title: 'setting__other', icon: 'more', count: 12, description: 'lx_ui_settings_desc_other', searchPrefixes: ['setting__other_'] },
      { id: 'SettingUpdate', title: 'setting__update', icon: 'update', count: 5, description: 'lx_ui_settings_desc_update', searchPrefixes: ['setting__update_'] },
      { id: 'SettingAbout', title: 'setting__about', icon: 'info', count: 6, description: 'lx_ui_settings_desc_about', searchPrefixes: ['setting__about'] },
    ],
  },
])
const categories = computed(() => categoryGroups.value.flatMap(group => group.items))
const searchableKeys = new Set([
  'setting__search_focus_search_box', 'setting__basic_font_size', 'setting__basic_theme', 'setting__basic_source', 'setting__basic_window_size', 'setting__basic_font', 'setting__basic_lang', 'setting__basic_sourcename', 'setting__basic_control_btn_position', 'setting__basic_playbar_progress_style',
  'setting__play_playQuality', 'setting__play_mediaDevice', 'setting__play_mediaDevice_title', 'setting__sync_mode', 'setting__sync_enable', 'setting__open_api_enable', 'setting__open_api_port', 'setting__open_api_bind_lan',
  'setting__desktop_lyric', 'setting__desktop_lyric_font_weight', 'setting__desktop_lyric_direction', 'setting__desktop_lyric_scroll_align', 'setting__desktop_lyric_align', 'setting__desktop_lyric_line_gap', 'setting__desktop_lyric_color', 'setting__desktop_lyric_font', 'setting__desktop_lyric_reset',
])
const activeComponentName = ref(
  route.query.name && categories.value.some(item => item.id === route.query.name)
    ? String(route.query.name)
    : categories.value[0].id,
)
const activeCategory = computed(() => categories.value.find(item => item.id === activeComponentName.value))
const activeSettingComponent = computed(() => settingComponents[activeComponentName.value as keyof typeof settingComponents] ?? SettingBasic)
const activeTitle = computed(() => activeCategory.value ? translate(activeCategory.value.title) : t('setting'))
const isSearching = computed(() => searchText.value.trim().length > 0)

const searchIndex = computed(() => categories.value.map(category => {
  const excludedKey = /(?:_tip|_tooltip|_confirm|_btn|_status|_title|_desc|_label|_current|_progress|_commit|_latest|_unknown|_font_size_\d+px)$/
  const result = Object.entries(window.i18n.message)
    .filter(([key, value]) => category.searchPrefixes.some(prefix => key.startsWith(prefix)) && (searchableKeys.has(key) || Object.prototype.hasOwnProperty.call(appSetting, key.replaceAll('_', '.'))) && typeof value === 'string' && !excludedKey.test(key) && value.length <= 100 && !value.includes('{'))
    .map(([key], index) => ({ id: `${category.id}-${index}`, title: translate(key), description: translate(category.description), anchor: key }))
  return { category, result }
}))

const searchResults = computed(() => {
  const query = searchText.value.trim().toLocaleLowerCase()
  if (!query) return []
  return searchIndex.value.map(({ category, result }) => ({
    category,
    results: result.filter(item => `${item.title} ${item.description} ${translate(category.title)}`.toLocaleLowerCase().includes(query)),
  })).filter(group => group.results.length)
})
const resultCount = computed(() => searchResults.value.reduce((count, group) => count + group.results.length, 0))
const isSearchMode = ref(false)

function selectCategory(id: string) {
  activeComponentName.value = id
  searchText.value = ''
  isSearchMode.value = false
  void nextTick(() => contentRef.value?.scrollTo({ top: 0, behavior: 'instant' }))
}

function openSearchResult(categoryId: string, anchor: string) {
  selectCategory(categoryId)
  void nextTick(() => {
    const expected = translate(anchor)
    const rows = [...(contentRef.value?.querySelectorAll<HTMLElement>('dl h3, dl label, dl .p, dl strong, dl span, dl li') ?? [])]
    const target = rows.find(element => element.textContent?.trim() === expected || element.textContent?.trim().startsWith(expected))
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}

function clearSearch() { searchText.value = ''; isSearchMode.value = false }

watch(searchText, value => { isSearchMode.value = Boolean(value.trim()) })
watch(isSearchMode, active => {
  if (!active) searchText.value = ''
})

watch(() => route.query.name, name => {
  if (typeof name === 'string' && categories.value.some(item => item.id === name)) activeComponentName.value = name
})

watch([isSearching, isSearchMode], ([searching, mode]) => {
  if (!searching || !mode) void nextTick(() => contentRef.value?.scrollTo({ top: 0, behavior: 'instant' }))
})
</script>

<style lang="less">
.lx-settings-page {
  display: grid;
  grid-template-columns: clamp(170px, 16.5vw, 216px) minmax(0, 1fr);
  grid-template-rows: clamp(51px, 9vh, 66px) minmax(0, 1fr);
  width: min(90vw, max(780px, 68vw), 1120px);
  height: min(94%, 880px);
  overflow: hidden;
  border-radius: 15px;
  color: var(--lx-text);
  background: var(--lx-canvas);
  box-shadow: 0 16px 60px rgb(7 18 28 / 20%);
  font-size: 14px;
}
.lx-settings-header {
  grid-column: 1 / -1;
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 0 17px 0 21px;
  border-bottom: 1px solid var(--lx-line);
  -webkit-app-region: drag;
  strong { margin-right: auto; font-size: 16px; font-weight: 640; }
}
.lx-settings-rail {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 12px 8px 0 12px;
  background: var(--lx-subtle);
  border-right: 1px solid var(--lx-line);
}
.lx-settings-search {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 32px;
  width: 212px;
  -webkit-app-region: no-drag;
  flex: none;
  padding: 0 10px;
  margin: 0;
  border: 1px solid var(--lx-line);
  border-radius: 10px;
  background: var(--lx-subtle);
  color: var(--lx-muted);
  .lx-icon { width: 17px; height: 17px; flex: none; }
  input {
    width: 100%;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--lx-text);
    font: inherit;
    font-size: .875rem;
    &::placeholder { color: var(--lx-faint); }
  }
  kbd { flex: none; color: var(--lx-faint); font-size: .7rem; font-family: inherit; }
  &:focus-within { border-color: var(--lx-accent); }
}
.lx-settings-nav {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0 3px 12px 0;
  overscroll-behavior: contain;
}
.lx-settings-nav-group {
  margin: 0 0 17px;
  > p { margin: 0 0 5px 11px; color: var(--lx-faint); font-size: .72rem; letter-spacing: .04em; }
}
.lx-settings-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 37px;
  padding: 5px 10px;
  border: 0;
  border-radius: 9px;
  color: var(--lx-muted);
  background: transparent;
  text-align: left;
  font: inherit;
  font-size: .875rem;
  cursor: pointer;
  transition: color .17s ease, background-color .17s ease, transform .17s cubic-bezier(.16, 1, .3, 1);
  .lx-icon { width: 18px; height: 18px; flex: none; color: var(--lx-accent); }
  > span { min-width: 0; overflow-wrap: anywhere; line-height: 1.4; text-wrap: balance; }
  small { margin-left: auto; color: var(--lx-faint); font-size: .7rem; font-variant-numeric: tabular-nums; }
  &:hover { color: var(--lx-text); background: var(--lx-hover); }
  &:active { transform: scale(.986); }
  &.is-active { color: var(--lx-accent); background: var(--lx-selected); font-weight: 650; }
  &:focus-visible { outline: 2px solid var(--lx-accent); outline-offset: 1px; }
}
.lx-settings-content {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scroll-behavior: smooth;
  > .lx-settings-content-inner {
    box-sizing: border-box;
    width: min(100%, 1260px);
    min-height: 100%;
    margin-inline: auto;
    padding: 45px clamp(34px, 6vw, 92px) 74px;
  }
}
.lx-settings-page-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 26px;
  h1 { margin: 0; color: var(--lx-text); font-size: 2.125rem; line-height: 1.18; font-weight: 720; letter-spacing: -.035em; text-wrap: balance; }
  p { max-width: 62ch; margin: 8px 0 0; color: var(--lx-muted); font-size: .94rem; line-height: 1.58; text-wrap: pretty; }
}
.lx-settings-result-count { flex: none; color: var(--lx-faint); font-size: .8rem; white-space: nowrap; }
.lx-settings-body {
  max-width: 1030px;
  animation: lx-settings-reveal 220ms cubic-bezier(.16, 1, .3, 1) both;
  font-size: inherit;
  dl { max-width: none; padding: 0; margin: 0; border: 0; }
  dt { display: none; }
  dd {
    padding: 0 2px 15px;
    margin: 30px 0 0;
    border: 0;
    border-radius: 0;
    border-bottom: 1px solid var(--lx-line);
    h3 {
      display: flex;
      align-items: baseline;
      gap: 7px;
      margin: 0 0 11px;
      color: var(--lx-text);
      font-size: 1.06rem;
      line-height: 1.36;
      font-weight: 670;
      letter-spacing: -.01em;
      &::after { display: none; }
    }
    h4 { color: var(--lx-text); }
    .p, label, .setting-item { color: var(--lx-text); font-size: 0.94em; line-height: 1.5; }
    .small { color: var(--lx-muted); font-size: max(.75rem, .82em); line-height: 1.5; }
    .gap-top { margin-top: 8px; }
    .gap-left { margin-left: 8px; }
  }
  .help-icon { flex: none; color: var(--lx-muted); }
  .select, .auto-hidden, .p { overflow-wrap: anywhere; }
}
.lx-settings-search-results { max-width: 1030px; }
.lx-settings-search-group {
  margin-top: 22px;
  > h2 { padding-bottom: 9px; margin: 0; border-bottom: 1px solid var(--lx-line); color: var(--lx-faint); font-size: .75rem; font-weight: 550; }
}
.lx-settings-search-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  width: 100%;
  min-height: 62px;
  padding: 10px 2px;
  border: 0;
  border-bottom: 1px solid var(--lx-line);
  color: var(--lx-text);
  background: transparent;
  text-align: left;
  cursor: pointer;
  strong, small { display: block; }
  strong { font-size: .94rem; font-weight: 570; }
  small { margin-top: 4px; color: var(--lx-muted); font-size: .82rem; line-height: 1.45; }
  .lx-icon { width: 16px; height: 16px; flex: none; color: var(--lx-faint); }
  &:hover { color: var(--lx-accent); }
  &:hover .lx-icon { color: var(--lx-accent); }
}
.lx-settings-empty {
  display: grid;
  justify-items: center;
  gap: 7px;
  padding: 50px 12px;
  color: var(--lx-muted);
  text-align: center;
  .lx-icon { width: 27px; height: 27px; color: var(--lx-faint); }
  strong { color: var(--lx-text); font-size: 1rem; font-weight: 620; }
  span { font-size: .82rem; }
}
@keyframes lx-settings-reveal {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
.lx-settings-page {
  .lx-settings-nav-item, .lx-settings-search-result { box-sizing: border-box; }
  .lx-settings-nav-group { margin: 0; }
  .lx-settings-nav-item {
    min-height: 38px;
    margin: 2px 0;
    padding: 5px 8px;
    font-size: 13px;
    gap: 10px;
    .lx-icon { width: 16px; height: 16px; color: inherit; }
  }
  .lx-settings-content-inner { padding: 22px 26px 32px; }
  .lx-settings-page-heading { margin-bottom: 16px; }
  .lx-settings-page-heading h1 { font-size: 19px; letter-spacing: 0; }
  .lx-settings-page-heading p { font-size: 13px; }
  .lx-settings-body dd { margin-top: 14px; padding-bottom: 12px; }
  .lx-settings-body dd h3 { font-size: 14px; font-weight: 580; }
}
@media (prefers-reduced-motion: reduce) {
  .lx-settings-body { animation: none; }
}

.lx-settings-body {
  .gap-top:has(> div:only-child > label [role="checkbox"]) {
    margin: 0;
    padding: 9px 0;
    min-height: 23px;
    > div { width: 100%; }
    label { display: flex; flex-direction: row-reverse; align-items: center; gap: 14px; }
    label > span { margin-left: 0; font-size: 13px; }
    [role="checkbox"] {
      width: 35px;
      height: 21px;
      border-radius: 20px;
      background: var(--lx-range);
      transition: background .18s;
      svg { display: none; }
      &::after {
        inset: 3px auto 3px 3px;
        width: 15px;
        height: 15px;
        background: white;
        border: none;
        border-radius: 50%;
        box-shadow: 0 1px 2px #0f213633;
        transition: transform .18s var(--lx-ease);
      }
      &[aria-checked="true"] {
        background: var(--lx-accent);
        &::after { transform: translateX(14px); }
      }
    }
  }
}

</style>
