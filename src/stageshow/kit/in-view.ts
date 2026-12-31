const ENOUGH = 0.6

/**
 * Calls back with whether enough of `el` is showing: 60% of it, or 60% of the
 * window when it's too tall to fit, such as on a phone held sideways.
 */
export function watchInView(el: Element, onChange: (inView: boolean) => void) {
  const io = new IntersectionObserver((entries) => {
    const { intersectionRatio, intersectionRect, rootBounds } = entries[entries.length - 1]
    onChange(intersectionRatio >= ENOUGH || (!!rootBounds && intersectionRect.height >= rootBounds.height * ENOUGH))
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) })
  io.observe(el)
  return () => io.disconnect()
}
