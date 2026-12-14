import { useEffect, useRef } from "react"

/**
 * Decorative elastic mesh: simulated 2D projection of a flexible surface.
 * Invisible traveling gravity wells distort the SAME grid vertices.
 * There are no overlaid grid patches, glowing dots, or cursor-like objects.
 */
export function ElasticGrid({ motionOn }: { motionOn: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Canvas has no drawing context under some test/server environments.
    let ctx: CanvasRenderingContext2D | null = null
    try {
      ctx = canvas.getContext("2d", { alpha: true })
    } catch {
      return
    }
    if (!ctx) return
    const context = ctx

    const media = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
    let reduced = media?.matches ?? false
    let width = 0
    let height = 0
    let frame = 0
    let previous = 0
    let time = 0
    let disposed = false

    const readSize = () => {
      const bounds = canvas.getBoundingClientRect()
      width = Math.max(1, bounds.width)
      height = Math.max(1, bounds.height)
      // Avoid full-resolution 4K/retina canvases on long report pages.
      const scale = Math.min(window.devicePixelRatio || 1, 1.25)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      context.setTransform(scale, 0, 0, scale, 0, 0)
    }

    type Well = { x: number; y: number; radius: number; depth: number }
    const wellsAt = (t: number): Well[] => {
      const span = Math.min(width, 1050)
      // Constant angular movement: wells never freeze or jump between points.
      return [
        { x: width * (0.78 + 0.11 * Math.sin(t * 0.39)), y: height * 0.13 + 80 * Math.cos(t * 0.44), radius: span * (0.22 + 0.045 * Math.sin(t * 0.28 + 0.2)), depth: 0.38 },
        { x: width * (0.23 + 0.13 * Math.cos(t * 0.31 + 1.4)), y: height * 0.50 + 110 * Math.sin(t * 0.36 + 0.4), radius: span * (0.25 + 0.065 * Math.sin(t * 0.23 + 2.1)), depth: 0.42 },
        { x: width * (0.68 + 0.12 * Math.sin(t * 0.33 + 2.7)), y: height * 0.83 + 95 * Math.cos(t * 0.41 + 1.2), radius: span * (0.23 + 0.06 * Math.cos(t * 0.26 + 1.5)), depth: 0.34 },
      ]
    }

    const bend = (x: number, y: number, wells: Well[]) => {
      let px = x
      let py = y
      let influence = 0
      for (const well of wells) {
        const dx = x - well.x
        const dy = y - well.y
        const d2 = dx * dx + dy * dy
        const strength = Math.exp(-d2 / (2 * well.radius * well.radius))
        // A tensioned fabric contracts toward an invisible weighted point.
        // The off-axis vertical shift conveys a sunken surface in projection.
        px -= dx * strength * well.depth
        py -= dy * strength * well.depth
        py += 19 * strength * well.depth
        influence = Math.max(influence, strength)
      }
      return { x: px, y: py, influence }
    }

    const draw = () => {
      if (!width || !height) return
      context.clearRect(0, 0, width, height)
      const theme = getComputedStyle(document.documentElement)
      const primary = theme.getPropertyValue("--primary").trim() || "#b5de86"
      const light = document.documentElement.classList.contains("light")
      const wells = wellsAt(time)
      const step = width < 600 ? 34 : 44
      // Limit the drawn area around the deformations, keeping reading zones calm.
      const xMin = -step, xMax = width + step
      const yMin = -step, yMax = height + step

      // Draw the elastic lattice itself (not three additional nested matrices).
      context.lineWidth = light ? 0.95 : 0.8
      context.strokeStyle = primary
      context.lineCap = "round"
      for (let x = xMin; x <= xMax; x += step) {
        context.beginPath()
        let intensity = 0
        for (let y = yMin; y <= yMax; y += 12) {
          const p = bend(x, y, wells)
          intensity = Math.max(intensity, p.influence)
          if (y === yMin) context.moveTo(p.x, p.y)
          else context.lineTo(p.x, p.y)
        }
        context.globalAlpha = (light ? 0.10 : 0.09) + intensity * (light ? 0.22 : 0.30)
        context.stroke()
      }
      for (let y = yMin; y <= yMax; y += step) {
        context.beginPath()
        let intensity = 0
        for (let x = xMin; x <= xMax; x += 12) {
          const p = bend(x, y, wells)
          intensity = Math.max(intensity, p.influence)
          if (x === xMin) context.moveTo(p.x, p.y)
          else context.lineTo(p.x, p.y)
        }
        context.globalAlpha = (light ? 0.10 : 0.09) + intensity * (light ? 0.22 : 0.30)
        context.stroke()
      }
      context.globalAlpha = 1
    }

    const animate = (stamp: number) => {
      if (disposed) return
      if (stamp - previous >= 32) { // ~30 fps, sufficient for slow atmospheric motion.
        const dt = previous ? Math.min((stamp - previous) / 1000, 0.05) : 0
        time += dt
        draw()
        previous = stamp
      }
      frame = requestAnimationFrame(animate)
    }

    const updateMotion = () => {
      reduced = media?.matches ?? false
      cancelAnimationFrame(frame)
      previous = 0
      if (motionOn && !reduced) frame = requestAnimationFrame(animate)
      else draw()
    }
    const resize = () => { readSize(); draw() }
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null
    observer?.observe(canvas)
    window.addEventListener("resize", resize)
    media?.addEventListener?.("change", updateMotion)
    readSize()
    updateMotion()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener("resize", resize)
      media?.removeEventListener?.("change", updateMotion)
    }
  }, [motionOn])

  return <canvas ref={canvasRef} className="accesslab-elastic-grid" aria-hidden="true" />
}
