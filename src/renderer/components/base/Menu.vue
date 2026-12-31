<template>
  <teleport to="#root">
    <ul ref="dom_menu" class="lx-glass lx-context-menu" :class="$style.list" :style="menuStyles" role="toolbar" :aria-hidden="!modelValue" :inert="!modelValue" @keydown.esc.stop.prevent="onHide">
      <li
        v-for="item in menus"
        v-show="!item.hide && (item.action == 'download' ? appSetting['download.enable'] : true)"
        :key="item.action"
        :class="$style.listItem"
        role="tab"
        tabindex="0"
        :aria-label="item[itemName]"
        ignore-tip
        :disabled="item.disabled ? true : null"
        @click="menuClick(item)" @keydown.enter.space.prevent="menuClick(item)"
      >
        {{ item[itemName] }}
      </li>
    </ul>
  </teleport>
</template>

<script>
import { computed, nextTick, watch } from '@common/utils/vueTools'
import useMenuLocation from '@renderer/utils/compositions/useMenuLocation'

import { appSetting } from '@renderer/store/setting'


export default {
  name: 'MenuToolBar',
  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
    xy: {
      type: Object,
      required: true,
    },
    menus: {
      type: Array,
      default() {
        return []
      },
    },
    itemName: {
      type: String,
      default: 'name',
    },
  },
  emits: ['update:modelValue', 'menu-click'],
  setup(props, { emit }) {
    const visible = computed(() => props.modelValue)
    const location = computed(() => props.xy)

    const onHide = () => {
      emit('update:modelValue', false)
      menuClick(null)
    }

    const { dom_menu, menuStyles } = useMenuLocation({
      visible,
      location,
      onHide,
    })

    let trigger
    watch(visible, async open => {
      if (open) trigger = document.activeElement
      await nextTick()
      if (open !== visible.value) return
      if (open) {
        const firstItem = Array.from(dom_menu.value?.children ?? []).find(item => item.getClientRects().length && !item.hasAttribute('disabled'))
        firstItem?.focus({ preventScroll: true })
      } else if (trigger?.isConnected && (dom_menu.value?.contains(document.activeElement) || document.activeElement === document.body)) {
        trigger.focus({ preventScroll: true })
      }
    })

    const menuClick = (item) => {
      if (item?.disabled) return
      emit('menu-click', item)
    }

    return {
      dom_menu,
      onHide,
      menuStyles,
      menuClick,
      appSetting,
    }
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.list {
  font-size: 12px;
  position: absolute;
  opacity: 0;
  transform: scale(0);
  transform-origin: 0 0 0;
  transition: .14s ease;
  transition-property: transform, opacity;
  --lx-material: var(--lx-glass-panel);
  border-radius: 10px;
  padding: 5px;
  box-shadow: 0 6px 22px var(--lx-glass-shadow);
  z-index: 10;
  overflow: hidden;
  // will-change: transform;
}
.listItem {
  cursor: pointer;
  min-width: 96px;
  line-height: 34px;
  // color: var(--color-button-font);
  padding: 0 10px;
  text-align: start;
  border-radius: 5px;
  transition: @transition-normal;
  transition-property: background-color, opacity;
  box-sizing: border-box;
  .mixin-ellipsis-1();
  // background-color: var(--color-primary-light-600-alpha-800);

  &:hover {
    background: var(--lx-hover);
  }
  &:active {
    background: var(--lx-selected);
  }

  &[disabled] {
    cursor: default;
    opacity: .4;
    &:hover {
      background: none !important;
    }
  }
}

</style>
