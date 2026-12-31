<template>
  <component
    :is="containerEl"
    ref="dom_scrollContainer"
    :class="containerClass"
    tabindex="0"
    :style="flow ? undefined : scrollStyle"
  >
    <component :is="contentEl" :class="contentClass" :style="contentStyle">
      <div v-for="item in renderedViews" :key="item.key" :style="item.style">
        <slot name="default" v-bind="{ item: item.item, index: item.index }" />
      </div>
    </component>
    <slot name="footer" />
  </component>
</template>

<script>
import {
  computed,
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
} from 'vue'

const easeInOutQuad = (t, b, c, d) => {
  t /= d / 2
  if (t < 1) return (c / 2) * t * t + b
  t--
  return (-c / 2) * (t * (t - 2) - 1) + b
}
const handleScroll = (element, to, duration = 300, callback = () => {}, onCancel = () => {}) => {
  if (!element) { callback(); return }
  const start = element.scrollTop || element.scrollY || 0
  let cancel = false
  if (to > start) {
    let maxScrollTop = element.scrollHeight - element.clientHeight
    if (to > maxScrollTop) to = maxScrollTop
  } else if (to < start) {
    if (to < 0) to = 0
  } else { callback(); return }
  const change = to - start
  const increment = 10
  if (!change) { callback(); return }

  let currentTime = 0
  let val
  let cancelCallback

  const animateScroll = () => {
    currentTime += increment
    val = parseInt(easeInOutQuad(currentTime, start, change, duration))
    if (element.scrollTo) {
      element.scrollTo(0, val)
    } else {
      element.scrollTop = val
    }
    if (currentTime < duration) {
      if (cancel) {
        cancelCallback?.()
        onCancel()
        return
      }
      window.setTimeout(animateScroll, increment)
    } else {
      callback()
    }
  }
  animateScroll()
  return (callback) => {
    cancelCallback = callback
    cancel = true
  }
}

export default {
  name: 'VirtualizedList',
  props: {
    flow: Boolean,
    containerEl: {
      type: String,
      default: 'div',
    },
    containerClass: {
      type: String,
      default: 'virtualized-list',
    },
    contentEl: {
      type: String,
      default: 'div',
    },
    contentClass: {
      type: String,
      default: 'virtualized-list-content',
    },
    itemHeight: {
      type: Number,
      required: true,
    },
    keyName: {
      type: String,
      required: true,
    },
    list: {
      type: Array,
      required: true,
    },
  },
  emits: ['scroll'],
  setup(props, { emit }) {
    const scrollStyle = 'outline: none; height: 100%; overflow-y: auto; position: relative; display: block; contain: strict;'
    const dom_scrollContainer = ref(null)
    const range = ref([0, 0])
    let cancelScroll = null
    let isAutoScrolling = false
    let scrollToValue = 0
    let observer
    // Keep only the visible rows and a small buffer on either side.
    const renderedViews = computed(() => {
      const [start, end] = props.flow ? [0, props.list.length] : range.value
      return props.list.slice(start, end).map((item, offset) => {
        const index = start + offset
        const style = props.flow ? undefined : {
          position: 'absolute',
          left: 0,
          right: 0,
          top: index * props.itemHeight + 'px',
          height: props.itemHeight + 'px',
        }
        return { item, index, style, key: item[props.keyName] }
      })
    })
    const updateView = () => {
      const el = dom_scrollContainer.value
      if (!el || props.flow || !props.itemHeight) return
      const first = Math.floor(el.scrollTop / props.itemHeight)
      const last = Math.ceil((el.scrollTop + el.clientHeight) / props.itemHeight)
      const buffer = Math.max(4, Math.ceil((last - first) / 2))
      const [start, end] = range.value
      if (first >= start + 2 && last <= end - 2 && end - start <= 3 * (last - first + 2)) return
      const next = [Math.max(0, first - buffer), Math.min(props.list.length, last + buffer)]
      if (next[0] !== start || next[1] !== end) range.value = next
    }
    // Native scroll events are frame-aligned. Vue batches the range change before paint.
    const onScroll = event => {
      updateView()
      emit('scroll', event)
    }

    const scrollTo = (scrollTop, animate = false, onScrollEnd) => {
      const el = dom_scrollContainer.value
      if (!el) return
      if (Math.abs(scrollTop - el.scrollTop) > el.clientHeight * 3 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) animate = false
      if (onScrollEnd) {
        void new Promise(resolve => {
          if (cancelScroll) {
            cancelScroll(resolve)
          } else {
            resolve()
          }
        }).then(() => {
          if (!dom_scrollContainer.value) return
          if (animate) {
            isAutoScrolling = true
            scrollToValue = scrollTop
            cancelScroll = handleScroll(dom_scrollContainer.value, scrollTop, 300, () => {
              cancelScroll = null
              isAutoScrolling = false
              onScrollEnd(true)
            }, () => {
              cancelScroll = null
              isAutoScrolling = false
              onScrollEnd('canceled')
            })
          } else {
            dom_scrollContainer.value.scrollTop = scrollTop
            updateView()
            onScrollEnd(true)
          }
        })
      } else {
        dom_scrollContainer.value.scrollTo({
          top: scrollTop,
          behavior: animate ? 'smooth' : 'instant',
        })
        updateView()
      }
    }

    const scrollToIndex = (index, offset = 0, animate = false, onScrollEnd) => {
      scrollTo(Math.max(index * props.itemHeight + offset, 0), animate, onScrollEnd)
    }

    const getScrollTop = () => {
      return isAutoScrolling ? scrollToValue : dom_scrollContainer.value.scrollTop
    }

    const contentStyle = computed(() => props.flow ? undefined : {
      display: 'block', height: props.list.length * props.itemHeight + 'px',
    })
    watch(() => props.list, () => { cancelScroll?.() })
    watch([() => props.itemHeight, () => props.list.length, () => props.list], updateView, { flush: 'post' })
    onMounted(() => {
      if (props.flow) return
      const el = dom_scrollContainer.value
      el.addEventListener('scroll', onScroll, { passive: true })
      observer = new ResizeObserver(updateView)
      observer.observe(el)
      updateView()
    })
    onBeforeUnmount(() => {
      observer?.disconnect()
      dom_scrollContainer.value?.removeEventListener('scroll', onScroll)
      if (cancelScroll) cancelScroll()
    })

    return {
      renderedViews,
      scrollStyle,
      dom_scrollContainer,
      contentStyle,
      scrollTo,
      scrollToIndex,
      getScrollTop,
    }
  },
}
</script>
