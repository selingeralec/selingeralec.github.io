/**
 * Scroll-scrubbed timelapse: frames are separate images drawn onto a canvas, so
 * playback is equally smooth forwards and backwards (a scrubbed <video> stutters
 * in reverse, because it can only decode forwards from a keyframe).
 *
 * Frames load coarse-to-fine (every 8th, then every 4th, …) so scrubbing works
 * almost at once and fills in to full smoothness. Until a frame arrives, the
 * nearest loaded one stands in. The shown frame eases towards the scroll
 * position rather than jumping, which smooths out wheel and trackpad steps.
 */

export type TimelapseSource = {
  count: number
  width: number
  height: number
  /** URL of frame `index` (0-based) in the given format. */
  url(index: number, format: 'avif' | 'webp'): string
}

export type Timelapse = {
  /** Start fetching frames (call as the timelapse nears the viewport). */
  load(): void
  /** Scroll progress through the timelapse, 0 to 1. */
  setProgress(progress: number): void
  /** Show one frame without scrubbing (reduced motion). */
  showStill(index: number): void
  setRunning(running: boolean): void
  destroy(): void
}

const EASE_MS = 90 // time constant of the easing towards the scroll position
const CONCURRENCY = 6
const NEIGHBOURS = 3 // frames either side of the current one kept decoded

export function createTimelapse(canvas: HTMLCanvasElement, source: TimelapseSource): Timelapse | null {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) return null
  const ctx: CanvasRenderingContext2D = context
  canvas.width = source.width
  canvas.height = source.height

  const last = source.count - 1
  const images: (HTMLImageElement | undefined)[] = new Array(source.count)
  const loaded: boolean[] = new Array(source.count).fill(false)
  let format: 'avif' | 'webp' = 'avif'

  let target = 0 // frame the scroll position asks for (fractional)
  let current = 0 // frame being shown, easing towards target (fractional)
  let drawn = -1 // index of the image actually on the canvas
  let running = false
  let frame = 0
  let lastTime = 0
  let destroyed = false
  let loadStarted = false

  /** Frame order: first and last, then every 8th, 4th, 2nd, then the rest. */
  function loadOrder(maxPass: number) {
    const order = [0, last]
    const seen = new Set(order)
    for (let step = 8; step >= maxPass; step /= 2) {
      for (let i = 0; i <= last; i += step) {
        if (!seen.has(i)) {
          seen.add(i)
          order.push(i)
        }
      }
    }
    return order
  }

  function fetchFrame(index: number) {
    return new Promise<void>((resolve) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (destroyed) return resolve()
        images[index] = img
        loaded[index] = true
        // A closer frame than the one on screen may have just arrived.
        if (index !== drawn && nearestLoaded(Math.round(current)) === index) draw(index)
        resolve()
      }
      img.onerror = () => resolve()
      img.src = source.url(index, format)
    })
  }

  /** Fetch a frame as AVIF; if that fails, switch every frame to WebP. */
  async function fetchFirst(index: number) {
    await fetchFrame(index)
    if (!loaded[index] && format === 'avif' && !destroyed) {
      format = 'webp'
      await fetchFrame(index)
    }
  }

  async function load() {
    if (loadStarted) return
    loadStarted = true
    await fetchFirst(0)
    // On Save-Data connections, stop at every 4th frame: still scrubs, at a third of the weight.
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const queue = loadOrder(saveData ? 4 : 1).slice(1)
    const worker = async () => {
      while (queue.length && !destroyed) await fetchFrame(queue.shift()!)
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  }

  function nearestLoaded(index: number) {
    for (let d = 0; d <= last; d++) {
      if (index - d >= 0 && loaded[index - d]) return index - d
      if (index + d <= last && loaded[index + d]) return index + d
    }
    return -1
  }

  function draw(index: number) {
    const img = images[index]
    if (!img) return
    ctx.drawImage(img, 0, 0, source.width, source.height)
    drawn = index
  }

  /** Ask the browser to have the frames around `index` decoded before they're needed. */
  function warm(index: number) {
    for (let i = Math.max(0, index - NEIGHBOURS); i <= Math.min(last, index + NEIGHBOURS); i++) {
      images[i]?.decode().catch(() => {})
    }
  }

  function render() {
    const index = nearestLoaded(Math.round(current))
    if (index !== -1 && index !== drawn) {
      draw(index)
      warm(index)
    }
  }

  function tick(time: number) {
    frame = 0
    const dt = lastTime ? Math.min(100, time - lastTime) : 16
    lastTime = time
    current += (target - current) * (1 - Math.exp(-dt / EASE_MS))
    if (Math.abs(target - current) < 0.01) current = target
    render()
    if (running && current !== target) frame = requestAnimationFrame(tick)
    else lastTime = 0
  }

  function schedule() {
    if (running && !frame) frame = requestAnimationFrame(tick)
  }

  return {
    load,
    setProgress(progress) {
      target = Math.min(1, Math.max(0, progress)) * last
      schedule()
    },
    showStill(index) {
      const still = Math.min(last, Math.max(0, Math.round(index)))
      current = target = still
      void fetchFirst(still).then(() => draw(still))
    },
    setRunning(next) {
      running = next
      if (running) schedule()
      else {
        cancelAnimationFrame(frame)
        frame = 0
        lastTime = 0
      }
    },
    destroy() {
      destroyed = true
      cancelAnimationFrame(frame)
      images.fill(undefined)
    },
  }
}
