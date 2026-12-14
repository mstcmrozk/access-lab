// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ElasticGrid } from "./elastic-grid"

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

function setup(mobile: boolean, reduced = false) {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false)
  vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : mobile,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })))
  const frames = new Map<number, FrameRequestCallback>()
  let nextId = 0
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++nextId, callback)
    return nextId
  })
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id))
  const ctx = { setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390, height: 1800 } as DOMRect)
  const step = (time: number) => act(() => {
    const callbacks = [...frames.values()]
    frames.clear()
    callbacks.forEach(callback => callback(time))
  })
  return { frames, ctx, step }
}

describe("Elastic mesh motion preferences", () => {
  it("deforms continuously on mobile without pointer input and stops on unmount", () => {
    const { frames, ctx, step } = setup(true)
    const view = render(<ElasticGrid motionOn />)
    ctx.lineTo.mockClear()
    step(100)
    const firstShape = ctx.lineTo.mock.calls.map(call => [...call])
    ctx.lineTo.mockClear()
    step(180)
    expect(ctx.lineTo.mock.calls).not.toEqual(firstShape)
    expect(frames.size).toBe(1)
    view.unmount()
    expect(frames.size).toBe(0)
  })

  it("keeps desktop static until pointer interaction", () => {
    const { frames } = setup(false)
    render(<ElasticGrid motionOn />)
    expect(frames.size).toBe(0)
  })

  it("stops mobile animation when the user pauses it", () => {
    const { frames } = setup(true)
    const view = render(<ElasticGrid motionOn />)
    expect(frames.size).toBe(1)
    view.rerender(<ElasticGrid motionOn={false} />)
    expect(frames.size).toBe(0)
  })

  it("does not start mobile animation for reduced motion", () => {
    const { frames } = setup(true, true)
    render(<ElasticGrid motionOn />)
    expect(frames.size).toBe(0)
  })
})
