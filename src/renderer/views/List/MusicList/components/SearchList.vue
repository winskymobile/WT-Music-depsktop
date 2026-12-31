<template>
  <teleport to="#view">
    <div v-show="isShow" ref="dom_container" :class="$style.container">
      <transition enter-active-class="animated-fast zoomIn" leave-active-class="animated zoomOut" @after-leave="handleAnimated">
        <div v-show="visible" :class="$style.search">
          <div :class="$style.form">
            <input
              ref="dom_input" v-model.trim="text" class="ignore-esc" :placeholder="placeholder" :aria-label="placeholder" role="combobox" :aria-expanded="!!resultList.length" aria-controls="lx-list-results"
              :aria-activedescendant="selectIndex >= 0 ? 'lx-match-' + selectIndex : undefined"
              @keydown.arrow-down.arrow-up.prevent @keyup.arrow-down.prevent.exact="handleKeyDown" @keyup.arrow-up.prevent.exact="handleKeyUp"
              @keyup.enter="!$event.isComposing && handleTemplistClick(Math.max(0, selectIndex))"
              @keyup.escape.prevent.exact="handleKeyEsc" @keydown.control.prevent="handle_key_mod_down" @keydown.meta.prevent="handle_key_mod_down"
              @keyup.control.prevent="handle_key_mod_up" @keyup.meta.prevent="handle_key_mod_up" @contextmenu="handleContextMenu"
            >
            <button v-if="failed" type="button" :class="$style.retry" @click="schedule">{{ $t('lx_ui_retry') }}</button>
            <small v-else-if="text" role="status" :class="$style.count">{{ pending ? $t('list__loading') : resultList.length ? (selectIndex + 1 || '–') + ' / ' + resultList.length : $t('lx_ui_search_empty') }}</small>
            <button type="button" :aria-label="$t('close')" @click="handleHide">
              <slot>
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" xlink="http://www.w3.org/1999/xlink" height="70%" viewBox="0 0 212.982 212.982" space="preserve">
                  <use xlink:href="#icon-delete" />
                </svg>
              </slot>
            </button>
          </div>
          <div v-if="visible && resultList.length" :class="$style.list" :style="{ height: resultList.length * 54 + 'px' }">
            <base-virtualized-list
              id="lx-list-results" ref="matches" v-slot="{ item, index }" role="listbox" :list="resultList" key-name="position"
              :item-height="54" container-class="scroll"
            >
              <div
                :id="'lx-match-' + index" role="option" :aria-selected="selectIndex === index" :class="[$style.row, selectIndex === index && $style.select]"
                @mousemove="selectIndex = index" @click="handleTemplistClick(index)"
              >
                <div :class="$style.text">
                  <h3 :class="$style.text" :title="item.song.name + ' — ' + item.song.singer">{{ item.song.name }} - {{ item.song.singer }}</h3>
                  <h3 v-if="item.song.meta.albumName" :class="[$style.text, $style.albumName]">{{ item.song.meta.albumName }}</h3>
                </div>
                <div :class="$style.source">{{ item.song.source }}</div>
              </div>
            </base-virtualized-list>
          </div>
        </div>
      </transition>
    </div>
  </teleport>
</template>

<script>
import { markRaw } from 'vue'
import { clipboardReadText } from '@common/utils/electron'
import { toRaw } from '@common/utils/vueTools'

export default {
  props: {
    placeholder: {
      type: String,
      default: 'Search for something...',
    },
    list: {
      type: Array,
      default() {
        return []
      },
    },
    visible: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['action'],
  data() {
    return {
      text: '',
      selectIndex: -1,
      resultList: [],
      pending: false,
      failed: false,
      isModDown: false,
      isShow: false,
      revision: '',
      request: 0,
      timer: null,
    }
  },
  watch: {
    text() { this.schedule() },
    list() {
      this.release()
      this.schedule()
    },
    visible(show) {
      if (!show) {
        this.release()
        return
      }
      this.init()
    },
  },
  mounted() {
    this.init()
    window.key_event.on('key_mod+f_down', this.handle_key_mod_f_down)
  },
  beforeUnmount() {
    this.release()
    window.key_event.off('key_mod+f_down', this.handle_key_mod_f_down)
  },
  methods: {
    release() {
      clearTimeout(this.timer)
      this.request++
      this.isModDown = false
      this.resultList = []
      this.selectIndex = -1
      this.pending = false
      if (this.revision) window.lx.worker.main.releaseListSearch(this.revision).catch(console.error)
      this.revision = ''
    },
    schedule() {
      clearTimeout(this.timer)
      const token = ++this.request
      this.selectIndex = -1
      this.resultList = []
      this.failed = false
      this.pending = this.visible && !!this.text
      if (this.pending) this.timer = setTimeout(() => { void this.handleSearch(token) }, 60)
    },
    init() {
      if (!this.visible) return
      this.isShow = true
      this.schedule()
      this.$nextTick(() => this.$refs.dom_input?.focus())
    },
    handleKeyEsc() {
      if (this.text.length > 0) {
        this.text = ''
        this.resultList = []
      } else {
        this.handleHide()
      }
    },
    handle_key_mod_down() {
      this.isModDown ||= true
    },
    handle_key_mod_up() {
      this.isModDown &&= false
    },
    handle_key_mod_f_down() {
      if (this.visible) this.$refs.dom_input.focus()
    },
    handleAnimated() {
      if (this.visible) return
      this.isShow = false
    },
    handleTemplistClick(index) {
      if (!this.resultList[index]) return
      this.sendEvent('listClick', {
        index: this.resultList[index].position,
        isPlay: this.isModDown,
      })
    },
    handleHide() {
      this.sendEvent('hide')
    },
    sendEvent(action, data) {
      this.$emit('action', {
        action,
        data,
      })
    },
    handleKeyDown() {
      if (this.resultList.length) {
        this.selectIndex = this.selectIndex + 1 < this.resultList.length ? this.selectIndex + 1 : 0
        this.handleScrollList()
      } else if (this.selectIndex > -1) {
        this.selectIndex = -1
      }
    },
    handleKeyUp() {
      if (this.resultList.length) {
        this.selectIndex = this.selectIndex <= 0 ? this.resultList.length - 1 : this.selectIndex - 1
        this.handleScrollList()
      } else if (this.selectIndex > -1) {
        this.selectIndex = -1
      }
    },
    handleScrollList() {
      const el = this.$refs.matches?.$el
      if (!el || this.selectIndex < 0) return
      const top = this.selectIndex * 54
      if (top < el.scrollTop) this.$refs.matches.scrollTo(top)
      else if (top + 54 > el.scrollTop + el.clientHeight) this.$refs.matches.scrollTo(top + 54 - el.clientHeight)
    },
    handleContextMenu() {
      let str = clipboardReadText()
      str = str.trim()
      str = str.replace(/\t|\r\n|\n|\r/g, ' ')
      str = str.replace(/\s+/g, ' ')
      let dom_input = this.$refs.dom_input
      const text = dom_input.value
      // if (dom_input.selectionStart == dom_input.selectionEnd) {
      const value = text.substring(0, dom_input.selectionStart) + str + text.substring(dom_input.selectionEnd, text.length)
      // event.target.value = value
      this.text = value
      // } else {
      //   clipboardWriteText(text.substring(dom_input.selectionStart, dom_input.selectionEnd))
      // }
    },
    async handleSearch(token) {
      const list = toRaw(this.list)
      const text = this.text
      const fields = () => list.map(m => [m.name, m.singer, m.meta.albumName].map(part => (part || '').toLowerCase()))
      const initial = !this.revision
      if (initial) this.revision = crypto.randomUUID()
      const revision = this.revision
      try {
        let indices = await window.lx.worker.main.searchListMusic(revision, text, initial ? fields() : undefined)
        if (this.request !== token) return
        if (!indices) indices = await window.lx.worker.main.searchListMusic(revision, text, fields())
        if (this.request === token) this.resultList = markRaw(indices.map(position => ({ position, song: list[position] })))
      } catch (err) {
        if (this.request === token) this.failed = true
        console.error(err)
      } finally {
        if (this.request === token) this.pending = false
      }
    },
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.container {
  position: absolute;
  top: calc(var(--lx-tool-height) + 15px);
  right: calc(var(--lx-content-inset) + 42px);
  width: min(52%, 408px);
  z-index: 8;
}
.search {
  overflow: hidden;
  border: 1px solid var(--lx-line);
  border-radius: 10px;
  color: var(--lx-text);
  background: var(--lx-canvas);
  box-shadow: 0 6px 24px #1420341c;

  .form {
    display: flex;
    height: 35px;
    align-items: center;
    padding: 0 6px 0 12px;
    gap: 4px;
    input {
      flex: 1;
      min-width: 0;
      color: inherit;
      background: transparent;
      font-size: 13px;
      caret-color: var(--lx-accent);
      &::placeholder { color: var(--lx-muted); }
    }
    button.retry { width: auto; }
    button {
      flex: none;
      padding: 6px;
      width: 26px;
      height: 26px;
      display: grid;
      place-items: center;
      border: none;
      cursor: pointer;
      border-radius: 6px;
      background: transparent;
      color: var(--lx-muted);
      &:hover { background: var(--lx-hover); }
    }
  }
  .list {
    max-height: calc(100vh - var(--lx-tool-height) - var(--lx-player-height) - 74px);
    font-size: 13px;

    position: relative;


    .row {
      height: 54px;
      box-sizing: border-box;
      align-items: center;
      position: relative;
      cursor: pointer;
      padding: 10px 12px;
      transition: background-color .2s ease;
      line-height: 1.3;
      // overflow: hidden;
      display: flex;
      flex-flow: row nowrap;

      &.select {
        background-color: var(--lx-selected);
      }
      border-radius: 4px;
      // &:last-child {
      //   border-bottom-left-radius: 4px;
      //   border-bottom-right-radius: 4px;
      // }
    }
  }
}

.count { color: var(--lx-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.text {
  flex: auto;
  .mixin-ellipsis-1();
}
.albumName {
  font-size: 12px;
  opacity: 0.6;
  .mixin-ellipsis-1();
}
.source {
  flex: none;
  font-size: 12px;
  opacity: 0.5;
  padding: 0 5px;
  display: flex;
  align-items: center;
  // transform: rotate(45deg);
  // background-color:
}

</style>
