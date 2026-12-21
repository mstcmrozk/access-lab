import { useEffect, useRef } from "react"

/**
 * One elastic lattice shown only in selected ambient zones.
 * The pointer acts as an INVISIBLE weight: nearby vertices curve inward.
 * Touch/mobile screens use the same deformation with slowly roaming weights.
 */
export function ElasticGrid({ motionOn }: { motionOn: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let context: CanvasRenderingContext2D | null = null
    try {
      context = canvas.getContext("2d", { alpha: true })
    } catch {
      return
    }
    if (!context) return
    const ctx = context
    const reduceMotion = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
    const mobileMotion = typeof window.matchMedia === "function"
      ? window.matchMedia("(max-width: 767px), (hover: none), (pointer: coarse)") : null
    let reduced = reduceMotion?.matches ?? false
    let autonomous = mobileMotion?.matches ?? false
    let elapsed = 0
    let lastTime = 0
    let lastDraw = 0
    let autoWeights: { x: number; y: number }[] = []
    let width = 0
    let height = 0
    let frame = 0
    let resizeTimer = 0
    let disposed = false
    let pointerPresent = false
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let strength = 0
    let targetStrength = 0
    let strokeColor = "#b5de86"
    let strokeWidth = 0.9
    let strokeAlpha = 0.29

    const syncThemeStyles = () => {
      const root = document.documentElement
      const isLight = root.classList.contains("light")
      const style = getComputedStyle(root)
      strokeColor = style.getPropertyValue("--primary").trim() || "#b5de86"
      strokeWidth = isLight ? 1.05 : 0.9
      strokeAlpha = isLight ? 0.32 : 0.29
    }

    const zones = () => {
      // These positions match the CSS radial alpha masks and preserve the
      // original page gradients outside the three mesh areas.
      const radius = Math.min(Math.max(width * 0.24, 160), 390)
      return [
        { x: width * 0.80, y: height * 0.12, rx: radius * 1.12, ry: Math.min(radius * 1.15, 380) },
        { x: width * 0.22, y: height * 0.51, rx: radius, ry: Math.min(radius * 1.10, 370) },
        { x: width * 0.75, y: height * 0.85, rx: radius * 1.12, ry: Math.min(radius * 1.15, 380) },
      ]
    }

    const applyResize = () => {
      if (disposed) return
      const rect = canvas.getBoundingClientRect()
      const nextWidth = Math.max(rect.width, 1)
      const nextHeight = Math.max(rect.height, 1)
      if (nextWidth === width && nextHeight === height) return
      width = nextWidth
      height = nextHeight
      // Bound resolution on long pages and high-density devices.
      const scale = Math.min(window.devicePixelRatio || 1, 1.25)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw()
    }

    // Coalesce rapid layout width changes (e.g. sidebar open/close transitions)
    // so the large background canvas backing buffer is not reallocated mid-slide.
    const scheduleResize = () => {
      if (width === 0 || height === 0) {
        applyResize()
        return
      }
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(applyResize, 220)
    }

    const warp = (x: number, y: number) => {
      if (strength < 0.003) return { x, y }
      let warpedX = x
      let warpedY = y
      for (const point of autonomous ? autoWeights : [{ x: currentX, y: currentY }]) {
        const dx = x - point.x
        const dy = y - point.y
        const radius = autonomous ? 125 : 165
        const weight = strength * Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius))
        warpedX -= dx * weight * 0.55
        warpedY += -dy * weight * 0.55 + weight * 15
      }
      return { x: warpedX, y: warpedY }
    }

    function draw() {
      if (!width || !height || disposed) return
      ctx.clearRect(0, 0, width, height)
      ctx.strokeStyle = strokeColor
      ctx.lineWidth = strokeWidth
      ctx.lineJoin = "round"
      ctx.globalAlpha = strokeAlpha

      const step = width < 650 ? 34 : 43
      const sample = 11
      for (const zone of zones()) {
        // Localized geometry: render only the three intentional accents.
        // A soft CSS mask, not a rectangular clipping edge, fades the lattice.
        const x0 = Math.max(0, Math.floor((zone.x - zone.rx * 1.5) / step) * step)
        const x1 = Math.min(width, zone.x + zone.rx * 1.5)
        const y0 = Math.max(0, Math.floor((zone.y - zone.ry * 1.5) / step) * step)
        const y1 = Math.min(height, zone.y + zone.ry * 1.5)
        for (let x = x0; x <= x1; x += step) {
          ctx.beginPath()
          let first = true
          for (let y = y0; y <= y1; y += sample) {
            const p = warp(x, y)
            if (first) { ctx.moveTo(p.x, p.y); first = false }
            else ctx.lineTo(p.x, p.y)
          }
          ctx.stroke()
        }
        for (let y = y0; y <= y1; y += step) {
          ctx.beginPath()
          let first = true
          for (let x = x0; x <= x1; x += sample) {
            const p = warp(x, y)
            if (first) { ctx.moveTo(p.x, p.y); first = false }
            else ctx.lineTo(p.x, p.y)
          }
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
    }

    const tick = (time: number) => {
      frame = 0
      if (disposed || !motionOn || reduced || document.hidden) return
      // Mobile redraws at most 30fps; elapsed time preserves a smooth path.
      if (autonomous && lastDraw && time - lastDraw < 33) {
        frame = requestAnimationFrame(tick)
        return
      }
      elapsed += lastTime ? Math.min(time - lastTime, 100) : 0
      lastTime = lastDraw = time
      if (autonomous) {
        const phase = elapsed / 5500
        autoWeights = zones().map((zone, index) => ({
          x: zone.x + Math.sin(phase + index * 2.1) * zone.rx * .48,
          y: zone.y + Math.cos(phase * .73 + index * 1.7) * zone.ry * .42,
        }))
        targetStrength = .85
      }
      const easing = 0.15
      currentX += (targetX - currentX) * easing
      currentY += (targetY - currentY) * easing
      strength += (targetStrength - strength) * 0.12
      draw()
      const hasMovement = Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > 0.6
      if (autonomous || hasMovement || Math.abs(targetStrength - strength) > 0.006) {
        frame = requestAnimationFrame(tick)
      }
    }

    const schedule = () => {
      if (motionOn && !reduced && !document.hidden && !frame) frame = requestAnimationFrame(tick)
    }

    const pointer = (event: PointerEvent) => {
      // Hover pointers only; touch scrolling must remain uninterrupted.
      if (autonomous || event.pointerType === "touch" || !motionOn || reduced) return
      const rect = canvas.getBoundingClientRect()
      targetX = event.clientX - rect.left
      targetY = event.clientY - rect.top
      pointerPresent = targetX >= 0 && targetY >= 0 && targetX <= width && targetY <= height
      // Only react while hovering close to one of the mesh zones.
      const nearZone = zones().some(zone => {
        const dx = (targetX - zone.x) / (zone.rx * 1.16)
        const dy = (targetY - zone.y) / (zone.ry * 1.16)
        return dx * dx + dy * dy < 1
      })
      targetStrength = pointerPresent && nearZone ? 1 : 0
      if (strength < 0.005 && targetStrength > 0) {
        currentX = targetX
        currentY = targetY
      }
      schedule()
    }

    const clearPointer = () => {
      if (autonomous) return
      pointerPresent = false
      targetStrength = 0
      schedule()
    }

    const syncMotion = () => {
      reduced = reduceMotion?.matches ?? false
      autonomous = mobileMotion?.matches ?? false
      cancelAnimationFrame(frame)
      frame = 0
      lastTime = lastDraw = 0
      targetStrength = strength = 0
      autoWeights = []
      draw()
      if (autonomous) schedule()
    }
    const themeObserver = typeof MutationObserver !== "undefined"
      ? new MutationObserver(() => {
          syncThemeStyles()
          draw()
        })
      : null
    themeObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleResize) : null
    observer?.observe(canvas)
    window.addEventListener("resize", scheduleResize)
    window.addEventListener("scroll", clearPointer, { passive: true })
    window.addEventListener("pointermove", pointer, { passive: true })
    window.addEventListener("blur", clearPointer)
    document.addEventListener("pointerleave", clearPointer)
    reduceMotion?.addEventListener?.("change", syncMotion)
    mobileMotion?.addEventListener?.("change", syncMotion)
    document.addEventListener("visibilitychange", syncMotion)
    syncThemeStyles()
    applyResize()
    if (autonomous) schedule()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      window.clearTimeout(resizeTimer)
      themeObserver?.disconnect()
      observer?.disconnect()
      window.removeEventListener("resize", scheduleResize)
      window.removeEventListener("scroll", clearPointer)
      window.removeEventListener("pointermove", pointer)
      window.removeEventListener("blur", clearPointer)
      document.removeEventListener("pointerleave", clearPointer)
      reduceMotion?.removeEventListener?.("change", syncMotion)
      mobileMotion?.removeEventListener?.("change", syncMotion)
      document.removeEventListener("visibilitychange", syncMotion)
    }
  }, [motionOn])

  return <canvas ref={canvasRef} className="accesslab-elastic-grid" aria-hidden="true" />
}
