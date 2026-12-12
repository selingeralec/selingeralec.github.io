import { RENDER, SIMULATE, VERTEX } from './shaders'

export type FlowOptions = {
  /** Four hex colours: deep base, main tone, highlight, accent. */
  colors: [string, string, string, string]
}

export type Flow = {
  /** Pointer position in CSS pixels relative to the canvas. */
  pointerMove(x: number, y: number): void
  pointerLeave(): void
  resize(): void
  setRunning(running: boolean): void
  /** Draw a single frame without simulating (for reduced motion). */
  renderStill(): void
  destroy(): void
}

type Vec2 = [number, number]
type Force = { from: Vec2; to: Vec2; radius: number; force: Vec2 }
type Target = { texture: WebGLTexture; framebuffer: WebGLFramebuffer }

const SIM_CELL_PX = 8 // CSS pixels per simulation cell; the field is smooth, so it can be coarse
const STEP = 1 / 60 // fixed timestep, so 120 Hz screens don't run the field at double speed
const MAX_STEPS_PER_FRAME = 3
const DECAY = 0.975 // per step: a push fades over roughly a second
const POINTER_RADIUS = 0.15 // uv units (fraction of section height)
const POINTER_GAIN = 1.8
const MAX_DPR = 1.5

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function compileProgram(gl: WebGL2RenderingContext, fragmentSource: string) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader compile failed')
    }
    return shader
  }
  const program = gl.createProgram()!
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource))
  gl.bindAttribLocation(program, 0, 'a_pos')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Program link failed')
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  return { program, uniform }
}

/** Returns null when WebGL2 or float render targets are unavailable. */
export function createFlow(canvas: HTMLCanvasElement, options: FlowOptions): Flow | null {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!context || !context.getExtension('EXT_color_buffer_float')) return null
  const gl: WebGL2RenderingContext = context

  let sim: ReturnType<typeof compileProgram>
  let draw: ReturnType<typeof compileProgram>
  try {
    sim = compileProgram(gl, SIMULATE)
    draw = compileProgram(gl, RENDER)
  } catch (error) {
    console.warn('Flow effect disabled:', error)
    return null
  }

  const vao = gl.createVertexArray()
  const buffer = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const colors = new Float32Array(options.colors.flatMap(hexToRgb))

  let cssWidth = 1
  let cssHeight = 1
  let simWidth = 0
  let simHeight = 0
  let targets: Target[] = []
  let read = 0

  let pointer: Vec2 | null = null
  let lastInjected: Vec2 | null = null

  let running = false
  let frame = 0
  let lastTime = 0
  let accumulator = 0
  let elapsed = 0

  function createTarget(): Target {
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simWidth, simHeight, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const framebuffer = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    return { texture, framebuffer }
  }

  function releaseTargets() {
    for (const t of targets) {
      gl.deleteTexture(t.texture)
      gl.deleteFramebuffer(t.framebuffer)
    }
    targets = []
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    cssWidth = Math.max(1, rect.width)
    cssHeight = Math.max(1, rect.height)
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    canvas.width = Math.round(cssWidth * dpr)
    canvas.height = Math.round(cssHeight * dpr)

    const w = Math.max(2, Math.ceil(cssWidth / SIM_CELL_PX))
    const h = Math.max(2, Math.ceil(cssHeight / SIM_CELL_PX))
    if (w !== simWidth || h !== simHeight) {
      simWidth = w
      simHeight = h
      releaseTargets()
      targets = [createTarget(), createTarget()]
      read = 0
    }
    if (!running) render()
  }

  const toUv = (x: number, y: number): Vec2 => [x / cssWidth, 1 - y / cssHeight]

  /** A slow figure-of-eight "ghost" stir keeps the gradient moving when nobody is interacting. */
  function ambientForce(): Force {
    const t = elapsed * 0.18
    const at = (s: number): Vec2 => [0.5 + 0.32 * Math.sin(s), 0.5 + 0.22 * Math.sin(s * 2)]
    const from = at(t - STEP * 0.18)
    const to = at(t)
    return { from, to, radius: 0.16, force: [(to[0] - from[0]) * 1.2, (to[1] - from[1]) * 1.2] }
  }

  function pointerForce(): Force | null {
    if (!pointer || !lastInjected) return null
    const from = lastInjected
    const to = pointer
    lastInjected = pointer
    if (from[0] === to[0] && from[1] === to[1]) return null
    return {
      from,
      to,
      radius: POINTER_RADIUS,
      force: [(to[0] - from[0]) * POINTER_GAIN, (to[1] - from[1]) * POINTER_GAIN],
    }
  }

  function simulate() {
    const forces = [pointerForce(), ambientForce()].filter((f): f is Force => f !== null)
    const seg = new Float32Array(8)
    const radius = new Float32Array(2)
    const force = new Float32Array(4)
    forces.forEach((f, i) => {
      seg.set([...f.from, ...f.to], i * 4)
      radius[i] = f.radius
      force.set(f.force, i * 2)
    })

    const source = targets[read]
    const dest = targets[1 - read]
    gl.useProgram(sim.program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.framebuffer)
    gl.viewport(0, 0, simWidth, simHeight)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, source.texture)
    gl.uniform1i(sim.uniform('u_state'), 0)
    gl.uniform2f(sim.uniform('u_texel'), 1 / simWidth, 1 / simHeight)
    gl.uniform1f(sim.uniform('u_aspect'), cssWidth / cssHeight)
    gl.uniform1f(sim.uniform('u_decay'), DECAY)
    gl.uniform4fv(sim.uniform('u_seg'), seg)
    gl.uniform1fv(sim.uniform('u_radius'), radius)
    gl.uniform2fv(sim.uniform('u_force'), force)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    read = 1 - read
  }

  function render() {
    if (!targets.length) return
    gl.useProgram(draw.program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, targets[read].texture)
    gl.uniform1i(draw.uniform('u_state'), 0)
    gl.uniform2f(draw.uniform('u_resolution'), canvas.width, canvas.height)
    gl.uniform1f(draw.uniform('u_time'), elapsed)
    gl.uniform3fv(draw.uniform('u_colors'), colors)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function tick(now: number) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : STEP
    lastTime = now
    elapsed += dt
    accumulator += dt

    let steps = 0
    while (accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
      simulate()
      accumulator -= STEP
      steps++
    }
    if (steps === MAX_STEPS_PER_FRAME) accumulator = 0

    render()
    frame = requestAnimationFrame(tick)
  }

  resize()

  return {
    pointerMove(x, y) {
      pointer = toUv(x, y)
      if (!lastInjected) lastInjected = pointer
    },
    pointerLeave() {
      pointer = null
      lastInjected = null
    },
    resize,
    setRunning(next) {
      if (next === running) return
      running = next
      if (running) {
        lastTime = 0
        frame = requestAnimationFrame(tick)
      } else {
        cancelAnimationFrame(frame)
      }
    },
    renderStill() {
      elapsed = 12
      render()
    },
    destroy() {
      cancelAnimationFrame(frame)
      running = false
      releaseTargets()
      gl.deleteProgram(sim.program)
      gl.deleteProgram(draw.program)
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
    },
  }
}
