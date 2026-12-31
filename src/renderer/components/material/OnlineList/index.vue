<template>
  <div :class="$style.songList">
    <div v-if="!flow && list.length" class="lx-song-toolbar">
      <h2>{{ $t($route.name === 'Search' ? 'search__type_music' : 'lx_ui_songs') }} <small>{{ total || list.length }}</small></h2>
    </div>
    <div :class="[$style.list, { [$style.flow]: flow }]">
      <div v-if="!noItem || flow" class="lx-song-columns lx-table-head" aria-hidden="true">
        <span>#</span>
        <span>{{ $t('lx_ui_songs') }}</span>
        <span>{{ $t('music_singer') }}</span>
        <span>{{ $t('music_album') }}</span>
        <span>{{ $t('music_time') }}</span>
        <span />
      </div>
      <div ref="dom_listContent" :class="$style.content">
        <base-virtualized-list
          v-show="!noItem" ref="listRef" :flow="flow" :list="list" key-name="id"
          :item-height="listItemHeight" container-class="scroll" content-class="lx-online-song-list"
          @contextmenu.capture="handleListRightClick"
        >
          <template #default="{ item, index }">
            <div
              class="lx-song-columns lx-song-row" :style="{ '--lx-row-height': listItemHeight + 'px' }"
              :class="{ 'lx-current': musicInfo.id === item.id, 'lx-row-selected': rightClickSelectedIndex === index || selectedIds.has(item.id) }"
              @click="handleListItemClick($event, index)" @contextmenu.prevent="handleListItemRightClick($event, index)"
            >
              <button
                type="button" class="lx-icon-button lx-row-number" :disabled="!assertApiSupport(item.source)"
                :aria-label="$t(isPlay && musicInfo.id === item.id ? 'player__pause' : 'player__play') + ' ' + item.name"
                @click.stop="playRow(index)"
              >
                <Icon v-if="musicInfo.id === item.id" :name="isPlay ? 'wave' : 'play'" />
                <template v-else>
                  <span>{{ index + 1 }}</span><Icon name="play" class="lx-row-hover" />
                </template>
              </button>
              <TrackInfo :name="item.name" :cover="item.meta.picUrl">
                <span v-if="item.meta._qualitys.flac24bit" class="badge badge-theme-primary">{{ $t('tag__lossless_24bit') }}</span>
                <span v-else-if="item.meta._qualitys.ape || item.meta._qualitys.flac || item.meta._qualitys.wav" class="badge badge-theme-primary">{{ $t('tag__lossless') }}</span>
                <span v-else-if="item.meta._qualitys['320k']" class="badge badge-theme-secondary">{{ $t('tag__high_quality') }}</span>
                <span v-if="sourceTag" class="badge badge-theme-tertiary">{{ item.source }}</span>
              </TrackInfo>
              <span class="lx-song-artist select lx-ellipsize" :title="item.singer">{{ item.singer }}</span>
              <span class="lx-song-album select lx-ellipsize" :title="item.meta.albumName">{{ item.meta.albumName }}</span>
              <span class="lx-song-length">{{ item.interval || '—' }}</span>
              <span class="lx-song-actions">
                <material-list-buttons
                  v-if="actionButtonsVisible" :index="index" :remove-btn="false"
                  :download-btn="assertApiSupport(item.source)" :play-btn="checkApiSource ? assertApiSupport(item.source) : true"
                  @btn-click="handleListBtnClick"
                />
                <button type="button" class="lx-icon-button lx-row-menu" :aria-label="item.name + ' ' + $t('lx_ui_more')" :title="$t('lx_ui_more')" @click.stop="handleListItemRightClick($event, index)">
                  <Icon name="more" />
                </button>
              </span>
            </div>
          </template>
          <template #footer>
            <div :class="$style.pagination">
              <material-pagination :count="total" :limit="limit" :page="page" @btn-click="$emit('togglePage', $event)" />
            </div>
          </template>
        </base-virtualized-list>
        <p v-if="noItem" :class="$style.noitem">{{ noItem }}</p>
      </div>
    </div>
    <common-list-add-modal v-model:show="isShowListAdd" :music-info="selectedAddMusicInfo" teleport="#view" />
    <common-list-add-multiple-modal v-model:show="isShowListAddMultiple" :music-list="selectedList" teleport="#view" @confirm="removeAllSelect" />
    <common-download-modal v-model:show="isShowDownload" :music-info="selectedDownloadMusicInfo" teleport="#view" />
    <common-download-multiple-modal v-model:show="isShowDownloadMultiple" :list="selectedList" teleport="#view" @confirm="removeAllSelect" />
    <base-menu v-model="isShowItemMenu" :menus="menus" :xy="menuLocation" item-name="name" @menu-click="handleMenuClick" />
  </div>
</template>

<script>
import { clipboardWriteText } from '@common/utils/electron'
import { togglePlay } from '@renderer/core/player'
import { musicInfo, isPlay } from '@renderer/store/player/state'
import Icon from '../../music-ui/Icon.vue'
import TrackInfo from '../../music-ui/TrackInfo.vue'
import { assertApiSupport } from '@renderer/store/utils'
import { computed, ref } from '@common/utils/vueTools'
import useList from './useList'
import useMenu from './useMenu'
import usePlay from './usePlay'
import useMusicDownload from './useMusicDownload'
import useMusicAdd from './useMusicAdd'
import useMusicActions from './useMusicActions'
import { appSetting } from '@renderer/store/setting'
export default {
  name: 'MaterialOnlineList',
  components: { Icon, TrackInfo },
  props: {
    flow: Boolean,
    list: {
      type: Array,
      default() {
        return []
      },
    },
    page: {
      type: Number,
      required: true,
    },
    limit: {
      type: Number,
      required: true,
    },
    total: {
      type: Number,
      required: true,
    },
    sourceTag: {
      type: Boolean,
      default: false,
    },
    noItem: {
      type: String,
      default: '',
    },
    checkApiSource: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['show-menu', 'play-list', 'togglePage'],
  setup(props, { emit }) {
    const actionButtonsVisible = computed(() => appSetting['list.actionButtonsVisible'])
    const rightClickSelectedIndex = ref(-1)
    const dom_listContent = ref(null)
    const listRef = ref(null)

    const {
      selectedList,
      selectedIds,
      listItemHeight,
      handleSelectData,
      removeAllSelect,
    } = useList({ props, listRef })

    const {
      handlePlayMusic,
      handlePlayMusicLater,
      doubleClickPlay,
    } = usePlay({ selectedList, props, removeAllSelect, emit })

    const {
      isShowListAdd,
      isShowListAddMultiple,
      selectedAddMusicInfo,
      handleShowMusicAddModal,
    } = useMusicAdd({ selectedList, props })

    const {
      isShowDownload,
      isShowDownloadMultiple,
      selectedDownloadMusicInfo,
      handleShowDownloadModal,
    } = useMusicDownload({ selectedList, props })

    const {
      handleSearch,
      handleOpenMusicDetail,
      handleDislikeMusic,
    } = useMusicActions({ props })

    const {
      menus,
      menuLocation,
      isShowItemMenu,
      showMenu,
      menuClick,
    } = useMenu({
      props,
      assertApiSupport,
      emit,

      handleShowDownloadModal,
      handlePlayMusic,
      handlePlayMusicLater,
      handleSearch,
      handleShowMusicAddModal,
      handleOpenMusicDetail,
      handleDislikeMusic,
    })

    const handleListItemClick = (event, index) => {
      if (rightClickSelectedIndex.value > -1) return
      handleSelectData(index)
      doubleClickPlay(index)
    }
    const handleListItemRightClick = (event, index) => {
      rightClickSelectedIndex.value = index
      if (!event.detail && event.type === 'click') {
        const bounds = event.currentTarget.getBoundingClientRect()
        showMenu({ pageX: bounds.left, pageY: bounds.bottom }, props.list[index], index)
      } else showMenu(event, props.list[index], index)
    }
    const playRow = (index) => {
      const item = props.list[index]
      if (!assertApiSupport(item.source)) return
      if (musicInfo.id === item.id) togglePlay()
      else if (props.flow || appSetting['list.isClickPlayList']) emit('play-list', index)
      else void handlePlayMusic(index, true)
    }
    const handleMenuClick = (action) => {
      let index = rightClickSelectedIndex.value
      rightClickSelectedIndex.value = -1
      menuClick(action, index)
    }
    const handleListRightClick = (event) => {
      if (!event.target.classList.contains('select')) return
      event.stopImmediatePropagation()
      let classList = dom_listContent.value.classList
      classList.add('copying')
      window.requestAnimationFrame(() => {
        let str = window.getSelection().toString()
        classList.remove('copying')
        str = str.split(/\n\n/).map(s => s.replace(/\n/g, '  ')).join('\n').trim()
        if (!str.length) return
        clipboardWriteText(str)
      })
    }
    const handleListBtnClick = ({ action, index }) => {
      switch (action) {
        case 'download':
          handleShowDownloadModal(index, true)
          break
        case 'play':
          void handlePlayMusic(index, true)
          break
        case 'search':
          handleSearch(index)
          break
        case 'listAdd':
          handleShowMusicAddModal(index, true)
          break
      }
    }
    const scrollToTop = () => {
      if (props.flow) dom_listContent.value?.closest('.lx-detail-scroller')?.scrollTo({ top: 0 })
      else listRef.value?.scrollTo(0, true)
    }

    return {
      listItemHeight,
      musicInfo,
      isPlay,
      playRow,
      handleListItemClick,
      selectedList,
      selectedIds,
      handleListItemRightClick,
      removeAllSelect,
      handleListBtnClick,
      rightClickSelectedIndex,
      dom_listContent,
      listRef,

      menus,
      isShowItemMenu,
      menuLocation,
      handleMenuClick,

      handleListRightClick,
      assertApiSupport,

      isShowListAdd,
      isShowListAddMultiple,
      selectedAddMusicInfo,

      isShowDownload,
      isShowDownloadMultiple,
      selectedDownloadMusicInfo,

      scrollToTop,
      actionButtonsVisible,
    }
  },
}
</script>


<style lang="less" module>
.songList { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.list { display: flex; flex: 1; flex-direction: column; min-height: 0; }
.content { flex: 1; min-height: 0; position: relative; }
.pagination { text-align: center; padding: 15px 0; }
.noitem { color: var(--lx-muted); font-size: 14px; padding: 26px 4px; }
.flow { display: block; }
</style>
