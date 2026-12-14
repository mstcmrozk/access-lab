import { useEffect, useRef } from "react"

/**
 * One elastic lattice shown only in selected ambient zones.
 * The pointer acts as an INVISIBLE weight: nearby vertices curve inward.
 * No dots, floating patches, or automatic moving distortions.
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
    let reduced = reduceMotion?.matches ?? false
    let width = 0
    let height = 0
    let frame = 0
    let disposed = false
    let pointerPresent = false
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let strength = 0
    let targetStrength = 0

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

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(rect.width, 1)
      height = Math.max(rect.height, 1)
      // Bound resolution on long pages and high-density devices.
      const scale = Math.min(window.devicePixelRatio || 1, 1.25)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw()
    }

    const warp = (x: number, y: number) => {
      if (strength < 0.003) return { x, y }
      const dx = x - currentX
      const dy = y - currentY
      const radius = 165
      const weight = strength * Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius))
      return {
        x: x - dx * weight * 0.55,
        y: y - dy * weight * 0.55 + weight * 15,
      }
    }

    function draw() {
      if (!width || !height || disposed) return
      ctx.clearRect(0, 0, width, height)
      const style = getComputedStyle(document.documentElement)
      ctx.strokeStyle = style.getPropertyValue("--primary").trim() || "#b5de86"
      ctx.lineWidth = document.documentElement.classList.contains("light") ? 1.05 : 0.9
      ctx.lineJoin = "round"
      ctx.globalAlpha = document.documentElement.classList.contains("light") ? 0.32 : 0.29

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

    const tick = () => {
      frame = 0
      if (disposed || !motionOn || reduced) return
      const easing = 0.15
      currentX += (targetX - currentX) * easing
      currentY += (targetY - currentY) * easing
      strength += (targetStrength - strength) * 0.12
      draw()
      const hasMovement = Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > 0.6
      if (hasMovement || Math.abs(targetStrength - strength) > 0.006) {
        frame = requestAnimationFrame(tick)
      }
    }

    const schedule = () => {
      if (motionOn && !reduced && !frame) frame = requestAnimationFrame(tick)
    }

    const pointer = (event: PointerEvent) => {
      // Hover pointers only; touch scrolling must remain uninterrupted.
      if (event.pointerType === "touch" || !motionOn || reduced) return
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
      pointerPresent = false
      targetStrength = 0
      schedule()
    }

    const syncMotion = () => {
      reduced = reduceMotion?.matches ?? false
      if (!motionOn || reduced) {
        cancelAnimationFrame(frame)
        frame = 0
        targetStrength = strength = 0
        draw()
      } else {
        schedule()
      }
    }
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null
    observer?.observe(canvas)
    window.addEventListener("resize", resize)
    window.addEventListener("scroll", clearPointer, { passive: true })
    window.addEventListener("pointermove", pointer, { passive: true })
    window.addEventListener("blur", clearPointer)
    document.addEventListener("pointerleave", clearPointer)
    reduceMotion?.addEventListener?.("change", syncMotion)
    resize()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener("resize", resize)
      window.removeEventListener("scroll", clearPointer)
      window.removeEventListener("pointermove", pointer)
      window.removeEventListener("blur", clearPointer)
      document.removeEventListener("pointerleave", clearPointer)
      reduceMotion?.removeEventListener?.("change", syncMotion)
    }
  }, [motionOn])

  return <canvas ref={canvasRef} className="accesslab-elastic-grid" aria-hidden="true" />
}
