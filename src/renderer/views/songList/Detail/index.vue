<template>
  <div class="lx-detail-scroller scroll">
    <div class="lx-detail-page">
      <section class="lx-list-hero" :style="{ '--lx-list-art': artworkBackground(cover) }">
        <div class="lx-list-hero-copy">
          <h1 class="lx-ellipsize" :title="listDetailInfo.info.name">{{ listDetailInfo.info.name || $t('song_list') }}</h1>
          <p v-if="listDetailInfo.info.desc" class="lx-list-description" :title="listDetailInfo.info.desc">{{ listDetailInfo.info.desc }}</p>
          <p v-if="listDetailInfo.total > 0" class="lx-list-summary">
            {{ $t('lx_ui_count', { count: listDetailInfo.total }) }}
            <span v-if="duration" class="lx-list-duration">· {{ $t('lx_ui_minutes', { count: duration }) }}</span>
          </p>
          <div class="lx-list-hero-actions">
            <button type="button" class="lx-action lx-primary" :disabled="!listDetailInfo.list.length" @click="play(false)">
              <Icon :name="playing ? 'pause' : 'play'" />{{ $t(playing ? 'player__pause' : 'list__play') }}
            </button>
            <button type="button" class="lx-action" :disabled="!listDetailInfo.list.length" @click="play(true)">
              <Icon name="shuffle" />{{ $t('lx_ui_shuffle') }}
            </button>
            <button
              type="button" class="lx-action lx-hero-icon" :aria-pressed="collected" :disabled="!!listDetailInfo.noItemLabel"
              :title="$t('list__collect')" :aria-label="$t('list__collect')"
              @click="addSongListDetail(listDetailInfo.id, listDetailInfo.source, listDetailInfo.info.name)"
            >
              <Icon :name="collected ? 'liked' : 'heart'" />
            </button>
          </div>
        </div>
      </section>
      <div class="lx-song-toolbar">
        <h2>{{ $t('lx_ui_songs') }} <small v-if="listDetailInfo.total">{{ listDetailInfo.total }}</small></h2>
        <label class="lx-song-sort">
          <Icon name="sort" />
          <select v-model="sort" :aria-label="$t('lx_ui_sort_order')">
            <option value="list">{{ $t('lx_ui_sort_order') }}</option>
            <option value="title">{{ $t('lx_ui_sort_title') }}</option>
            <option value="time">{{ $t('lx_ui_sort_duration') }}</option>
          </select>
          <Icon name="down" />
        </label>
      </div>
      <material-online-list
        ref="listRef"
        flow
        :page="listDetailInfo.page"
        :limit="listDetailInfo.limit"
        :total="listDetailInfo.total"
        :list="displayTracks"
        :no-item="listDetailInfo.noItemLabel"
        @play-list="playAt"
        @toggle-page="togglePage"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { computed, ref, watch } from '@common/utils/vueTools'
import { LIST_IDS } from '@common/constants'
import { isPlay, playInfo } from '@renderer/store/player/state'
import { togglePlay } from '@renderer/core/player'
import { setTogglePlayMode } from '@renderer/store/setting'
import { tempListMeta, userLists } from '@renderer/store/list/state'
import Icon from '@renderer/components/music-ui/Icon.vue'
import { artworkBackground } from '@renderer/components/music-ui/artwork'
import { listDetailInfo } from '@renderer/store/songList/state'
import { setVisibleListDetail } from '@renderer/store/songList/action'
import { useRouter } from '@common/utils/vueRouter'
import type { RouteLocationNormalized } from 'vue-router'
import { addSongListDetail, playSongListDetail } from './action'
import useList from './useList'
import useKeyBack from './useKeyBack'


const source = ref<LX.OnlineSource>('kw')
const id = ref<string>('')
const page = ref<number>(1)
const picUrl = ref<string>('')
const refresh = ref<boolean>(false)


interface Query {
  source?: string
  id?: string
  page?: string
  picUrl?: string
  refresh?: 'true'
  fromName?: string
}

const verifyQueryParams = async function(this: any, to: { query: Query, path: string }, from: any, next: (route?: { path: string, query: Query }) => void) {
  let _source = to.query.source
  let _id = to.query.id
  let _page: string | undefined = to.query.page
  let _picUrl: string | undefined = to.query.picUrl
  let _refresh: 'true' | undefined = to.query.refresh

  if (_source == null || _id == null) {
    if (listDetailInfo.key) {
      _source = listDetailInfo.source
      _id = listDetailInfo.id
      _page = listDetailInfo.page.toString()
      _picUrl = listDetailInfo.info.img
    } else {
      setVisibleListDetail(false)
      next({ path: '/songList/list', query: {} })
      return
    }

    next({
      path: to.path,
      query: { ...to.query, source: _source, id: _id, page: _page, picUrl: _picUrl, refresh: _refresh },
    })
    return
  }
  next()
  setVisibleListDetail(true)
  source.value = _source as LX.OnlineSource
  id.value = _id
  page.value = _page ? parseInt(_page) : 1
  picUrl.value = _picUrl ?? ''
  refresh.value = _refresh ? _refresh == 'true' : false
  if (to.query.fromName) window.lx.songListInfo.fromName = to.query.fromName
}


const seconds = (time: string | null) => time?.split(':').reduce((sum, part) => sum * 60 + (Number(part) || 0), 0) ?? 0

export default {
  components: { Icon },
  beforeRouteLeave(to: RouteLocationNormalized) {
    if (to.name === 'SongList') setVisibleListDetail(false)
  },
  beforeRouteEnter: verifyQueryParams,
  beforeRouteUpdate: verifyQueryParams,
  setup() {
    const router = useRouter()
    const sort = ref('list')
    const cover = computed(() => picUrl.value || listDetailInfo.info.img)
    const playing = computed(() => isPlay.value && playInfo.playerListId === LIST_IDS.TEMP &&
      tempListMeta.id === listDetailInfo.source + '__' + listDetailInfo.id)
    const collected = computed(() => userLists.some(list => list.source === listDetailInfo.source &&
      (list.sourceListId === listDetailInfo.id || list.sourceListId === listDetailInfo.source + '__' + listDetailInfo.id)))
    const duration = computed(() => listDetailInfo.total === listDetailInfo.list.length
      ? Math.round(listDetailInfo.list.reduce((total, item) => total + seconds(item.interval), 0) / 60)
      : 0)
    const displayTracks = computed(() => {
      const values = listDetailInfo.list
      if (sort.value === 'title') return [...values].sort((a, b) => a.name.localeCompare(b.name))
      if (sort.value === 'time') return [...values].sort((a, b) => seconds(a.interval) - seconds(b.interval))
      return values
    })
    const play = (shuffle: boolean) => {
      if (playing.value && !shuffle) {
        togglePlay()
        return
      }
      if (shuffle) setTogglePlayMode('random')
      const index = shuffle ? Math.floor(Math.random() * listDetailInfo.list.length) : 0
      void playSongListDetail(listDetailInfo.id, listDetailInfo.source, listDetailInfo.list, index)
    }

    const {
      listRef,
      listDetailInfo,
      getListData,
      handlePlayList,
    } = useList()


    const togglePage = (page: number) => {
      void getListData(source.value, id.value, page, refresh.value)
    }

    const handleBack = () => {
      setVisibleListDetail(false)
      if (window.lx.songListInfo.fromName) void router.replace({ name: window.lx.songListInfo.fromName })
      else router.back()
    }

    useKeyBack(handleBack)
    watch([source, id], () => { sort.value = 'list' })
    const playAt = (index: number) => {
      const original = listDetailInfo.list.indexOf(displayTracks.value[index])
      if (original >= 0) handlePlayList(original)
    }

    watch([source, id, page, refresh], async([_source, _id, _page, _refresh]) => {
      if (!_source || !_id) return router.replace({ path: '/songList/list' })
      // console.log(_source, _id, _page, _refresh, picUrl.value)
      // source.value = _source
      // id.value = _id
      // refresh.value = _refresh
      // page.value = _page ?? 1
      void getListData(_source, _id, _page, _refresh)
    }, {
      immediate: true,
    })

    return {
      source,
      id,
      page,
      picUrl,
      listDetailInfo,
      listRef,
      togglePage,
      addSongListDetail,
      artworkBackground,
      cover,
      collected,
      duration,
      displayTracks,
      sort,
      playing,
      play,
      playAt,
      handleBack,
    }
  },
}
</script>

<style lang="less">
.lx-detail-scroller {
  overflow: auto !important;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scroll-padding-block: calc(var(--lx-tool-height) + 12px) calc(var(--lx-player-height) + 12px);
}
.lx-detail-page {
  max-width: 1500px;
  margin-inline: auto;
  padding: var(--lx-tool-height) calc(var(--lx-content-inset) - 6px) calc(var(--lx-player-height) + 38px) var(--lx-content-inset);
}
.lx-list-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  overflow: hidden;
  min-height: clamp(132px, 25vh, 264px);
  padding: 18px clamp(24px, 3.15vw, 48px);
  border-radius: 14px;
  background: linear-gradient(125deg, #103d50, #267963 64%, #acb990);
  color: #fff;
  &::before, &::after { content: ''; position: absolute; inset: 0; z-index: -1; }
  &::before { background: var(--lx-list-art, none) center 48% / cover no-repeat; }
  &::after { background: linear-gradient(96deg, #081b32b0, #0b213b52 66%, #0f23410c), linear-gradient(transparent 60%, #0f243c49); }
  h1 { font-size: clamp(24px, 2.85vw, 42px); font-weight: 675; line-height: 1.25; letter-spacing: .02em; }
  .lx-action { min-height: 33px; padding-inline: 16px; border-radius: 9px; }
  .lx-action:not(.lx-primary) {
    color: white;
    background: #ffffff26;
    border: 1px solid #ffffff40;
    backdrop-filter: blur(10px);
    &:hover { background: #ffffff50; }
  }
  .lx-hero-icon {
    width: 33px;
    padding: 0;
    &[aria-pressed="true"] { color: var(--lx-favorite); background: #fffffff0; }
  }
}
.lx-list-hero-copy { min-width: 0; max-width: 93%; text-shadow: 0 1px 8px #102b4155; }
.lx-list-description { margin-top: 6px; font-size: 14px; line-height: 1.55; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lx-list-summary { position: absolute; right: 23px; bottom: 17px; color: white; font-size: 12px; }
.lx-list-duration { margin-inline-start: 8px; }
.lx-list-hero-actions { display: flex; align-items: center; gap: 8px; margin-top: 16px; }
.lx-song-sort {
  display: flex;
  align-items: center;
  gap: 6px;
  position: relative;
  border-radius: 7px;
  color: var(--lx-muted);
  &:hover { background: var(--lx-hover); }
  .lx-icon { width: 16px; height: 16px; pointer-events: none; }
  .lx-icon:last-child { width: 13px; height: 13px; position: absolute; right: 6px; }
  select { height: 30px; border: 0; background: transparent; color: inherit; font-size: 12px; cursor: pointer; appearance: none; padding-right: 23px; }
  option { background: var(--lx-canvas); }
}
@media (max-height: 640px), (max-width: 925px) {
  .lx-list-hero { padding-block: 12px; border-radius: 11px; }
  .lx-list-description { margin-top: 4px; font-size: 13px; }
  .lx-list-hero-actions { margin-top: 11px; }
  .lx-list-summary { right: 15px; bottom: 13px; }
}
</style>
