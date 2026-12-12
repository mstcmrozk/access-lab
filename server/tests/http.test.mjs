import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { createScannerServer } from "../src/server.mjs"

const origin = "http://localhost:5173"

async function withServer(callback) {
  const server = createScannerServer(async url => ({
    targetUrl: url,
    targetTitle: "Test",
    scannedAt: new Date().toISOString(),
    violations: [],
    summary: {
      violationRuleCount: 0,
      affectedNodeCount: 0,
      incompleteCount: 0,
      passedRuleCount: 0,
    },
    manualChecksRequired: [],
  }))
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  try {
    const address = server.address()
    return await callback(`http://127.0.0.1:${address.port}`)
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
}

describe("scanner HTTP API", () => {
  it("accepts JSON request from configured origin", async () => {
    await withServer(async base => {
      const res = await fetch(base + "/api/scan", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://www.anadolu.edu.tr/" }),
      })
      assert.equal(res.status, 200)
      assert.equal(res.headers.get("access-control-allow-origin"), origin)
      const json = await res.json()
      assert.equal(json.targetUrl, "https://www.anadolu.edu.tr/")
    })
  })

  it("rejects disallowed origins before scanning", async () => {
    await withServer(async base => {
      const res = await fetch(base + "/api/scan", {
        method: "POST",
        headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://www.anadolu.edu.tr/" }),
      })
      assert.equal(res.status, 403)
    })
  })

  it("rejects empty and invalid payloads", async () => {
    await withServer(async base => {
      const res = await fetch(base + "/api/scan", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ somethingElse: true }),
      })
      assert.equal(res.status, 400)
    })
  })

  it("returns 504 with clear message when scan times out", async () => {
    const server = createScannerServer(async () => {
      throw new Error("Tarama zaman aşımına uğradı.")
    })
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
    try {
      const { port } = server.address()
      const res = await fetch(`http://127.0.0.1:${port}/api/scan`, {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com/" }),
      })
      assert.equal(res.status, 504)
      const json = await res.json()
      assert.match(json.error, /zaman aşımına/i)
    } finally {
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    }
  })
})
