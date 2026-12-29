"use client"

import { useEffect, useRef, useState } from "react"
import { Maximize, Minimize, Minus, Plus, Rotate3D, RotateCcw } from "lucide-react"
import s from "./Panorama.module.css"

const { PI, sin, cos, atan2, sqrt, min, max, floor } = Math
const TAU = 2 * PI
const limits = (n: number, a: number, b: number) => max(a, min(b, n))
const outpostViews = [
  { name: "Kitchen", yaw: -.57, pitch: -.17 },
  { name: "Bed", yaw: .88, pitch: -.22 },
  { name: "Porch", yaw: -2.51, pitch: -.11 },
  { name: "Table", yaw: -1.59, pitch: -.17 }
]
type Camera = { yaw: number, pitch: number, scale: number }
const outpost = {
  name: "The Outpost", panorama: "inside", still: "outpost",
  home: { yaw: .23, pitch: -.15, scale: 1 }, views: outpostViews,
}
const rooms = [
  {
    name: "Living", panorama: "vista-main-360", still: "vista-living",
    home: { yaw: 1.1, pitch: -.08, scale: 1 },
    views: [
      { name: "Kitchen", yaw: .86, pitch: -.09 },
      { name: "Nook", yaw: 1.76, pitch: -.10 },
      { name: "Porch", yaw: 3.09, pitch: -.07 },
      { name: "Lounge", yaw: -.32, pitch: -.20 },
    ],
  },
  {
    name: "Bedroom", panorama: "vista-bed-360", still: "vista-bedroom",
    home: { yaw: .69, pitch: -.13, scale: 1 },
    views: [
      { name: "Bed", yaw: .76, pitch: -.24 },
      { name: "Mural", yaw: 1.14, pitch: .10 },
      { name: "Window", yaw: 2.45, pitch: -.02 },
      { name: "Doorway", yaw: 0, pitch: -.08 },
    ],
  },
  {
    name: "Bath", panorama: "vista-bath-360", still: "vista-bath",
    home: { yaw: .39, pitch: -.18, scale: 1 },
    views: [
      { name: "Mirror", yaw: -.07, pitch: .05 },
      { name: "Vanity", yaw: .05, pitch: -.42 },
      { name: "Shower", yaw: 1.24, pitch: -.04 },
    ],
  },
  {
    name: "Deck", panorama: "vista-deck-360", still: "vista-deck",
    home: { yaw: -2.85, pitch: -.08, scale: 1 },
    views: [
      { name: "Court", yaw: 3.04, pitch: -.28 },
      { name: "Tipi", yaw: -2.60, pitch: .02 },
      { name: "Seating", yaw: -1.40, pitch: -.35 },
      { name: "Entry", yaw: -.12, pitch: -.09 },
    ],
  },
]
const commands = ["reset", "in", "out"] as const
type Command = (typeof commands)[number] | number

// Rectilinear camera on a spherical photo. Sample in short spans to minimize
// trigonometry while dragging. Horizontal coordinates wrap across the seam.
function project(src: ImageData, dest: ImageData, camera: Camera, moving: boolean) {
  const { width: w, height: h, data: dst } = dest
  const { width: sw, height: sh, data: pixels } = src
  const focal = max(w * .47, h * .62) * camera.scale
  const cp = cos(camera.pitch), sp = sin(camera.pitch)
  const center = camera.yaw * sw / TAU + sw * .5
  const stride = moving ? 8 : 4
  let destIndex = 0
  for (let y = 0; y < h; y++) {
    const yy = h * .5 - y - .5
    const forward = cp * focal - sp * yy
    const altitude = sp * focal + cp * yy
    let u = center + atan2(.5 - w * .5, forward) * sw / TAU
    let v = sh * (.5 - atan2(altitude, sqrt(forward * forward + (.5 - w * .5) ** 2)) / PI)
    for (let x = 0; x < w;) {
      const step = min(w - x, Math.abs(forward) < 3 && Math.abs(x - w * .5) < 14 ? 1 : stride)
      const xx = x + step + .5 - w * .5
      const nextU = center + atan2(xx, forward) * sw / TAU
      const nextV = sh * (.5 - atan2(altitude, sqrt(forward * forward + xx * xx)) / PI)
      let du = nextU - u
      if (du > sw * .5) du -= sw
      if (du < -sw * .5) du += sw
      du /= step
      const dv = (nextV - v) / step
      for (let j = 0; j < step; j++, u += du, v += dv, destIndex += 4) {
        const col = floor(u), row = min(sh - 2, max(0, floor(v)))
        const x0 = col < 0 ? col + sw : col >= sw ? col - sw : col
        const a = (row * sw + x0) * 4
        const b = x0 === sw - 1 ? a + 4 - sw * 4 : a + 4
        const fx = u - col, fy = min(1, max(0, v - row))
        for (let c = 0; c < 3; c++) {
          const top = pixels[a+c] + (pixels[b+c] - pixels[a+c]) * fx
          const bot = pixels[a+sw*4+c] + (pixels[b+sw*4+c] - pixels[a+sw*4+c]) * fx
          dst[destIndex+c] = top + (bot - top) * fy
        }
        dst[destIndex+3] = 255
      }
      u = nextU
      v = nextV
      x += step
    }
  }
}

export function Panorama({ cielo = false }: { cielo?: boolean }) {
  const [room, setRoom] = useState(0)
  const { name, panorama, still, home, views } = cielo ? rooms[room] : outpost
  const title = cielo ? "Cielo Vista" : "The Outpost"
  const ref = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const command = useRef<((key: Command) => void) | null>(null)
  const [state, setState] = useState<"loading"|"ready"|"error">("loading")
  const [wide, expand] = useState(false)
  const [chosen, select] = useState(-1)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: false })
    if (!ctx) { setState("error"); return }
    let src: ImageData | undefined, dest: ImageData | undefined
    const camera = { ...home }
    let disposed = false, tick = 0, rest = 0, tween = 0
    const gestures = new Map<number, [number,number]>()
    const image = new Image()
    const ready = () => {
      if (disposed || !src) return
      setState("ready")
      draw(false)
    }
    function draw(moving = true) {
      if (!src || !ctx || !canvas) return
      const d = min(window.devicePixelRatio || 1, (moving ? 595 : 1536) / max(canvas.clientWidth, canvas.clientHeight, 1))
      const w = max(1, Math.round(canvas.clientWidth * d)), h = max(1, Math.round(canvas.clientHeight * d))
      if (!dest || dest.width !== w || dest.height !== h) {
        canvas.width = w; canvas.height = h
        dest = ctx.createImageData(w, h)
      }
      camera.yaw = atan2(sin(camera.yaw), cos(camera.yaw))
      camera.pitch = limits(camera.pitch, -1.40, 1.40)
      camera.scale = limits(camera.scale, .83, 2.55)
      project(src, dest, camera, moving)
      ctx.putImageData(dest, 0, 0)
    }
    function redraw() {
      if (!tick) tick = requestAnimationFrame(() => { tick = 0; draw() })
      window.clearTimeout(rest)
      rest = window.setTimeout(() => draw(false), 125)
    }
    function stop() {
      cancelAnimationFrame(tween)
      tween = 0
    }
    function moveTo(target: Camera) {
      stop()
      const from = { ...camera }
      const turn = atan2(sin(target.yaw - from.yaw), cos(target.yaw - from.yaw))
      const start = performance.now()
      const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 430
      function step(now: number) {
        const progress = duration ? min(1, (now - start) / duration) : 1
        const fraction = progress * progress * (3 - 2 * progress)
        camera.yaw = from.yaw + turn * fraction
        camera.pitch = from.pitch + (target.pitch - from.pitch) * fraction
        camera.scale = from.scale + (target.scale - from.scale) * fraction
        redraw()
        if (progress < 1) tween = requestAnimationFrame(step)
      }
      step(start)
    }
    command.current = key => {
      select(typeof key === "number" ? key : -1)
      if (typeof key === "number") moveTo({ ...views[key], scale: 1 })
      else if (key === "reset") moveTo(home)
      else { stop(); camera.scale *= key === "in" ? 1.2 : 1/1.2; redraw() }
    }
    function down(e: PointerEvent) {
      if (e.button !== 0 || !canvas) return
      stop()
      canvas.setPointerCapture(e.pointerId)
      gestures.set(e.pointerId, [e.clientX, e.clientY])
    }
    function move(e: PointerEvent) {
      const a = gestures.get(e.pointerId)
      if (!a || !canvas) return
      const b = [e.clientX, e.clientY] as [number,number]
      const other = Array.from(gestures).find(([id]) => id !== e.pointerId)?.[1]
      gestures.set(e.pointerId, b)
      select(-1)
      if (other) {
        const distance = (p: number[]) => max(1, Math.hypot(other[0]-p[0], other[1]-p[1]))
        camera.scale *= distance(b) / distance(a)
      } else {
        const sensitivity = 1 / (max(canvas.clientWidth * .40, canvas.clientHeight * .52) * camera.scale)
        camera.yaw -= (b[0]-a[0]) * sensitivity
        camera.pitch += (b[1]-a[1]) * sensitivity
      }
      redraw()
    }
    function up(e: PointerEvent) { gestures.delete(e.pointerId) }
    function keydown(e: KeyboardEvent) {
      const turn = .16 / camera.scale
      stop()
      switch (e.key) {
        case "ArrowLeft": camera.yaw -= turn; break
        case "ArrowRight": camera.yaw += turn; break
        case "ArrowUp": camera.pitch += turn; break
        case "ArrowDown": camera.pitch -= turn; break
        case "Home": command.current?.("reset"); break
        case "+": case "=": command.current?.("in"); break
        case "-": command.current?.("out"); break
        default: return
      }
      e.preventDefault()
      select(-1)
      redraw()
    }
    const resize = new ResizeObserver(redraw)
    resize.observe(canvas)
    canvas.addEventListener("pointerdown", down)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", up)
    canvas.addEventListener("pointercancel", up)
    canvas.addEventListener("lostpointercapture", up)
    canvas.addEventListener("keydown", keydown)
    image.onload = () => {
      if (disposed) return
      try {
        const input = document.createElement("canvas")
        input.width = image.naturalWidth; input.height = image.naturalHeight
        const handle = input.getContext("2d")
        if (!handle) throw Error("Canvas unavailable")
        handle.drawImage(image, 0, 0)
        src = handle.getImageData(0, 0, input.width, input.height)
        input.width = input.height = 1
        ready()
      } catch { setState("error") }
    }
    image.onerror = () => { if (!disposed) setState("error") }
    image.src = `/land/${panorama}.webp`
    return () => {
      disposed = true; stop()
      cancelAnimationFrame(tick)
      window.clearTimeout(rest)
      resize.disconnect()
      canvas.removeEventListener("pointerdown", down)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerup", up)
      canvas.removeEventListener("pointercancel", up)
      canvas.removeEventListener("lostpointercapture", up)
      canvas.removeEventListener("keydown", keydown)
      command.current = null; src = undefined; dest = undefined
    }
  }, [panorama, home, views])
  useEffect(() => {
    if (!wide) return
    const prev = document.body.style.overflow
    const focus = document.activeElement as HTMLElement | null
    document.body.style.overflow = "hidden"
    ref.current?.focus({ preventScroll: true })
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false)
      if (e.key !== "Tab" || !box.current) return
      const items = box.current.querySelectorAll<HTMLElement>("button, canvas:not([hidden])")
      const first = items[0], last = items[items.length-1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener("keydown", escape)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", escape)
      focus?.focus({ preventScroll: true })
    }
  }, [wide])
  const live = state === "ready"
  return <section className={s.panorama} aria-label={`Inside ${title}`}>
    <header>
      <h2>Inside {title}</h2>
      {live && <span><Rotate3D size={19}/> Drag to look around</span>}
    </header>
    <div className={s.slot}>
      <div className={s.stage} ref={box} data-wide={wide} role={wide ? "dialog" : "group"} aria-modal={wide || undefined} aria-label="Cabin panorama">
        <canvas ref={ref} tabIndex={live ? 0 : -1} hidden={!live} aria-label={`${name} panorama. Drag or use arrow keys to look around. Plus and minus zoom. Home resets.`}/>
        {!live && <img src={`/land/${still}.webp`} alt={cielo ? `${name} at Cielo Vista` : "Sleeping bay and kitchen inside The Outpost"}/>}
        {state === "loading" && <span className={s.loading} role="status">Loading panorama…</span>}
        {cielo && <div className={s.rooms} role="group" aria-label="Choose a room">
          {rooms.map((item, index) => <button key={item.name} aria-pressed={room === index} onClick={() => {
            if (room === index) return
            setState("loading")
            select(-1)
            setRoom(index)
          }}>{item.name}</button>)}
        </div>}
        {state === "error" && <span className={s.loading} role="status">Showing a still view</span>}
        {wide && !live && <div className={s.tools}><button onClick={() => expand(false)} aria-label="Exit full screen"><Minimize/></button></div>}
        {live && <>
          {!cielo && <div className={s.badge}>360° view</div>}
          <div className={s.tools}>
            <button onClick={() => expand(!wide)} aria-label={wide ? "Exit full screen" : "Full screen"} title={wide ? "Exit full screen" : "Full screen"}>{wide ? <Minimize/> : <Maximize/>}</button>
            <button onClick={() => command.current?.("in")} aria-label="Zoom in" title="Zoom in"><Plus/></button>
            <button onClick={() => command.current?.("out")} aria-label="Zoom out" title="Zoom out"><Minus/></button>
            <button onClick={() => command.current?.("reset")} aria-label="Reset view" title="Reset view"><RotateCcw/></button>
          </div>
          <div className={s.spots} role="group" aria-label="Look toward">
            {views.map(({name}, index) => <button key={name} aria-pressed={chosen === index} onClick={() => command.current?.(index)}>{name}</button>)}
          </div>
        </>}
      </div>
    </div>
  </section>
}
