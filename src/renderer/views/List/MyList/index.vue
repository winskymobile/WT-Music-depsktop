<template>
  <div ref="dom_lists" :class="[$style.lists, { [$style.detail]: listId }]">
    <Teleport v-if="$route.name === 'List'" to="#lx-page-actions">
      <template v-if="!listId">
        <button type="button" class="lx-icon-button" :aria-label="$t('lists__new_list_btn')" :title="$t('lists__new_list_btn')" @click="isShowNewList = true">
          <Icon name="plus" />
        </button>
        <button type="button" class="lx-icon-button" :aria-label="$t('list_update_modal__title')" :title="$t('list_update_modal__title')" @click="isShowListUpdateModal = true">
          <Icon name="sync" />
        </button>
      </template>
      <button v-else type="button" class="lx-icon-button" :aria-label="$t('lx_ui_more')" :title="$t('lx_ui_more')" @click.stop="openCurrentMenu">
        <Icon name="more" />
      </button>
    </Teleport>
    <ul ref="dom_lists_list" class="scroll" :class="[$style.listsContent, { [$style.sortable]: isModDown }]">
      <li
        v-for="(item, index) in [defaultList, loveList, ...userLists]" :key="item.id"
        :class="[index < 2 ? 'default-list' : 'user-list', $style.listsItem, { [$style.active]: item.id === listId, [$style.clicked]: rightClickItemIndex === index - 2, [$style.fetching]: fetchingListStatus[item.id] }]"
        :data-index="index - 2" :aria-selected="item.id === listId"
        @contextmenu.prevent="handleListsItemRigthClick($event, index - 2)"
      >
        <button type="button" :class="$style.listsLabel" @click="handleListToggle(item.id)">
          <ListArtwork v-slot="{ count }" :list-id="item.id">
            <strong class="lx-ellipsize">{{ index < 2 ? $t(item.name) : item.name }}</strong>
            <small v-if="count != null">{{ $t('lx_ui_count', { count }) }}</small>
          </ListArtwork>
        </button>
        <button type="button" class="lx-icon-button" :aria-label="$t('lx_ui_more')" @click.stop="handleListsItemRigthClick($event, index - 2)">
          <Icon name="more" />
        </button>
        <base-input
          v-if="index >= 2"
          :class="$style.listsInput" type="text" :value="item.name" :placeholder="item.name"
          @keyup.enter="handleSaveListName(index - 2, $event)" @blur="handleSaveListName(index - 2, $event)"
        />
      </li>
      <transition enter-active-class="animated-fast slideInLeft" leave-active-class="animated-fast fadeOut" @after-leave="isNewListLeave = false" @after-enter="$refs.dom_listsNewInput.focus()">
        <li v-if="isShowNewList" :class="[$style.listsItem, $style.listsNew, {[$style.newLeave]: isNewListLeave}]">
          <base-input
            ref="dom_listsNewInput" :class="$style.listsInput" type="text" :placeholder="$t('lists__new_list_input')"
            @keyup.enter="handleCreateList" @blur="handleCreateList"
          />
        </li>
      </transition>
    </ul>
    <base-menu v-model="isShowMenu" :menus="menus" :xy="menuLocation" item-name="name" @menu-click="handleMenuClick" />
    <DuplicateMusicModal v-model:visible="isShowDuplicateMusicModal" :list-info="duplicateListInfo" />
    <ListSortModal v-model:visible="isShowListSortModal" :list-info="sortListInfo" />
    <ListUpdateModal v-model:visible="isShowListUpdateModal" />
  </div>
</template>

<script>
import Icon from '@renderer/components/music-ui/Icon.vue'
import ListArtwork from '@renderer/components/music-ui/ListArtwork.vue'
import { openUrl } from '@common/utils/electron'

import musicSdk from '@renderer/utils/musicSdk'
import DuplicateMusicModal from './components/DuplicateMusicModal.vue'
import ListSortModal from './components/ListSortModal.vue'
import ListUpdateModal from './components/ListUpdateModal.vue'

import { defaultList, loveList, userLists, fetchingListStatus } from '@renderer/store/list/state'
import { removeUserList } from '@renderer/store/list/action'

import { ref, watch } from '@common/utils/vueTools'
import { useRouter } from '@common/utils/vueRouter'
import { LIST_IDS } from '@common/constants'

import { dialog } from '@renderer/plugins/Dialog'

import { saveListPrevSelectId } from '@renderer/utils/data'

import { useI18n } from '@renderer/plugins/i18n'


import useShare from './useShare'
import useMenu from './useMenu'
import useListUpdate from './useListUpdate'
import useSort from './useSort'
import useDarg from './useDarg'
import useEditList from './useEditList'
import useListScroll from './useListScroll'
import useDuplicate from './useDuplicate'

export default {
  name: 'MyLists',
  components: {
    Icon,
    ListArtwork,
    DuplicateMusicModal,
    ListSortModal,
    ListUpdateModal,
  },
  props: {
    listId: {
      type: String,
      required: true,
    },
  },
  emits: ['show-menu'],
  setup(props, { emit }) {
    const router = useRouter()
    const t = useI18n()

    const dom_lists_list = ref(null)
    const rightClickItemIndex = ref(-10)

    const { handleImportList, handleExportList } = useShare()
    const { isShowListUpdateModal, handleUpdateSourceList } = useListUpdate()
    const { isShowListSortModal, sortListInfo, handleSortList } = useSort()
    const { isShowDuplicateMusicModal, duplicateListInfo, handleDuplicateList } = useDuplicate()
    const { handleRename, handleSaveListName, isShowNewList, isNewListLeave, handleCreateList } = useEditList({ dom_lists_list })
    useListScroll({ dom_lists_list })

    const handleOpenSourceDetailPage = async(listInfo) => {
      const { source, sourceListId } = listInfo
      if (!sourceListId) return
      let url
      if (/board__/.test(sourceListId)) {
        const id = sourceListId.replace(/board__/, '')
        url = musicSdk[source].leaderboard.getDetailPageUrl(id)
      } else if (musicSdk[source]?.songList?.getDetailPageUrl) {
        url = await musicSdk[source].songList.getDetailPageUrl(sourceListId)
      }
      if (!url) return
      void openUrl(url)
    }

    const handleRemove = (listInfo) => {
      void dialog.confirm({
        message: t('lists__remove_tip', { name: listInfo.name }),
        confirmButtonText: t('lists__remove_tip_button'),
      }).then(isRemove => {
        if (!isRemove) return
        void removeUserList([listInfo.id])
        if (props.listId == listInfo.id) {
          handleListToggle(LIST_IDS.DEFAULT)
        }
      })
    }

    const {
      menus,
      menuLocation,
      isShowMenu,
      showMenu,
      menuClick,
    } = useMenu({
      emit,

      handleImportList,
      handleExportList,
      handleUpdateSourceList,
      handleOpenSourceDetailPage,
      handleSortList,
      handleDuplicateList,
      handleRename,
      handleRemove,
    })

    const handleListsItemRigthClick = (event, index) => {
      rightClickItemIndex.value = index
      showMenu(event, index)
    }

    const openCurrentMenu = event => {
      const index = [defaultList, loveList, ...userLists].findIndex(item => item.id === props.listId)
      if (index !== -1) handleListsItemRigthClick(event, index - 2)
    }

    const handleListToggle = (id) => {
      if (id == props.listId) return
      router.push({
        path: '/list',
        query: { id },
      }).catch(_ => _)
    }

    const handleMenuClick = (action) => {
      if (rightClickItemIndex.value < -2) return
      let index = rightClickItemIndex.value
      rightClickItemIndex.value = -10
      menuClick(action, index)
    }

    const { isModDown } = useDarg({ dom_lists_list, handleMenuClick, handleSaveListName })


    watch(() => props.listId, (listId) => {
      if (listId) saveListPrevSelectId(listId)
    })

    watch(() => userLists, (lists) => {
      if (!props.listId || [defaultList, loveList, ...lists].some(l => l.id === props.listId)) return
      void router.replace({
        path: '/list',
        query: {
          id: defaultList.id,
        },
      })
    })

    return {
      rightClickItemIndex,
      defaultList,
      loveList,
      userLists,
      fetchingListStatus,
      dom_lists_list,
      isShowListUpdateModal,
      isShowListSortModal,
      sortListInfo,
      isShowDuplicateMusicModal,
      duplicateListInfo,
      handleSaveListName,
      isShowNewList,
      isNewListLeave,
      handleCreateList,
      handleListsItemRigthClick,
      isShowMenu,
      handleMenuClick,
      menus,
      menuLocation,
      openCurrentMenu,
      handleListToggle,
      isModDown,
      hideMenu: handleMenuClick,
    }
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

@lists-item-height: 64px;
.lists { flex: 1; display: flex; min-width: 0; flex-direction: column; }
.detail {
  position: absolute;
  z-index: 2;
  inset-inline: var(--lx-content-inset);
  background: var(--lx-canvas);
  .listsItem:not(.editing) { display: none; }
  &:not(:has(.editing)) { height: 0; }
  &:has(.editing) { border-bottom: 1px solid var(--lx-line); }
}
.listsContent {
  flex: auto;
  min-width: 0;
  overflow-y: scroll !important;
  // border-right: 1px solid rgba(0, 0, 0, 0.12);

  &.sortable {
    * {
      -webkit-user-drag: element;
    }

    .listsItem {
      &:hover, &.active, &.selected, &.clicked {
        background-color: transparent !important;
      }

      &.dragingItem {
        background-color: var(--color-primary-background-hover) !important;
      }
    }
  }
}
.listsItem {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 8px;
  height: @lists-item-height;
  border-radius: 8px;
  &:hover, &.clicked { background: var(--lx-subtle); }
  &.active { color: var(--lx-accent); }
  &.fetching { opacity: .5; }
  &.editing {
    .listsLabel, button { display: none; }
    .listsInput { display: block; }
  }
}
.listsLabel {
  flex: 1;
  display: flex;
  align-items: center;
  text-align: start;
  min-width: 0;
  height: 100%;
  background: none;
  border: 0;
  cursor: pointer;
  color: var(--lx-text);
  font-size: 14px;
}
.listsInput {
  width: 100%;
  height: @lists-item-height;
  // border: none;
  padding: 0;
  // padding-bottom: 1px;
  line-height: @lists-item-height;
  background: none !important;
  border-radius: 0;
  // outline: none;
  font-size: 13px;
  display: none;
  // font-family: inherit;
}

.listsNew {
  padding: 0 10px;
  background-color: var(--color-primary-background-hover) !important;
  .listsInput {
    display: block;
  }
}
.newLeave {
  margin-top: -@lists-item-height;
  z-index: -1;
}


</style>
