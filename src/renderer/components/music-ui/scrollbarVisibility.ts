const scrollableOverflow = /^(auto|scroll|overlay)$/

export function createScrollbarVisibility(root: Element) {
  const tracked = new Set<HTMLElement>()
  const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()
  const clearTimer = (element: HTMLElement) => {
    const timer = timers.get(element)
    if (timer) clearTimeout(timer)
    timers.delete(element)
  }

  const updateElement = (element: Element) => {
    if (!(element instanceof HTMLElement)) return
    const style = window.getComputedStyle(element)
    const hasScrollableAxis = scrollableOverflow.test(style.overflowY) || scrollableOverflow.test(style.overflowX)
    const overflows = (scrollableOverflow.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1) ||
      (scrollableOverflow.test(style.overflowX) && element.scrollWidth > element.clientWidth + 1)

    if (hasScrollableAxis) {
      if (!tracked.has(element)) {
        tracked.add(element)
        resizeObserver.observe(element)
      }
    } else if (tracked.has(element)) {
      tracked.delete(element)
      resizeObserver.unobserve(element)
    }

    if (overflows && hasScrollableAxis) element.classList.add('lx-scrollable')
    else {
      element.classList.remove('lx-scrollable', 'lx-scrollbar-active')
      clearTimer(element)
    }
  }

  const refreshAncestors = (element: Element | null) => {
    let current = element
    while (current && root.contains(current)) {
      updateElement(current)
      if (current === root) break
      current = current.parentElement
    }
  }

  const scanSubtree = (node: Node) => {
    if (!(node instanceof Element)) return
    updateElement(node)
    for (const element of node.querySelectorAll('*')) updateElement(element)
  }

  const cleanupSubtree = (node: Node) => {
    if (!(node instanceof Element)) return
    const elements = [node, ...node.querySelectorAll('*')]
    for (const element of elements) {
      if (!(element instanceof HTMLElement) || !tracked.has(element)) continue
      tracked.delete(element)
      resizeObserver.unobserve(element)
      element.classList.remove('lx-scrollable', 'lx-scrollbar-active')
      clearTimer(element)
    }
  }

  const showScrollbar = (element: HTMLElement) => {
    if (!element.classList.contains('lx-scrollable')) updateElement(element)
    if (!element.classList.contains('lx-scrollable')) return
    element.classList.add('lx-scrollbar-active')
    clearTimer(element)
    timers.set(element, setTimeout(() => {
      element.classList.remove('lx-scrollbar-active')
      timers.delete(element)
    }, 700))
  }

  const onScroll = (event: Event) => {
    if (event.target instanceof HTMLElement) showScrollbar(event.target)
  }
  const onResize = () => {
    for (const element of tracked) updateElement(element)
  }

  let mutationFrame = 0
  const addedNodes = new Set<Node>()
  const removedNodes = new Set<Node>()
  const changedTargets = new Set<Element>()

  const flushMutations = () => {
    mutationFrame = 0
    for (const node of removedNodes) cleanupSubtree(node)

    // A Vue render can report several nested additions in one observer batch.
    // Scanning only the outermost added subtrees avoids repeatedly walking the
    // same newly-rendered list/modal tree.
    const addedRoots = [...addedNodes].filter(node => {
      if (!(node instanceof Element)) return false
      let parent = node.parentElement
      while (parent && root.contains(parent)) {
        if (addedNodes.has(parent)) return false
        parent = parent.parentElement
      }
      return true
    })
    for (const node of addedRoots) scanSubtree(node)
    for (const target of changedTargets) refreshAncestors(target)

    addedNodes.clear()
    removedNodes.clear()
    changedTargets.clear()
  }

  const resizeObserver = new ResizeObserver(entries => {
    for (const { target } of entries) updateElement(target)
  })
  const mutationObserver = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.removedNodes) removedNodes.add(node)
        for (const node of record.addedNodes) addedNodes.add(node)
        if (record.target instanceof Element) changedTargets.add(record.target)
      } else if (record.target instanceof Element) {
        if (record.attributeName === 'class') {
          // Adding/removing our own state classes is not a layout mutation.
          // Ignore those records so observing a container never schedules work
          // for its own scrollbar-state update.
          const withoutScrollbarState = (value: string) => value.split(/\s+/).filter(Boolean).filter(name => name !== 'lx-scrollable' && name !== 'lx-scrollbar-active').sort().join(' ')
          const previous = withoutScrollbarState(record.oldValue ?? '')
          const current = withoutScrollbarState(record.target.getAttribute('class') ?? '')
          if (previous === current) continue
        }
        changedTargets.add(record.target)
      }
    }
    if ((addedNodes.size || removedNodes.size || changedTargets.size) && !mutationFrame) {
      mutationFrame = window.requestAnimationFrame(flushMutations)
    }
  })

  // Initialize observers before the first scan: updateElement can register a
  // scrollable element with ResizeObserver during that scan.
  scanSubtree(root)
  mutationObserver.observe(root, { attributes: true, attributeOldValue: true, childList: true, subtree: true, attributeFilter: ['class', 'style'] })
  document.addEventListener('scroll', onScroll, { capture: true, passive: true })
  window.addEventListener('resize', onResize, { passive: true })

  return () => {
    mutationObserver.disconnect()
    if (mutationFrame) window.cancelAnimationFrame(mutationFrame)
    resizeObserver.disconnect()
    document.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', onResize)
    for (const element of tracked) {
      clearTimer(element)
      element.classList.remove('lx-scrollable', 'lx-scrollbar-active')
    }
    tracked.clear()
  }
}
