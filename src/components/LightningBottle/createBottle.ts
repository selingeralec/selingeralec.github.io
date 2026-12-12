/**
 * Lightning in a bottle, drawn in ASCII on a 2D canvas.
 *
 * Everything lives on a character grid. Each frame, lightning bolts are drawn
 * into a brightness field that fades over a few frames (the afterglow); each
 * cell then becomes a character from a density ramp, coloured by brightness.
 * The flask outline comes from a distance function, so its glyphs (| / \ _)
 * follow the shape's curve.
 */

export type Bottle = {
  resize(): void
  setRunning(running: boolean): void
  /** Draw one representative frame without animating (reduced motion). */
  renderStill(): void
  destroy(): void
}

const FPS = 30 // a slightly choppy rate suits ASCII, and halves the work
const RAMP = ' .:-=+*#%@'
const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
const DECAY = 0.58 // brightness kept per frame: the afterglow

/** Brightness to colour: dim indigo gas, violet glow, teal arcs, near-white cores. */
const STOPS: [number, [number, number, number]][] = [
  [0, [42, 52, 120]],
  [0.25, [106, 71, 238]],
  [0.55, [164, 143, 247]],
  [0.78, [79, 209, 187]],
  [1, [236, 255, 250]],
]
const LEVELS = 24
const COLORS = Array.from({ length: LEVELS }, (_, i) => {
  const b = i / (LEVELS - 1)
  let k = 0
  while (k < STOPS.length - 2 && STOPS[k + 1][0] < b) k++
  const [b0, c0] = STOPS[k]
  const [b1, c1] = STOPS[k + 1]
  const t = Math.min(1, Math.max(0, (b - b0) / (b1 - b0)))
  return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * t)).join(',')})`
})
const GLASS = 'rgb(92, 99, 122)'
const CORK = 'rgb(138, 112, 90)'

type Cell = 'empty' | 'inside' | 'glass' | 'cork'
type Bolt = { angle: number; drift: number; life: number; intensity: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a)

export function createBottle(container: HTMLElement): Bottle | null {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  const context = canvas.getContext('2d')
  if (!context) return null
  const ctx: CanvasRenderingContext2D = context
  container.append(canvas)

  // Grid state, rebuilt on resize. Geometry works in "iso" units: one unit is a
  // cell's width, and a row is `aspect` units tall, so circles come out round.
  let cols = 0
  let rows = 0
  let cellW = 0
  let cellH = 0
  let aspect = 1.6
  let kind: Cell[] = []
  let glyph: string[] = []
  let field = new Float32Array(0)
  /** Per cell, the stroke glyph of the brightest bolt through it this frame. */
  let stroke: string[] = []
  let flask = { cx: 0, cy: 0, r: 0, neckTop: 0, neckHalf: 0, base: 0 }

  // --- geometry ---------------------------------------------------------------

  /** Signed distance to the flask's outer surface: a sphere plus a neck. */
  function distance(x: number, y: number) {
    const { cx, cy, r, neckTop, neckHalf } = flask
    const sphere = Math.hypot(x - cx, y - cy) - r
    const neckMid = (neckTop + cy) / 2
    const dx = Math.abs(x - cx) - neckHalf
    const dy = Math.abs(y - neckMid) - (cy - neckTop) / 2
    const neck = Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
    return Math.min(sphere, neck)
  }

  function outlineGlyph(x: number, y: number) {
    const e = 0.5
    const nx = distance(x + e, y) - distance(x - e, y)
    const ny = distance(x, y + e) - distance(x, y - e)
    const len = Math.hypot(nx, ny) || 1
    const ax = nx / len
    const ay = ny / len
    if (Math.abs(ay) > 0.9) return ay > 0 ? '_' : '-'
    if (Math.abs(ax) > 0.88) return '|'
    return ax * ay < 0 ? '\\' : '/'
  }

  function build() {
    const rect = container.getBoundingClientRect()
    const width = Math.max(1, rect.width)
    const height = Math.max(1, rect.height)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    cols = width < 420 ? 48 : 64
    ctx.font = `100px ${FONT}`
    const charRatio = ctx.measureText('M').width / 100
    cellW = width / cols
    const fontSize = cellW / charRatio
    cellH = fontSize * 1.02
    rows = Math.floor(height / cellH)
    aspect = cellH / cellW
    ctx.font = `${fontSize}px ${FONT}`
    ctx.textBaseline = 'top'

    const isoHeight = rows * aspect
    const r = Math.min(cols * 0.36, isoHeight * 0.3)
    const cy = isoHeight * 0.6
    flask = {
      cx: cols / 2,
      cy,
      r,
      neckTop: cy - r - r * 0.42,
      neckHalf: r * 0.27,
      base: cy + r,
    }

    kind = new Array(cols * rows).fill('empty')
    glyph = new Array(cols * rows).fill(' ')
    field = new Float32Array(cols * rows)
    stroke = new Array(cols * rows).fill('')

    const inside = (c: number, rw: number) => distance(c + 0.5, (rw + 0.5) * aspect) <= 0
    for (let rw = 0; rw < rows; rw++) {
      for (let c = 0; c < cols; c++) {
        const i = rw * cols + c
        const x = c + 0.5
        const y = (rw + 0.5) * aspect
        if (!inside(c, rw)) continue
        // The neck is open at the top: the cork sits there instead of glass.
        if (y < flask.neckTop + aspect * 1.2) {
          kind[i] = 'empty'
          continue
        }
        const edge =
          (c === 0 || !inside(c - 1, rw)) ||
          (c === cols - 1 || !inside(c + 1, rw)) ||
          (rw === rows - 1 || !inside(c, rw + 1)) ||
          (rw > 0 && !inside(c, rw - 1) && y > flask.neckTop + aspect * 2)
        if (edge) {
          kind[i] = 'glass'
          glyph[i] = outlineGlyph(x, y)
        } else kind[i] = 'inside'
      }
    }

    // A lip around the mouth, and the cork pushed into it.
    const lipRow = Math.floor(flask.neckTop / aspect + 1.2)
    const half = flask.neckHalf
    for (let c = 0; c < cols; c++) {
      const dx = Math.abs(c + 0.5 - flask.cx)
      if (dx <= half + 1 && lipRow >= 0 && lipRow < rows) {
        kind[lipRow * cols + c] = 'glass'
        glyph[lipRow * cols + c] = dx > half ? (c < flask.cx ? '(' : ')') : '='
      }
      for (let k = 1; k <= 3; k++) {
        const rw = lipRow - k
        if (rw < 0 || dx > half - 0.4 + (k === 3 ? -0.6 : 0)) continue
        kind[rw * cols + c] = 'cork'
        glyph[rw * cols + c] = k === 3 ? '_' : dx > half - 1.5 ? '|' : '#'
      }
    }

    // A glint on the upper-left of the glass.
    for (let a = 3.55; a < 4.25; a += 0.06) {
      const c = Math.floor(flask.cx + Math.cos(a) * (flask.r - 2.2))
      const rw = Math.floor((flask.cy + Math.sin(a) * (flask.r - 2.2)) / aspect)
      const i = rw * cols + c
      if (kind[i] === 'inside') glyph[i] = 'glint'
    }
  }

  // --- lightning -----------------------------------------------------------------

  const bolts: Bolt[] = []
  const pointer = { x: 0, y: 0, near: 0, active: false }
  let strike = 0 // frames left in a big strike
  let nextStrike = rand(2.5, 5)
  let flash = 0

  function spawnBolt(): Bolt {
    return { angle: rand(0, Math.PI * 2), drift: rand(-0.05, 0.05), life: Math.floor(rand(8, 40)), intensity: rand(0.75, 1.05) }
  }

  function addLight(c: number, rw: number, value: number, glyphForStroke = '') {
    if (c < 0 || rw < 0 || c >= cols || rw >= rows) return
    const i = rw * cols + c
    if (kind[i] !== 'inside') return
    if (field[i] < value) {
      field[i] = value
      if (glyphForStroke) stroke[i] = glyphForStroke
    }
  }

  /** The character a bolt uses for a segment, from its on-screen direction. */
  function strokeGlyph(dx: number, dy: number) {
    const angle = Math.atan2(dy / aspect, dx) // in screen space, where rows are taller than columns
    const a = ((angle % Math.PI) + Math.PI) % Math.PI // fold to [0, π)
    if (a < Math.PI / 8 || a > (7 * Math.PI) / 8) return '-'
    if (a < (3 * Math.PI) / 8) return '\\'
    if (a < (5 * Math.PI) / 8) return '|'
    return '/'
  }

  /** Midpoint displacement: a jagged path between two points, with forks. */
  function drawBolt(x0: number, y0: number, x1: number, y1: number, intensity: number, depth: number, branch = true) {
    const points: [number, number][] = [
      [x0, y0],
      [x1, y1],
    ]
    let spread = Math.hypot(x1 - x0, y1 - y0) * 0.28
    for (let d = 0; d < depth; d++) {
      for (let k = points.length - 1; k > 0; k--) {
        const [ax, ay] = points[k - 1]
        const [bx, by] = points[k]
        const len = Math.hypot(bx - ax, by - ay) || 1
        const off = rand(-spread, spread)
        points.splice(k, 0, [(ax + bx) / 2 + (-(by - ay) / len) * off, (ay + by) / 2 + ((bx - ax) / len) * off])
      }
      spread *= 0.55
    }

    for (let k = 1; k < points.length; k++) {
      const [ax, ay] = points[k - 1]
      const [bx, by] = points[k]
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2)
      const ch = strokeGlyph(bx - ax, by - ay)
      for (let s = 0; s <= steps; s++) {
        const x = ax + ((bx - ax) * s) / steps
        const y = ay + ((by - ay) * s) / steps
        const c = Math.floor(x)
        const rw = Math.floor(y / aspect)
        addLight(c, rw, intensity, ch)
        addLight(c - 1, rw, intensity * 0.22)
        addLight(c + 1, rw, intensity * 0.22)
        addLight(c, rw - 1, intensity * 0.14)
        addLight(c, rw + 1, intensity * 0.14)
      }
      // Occasional forks that fizzle out.
      if (branch && Math.random() < 0.07 && k > 2) {
        const a = Math.atan2(by - ay, bx - ax) + rand(-1.1, 1.1)
        const l = rand(2, 6)
        drawBolt(bx, by, bx + Math.cos(a) * l, by + Math.sin(a) * l, intensity * 0.6, 3, false)
      }
    }
  }

  function step() {
    for (let i = 0; i < field.length; i++) {
      field[i] *= DECAY
      if (field[i] < 0.3) stroke[i] = ''
    }
    const { cx, cy, r } = flask
    const reach = r - 1.4

    // Wandering bolts from the core to the glass.
    while (bolts.length < 3) bolts.push(spawnBolt())
    for (let b = bolts.length - 1; b >= 0; b--) {
      const bolt = bolts[b]
      bolt.angle += bolt.drift + rand(-0.04, 0.04)
      if (--bolt.life <= 0) {
        bolts[b] = spawnBolt()
        continue
      }
      // Flicker: skip some frames entirely.
      if (Math.random() < 0.22) continue
      drawBolt(cx, cy, cx + Math.cos(bolt.angle) * reach, cy + Math.sin(bolt.angle) * reach, bolt.intensity, 5)
    }

    // Like a plasma globe, a bolt reaches for the cursor when it's near the glass.
    if (pointer.near > 0.05) {
      const angle = Math.atan2(pointer.y - cy, pointer.x - cx)
      const jitter = rand(-0.08, 0.08)
      if (Math.random() < 0.85) {
        drawBolt(cx, cy, cx + Math.cos(angle + jitter) * reach, cy + Math.sin(angle + jitter) * reach, 0.8 + 0.4 * pointer.near, 5)
      }
    }

    // Now and then, a big strike down the neck.
    nextStrike -= 1 / FPS
    if (nextStrike <= 0) {
      strike = Math.floor(rand(4, 8))
      nextStrike = rand(3.5, 7)
    }
    if (strike > 0) {
      strike--
      flash = 1
      drawBolt(cx + rand(-1, 1), flask.neckTop + aspect * 2.5, cx, cy, 1.25, 6)
      for (let k = 0; k < 2; k++) {
        const a = rand(0, Math.PI * 2)
        drawBolt(cx, cy, cx + Math.cos(a) * reach, cy + Math.sin(a) * reach, 1.1, 5)
      }
    }
    flash *= 0.7

    // The core: a small pulsing orb.
    const pulse = 0.85 + Math.sin(performance.now() / 180) * 0.1 + Math.random() * 0.1
    const coreR = 2.4
    for (let rw = Math.floor((cy - coreR) / aspect); rw <= Math.ceil((cy + coreR) / aspect); rw++) {
      for (let c = Math.floor(cx - coreR); c <= Math.ceil(cx + coreR); c++) {
        const d = Math.hypot(c + 0.5 - cx, (rw + 0.5) * aspect - cy) / coreR
        if (d >= 1) continue
        addLight(c, rw, (1 - d * d) * pulse * 1.1)
        // The orb draws as dense ramp characters, not bolt strokes.
        if (c >= 0 && rw >= 0 && c < cols && rw < rows) stroke[rw * cols + c] = ''
      }
    }
  }

  // --- drawing ---------------------------------------------------------------------

  const buckets: number[][] = Array.from({ length: LEVELS }, () => [])

  function draw(time: number) {
    const width = canvas.width / Math.min(window.devicePixelRatio || 1, 2)
    const height = canvas.height / Math.min(window.devicePixelRatio || 1, 2)
    ctx.clearRect(0, 0, width, height)
    for (const bucket of buckets) bucket.length = 0

    const t = time / 1000
    const glassLight: number[] = []
    for (let rw = 0; rw < rows; rw++) {
      for (let c = 0; c < cols; c++) {
        const i = rw * cols + c
        const k = kind[i]
        if (k === 'inside') {
          // Faint swirling gas gives the bottle volume.
          // Wisps of gas: only the peaks of a slow interference pattern show.
          const wave =
            Math.sin(c * 0.33 + t * 1.1) * Math.sin(rw * 0.4 - t * 0.8) + 0.6 * Math.sin((c - rw) * 0.19 + t * 1.7)
          const gas = Math.max(0, wave - 0.55) * 0.14
          let b = Math.min(1, field[i] + Math.max(0, gas) + flash * 0.1)
          if (glyph[i] === 'glint') b = Math.max(b, 0.22)
          if (b > 0.035) buckets[Math.round(b * (LEVELS - 1))].push(i)
        } else if (k === 'glass') {
          glassLight.push(i)
        }
      }
    }

    for (let level = 0; level < LEVELS; level++) {
      const bucket = buckets[level]
      if (!bucket.length) continue
      ctx.fillStyle = COLORS[level]
      const b = level / (LEVELS - 1)
      for (const i of bucket) {
        const ch =
          stroke[i] && b > 0.45
            ? stroke[i]
            : glyph[i] === 'glint' && b < 0.3
              ? "'"
              : RAMP[Math.min(RAMP.length - 1, Math.max(1, Math.round(b * (RAMP.length - 1))))]
        ctx.fillText(ch, (i % cols) * cellW, Math.floor(i / cols) * cellH)
      }
    }

    // Glass catches the light near it.
    for (const i of glassLight) {
      const c = i % cols
      const rw = Math.floor(i / cols)
      let near = 0
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const j = (rw + dr) * cols + c + dc
        if (j >= 0 && j < field.length && kind[j] === 'inside') near = Math.max(near, field[j])
      }
      const lit = Math.min(1, near * 0.9 + flash * 0.35)
      ctx.fillStyle = lit > 0.25 ? COLORS[Math.round(Math.min(1, 0.45 + lit * 0.55) * (LEVELS - 1))] : GLASS
      ctx.fillText(glyph[i], c * cellW, rw * cellH)
    }

    ctx.fillStyle = CORK
    for (let i = 0; i < kind.length; i++) {
      if (kind[i] === 'cork') ctx.fillText(glyph[i], (i % cols) * cellW, Math.floor(i / cols) * cellH)
    }

    // A pool of light on the surface beneath, brighter during strikes.
    const baseRow = Math.ceil(flask.base / aspect)
    if (baseRow < rows) {
      const glow = 0.18 + flash * 0.5
      const half = flask.r * 0.75
      for (let c = Math.floor(flask.cx - half); c <= Math.ceil(flask.cx + half); c++) {
        const d = Math.abs(c + 0.5 - flask.cx) / half
        const b = glow * (1 - d * d)
        if (b < 0.04) continue
        ctx.fillStyle = COLORS[Math.round(Math.min(1, b) * (LEVELS - 1))]
        ctx.fillText(b > 0.3 ? '=' : b > 0.14 ? '-' : '.', c * cellW, baseRow * cellH)
      }
    }
  }

  // --- loop and input ----------------------------------------------------------------

  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    pointer.x = (event.clientX - rect.left) / cellW
    pointer.y = ((event.clientY - rect.top) / cellH) * aspect
    pointer.active = true
  }
  const onPointerLeave = () => {
    pointer.active = false
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onPointerLeave)

  let frame = 0
  let last = 0
  let carry = 0

  const tick = (now: number) => {
    carry += Math.min(0.25, (now - last) / 1000)
    last = now
    if (carry >= 1 / FPS) {
      carry %= 1 / FPS
      const d = Math.hypot(pointer.x - flask.cx, pointer.y - flask.cy) / flask.r
      const target = pointer.active && d < 1.6 ? 1 - Math.max(0, d - 1) / 0.6 : 0
      pointer.near += (target - pointer.near) * 0.3
      step()
      draw(now)
    }
    frame = requestAnimationFrame(tick)
  }

  function setRunning(running: boolean) {
    if (running && !frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    } else if (!running && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  function renderStill() {
    // Let a few frames accumulate so the still has bolts and afterglow in it.
    for (let k = 0; k < 6; k++) step()
    draw(0)
  }

  build()

  return {
    resize() {
      build()
      if (!frame) renderStill()
    },
    setRunning,
    renderStill,
    destroy() {
      setRunning(false)
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      canvas.remove()
    },
  }
}
