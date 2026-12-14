import http from "node:http"
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { createScannerServer } from "../src/server.mjs"

const headers = { Origin: "http://localhost:5173", "Content-Type": "application/json" }
const deferred = () => Promise.withResolvers()

async function withServer(callback, scan = async url => ({ targetUrl: url }), explain = async body => body) {
  const server = createScannerServer(scan, explain)
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try { await callback(base, server) }
  finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
  }
}

function streamingPost(base, path = "/api/scan") {
  let request
  const result = new Promise((resolve, reject) => {
    request = http.request(base + path, { method: "POST", headers }, response => {
      const chunks = []
      response.on("data", chunk => chunks.push(chunk))
      response.on("end", () => resolve({ status: response.statusCode, body: JSON.parse(Buffer.concat(chunks).toString()) }))
    })
    request.on("error", reject)
    request.flushHeaders()
  })
  return { request, result }
}

describe("request body limits and scanner admission", { timeout: 5000 }, () => {
  for (const path of ["/api/scan", "/api/explain"]) {
    it(`${path} responds 400 to JSON scalars, arrays and malformed JSON without invoking services`, async () => {
      let called = 0
      const service = async () => { called++; return {} }
      await withServer(async base => {
        for (const body of ["null", "false", "0", '""', "[]", "{"]) {
          const response = await fetch(base + path, { method: "POST", headers, body, signal: AbortSignal.timeout(1500) })
          assert.equal(response.status, 400, body)
          assert.equal(typeof (await response.json()).error, "string")
        }
        assert.equal(called, 0)
      }, service, service)
    })

    it(`${path} enforces 8192 UTF-8 bytes, not character count`, async () => {
      let called = 0
      const service = async () => { called++; return {} }
      await withServer(async base => {
        const body = JSON.stringify({ url: "https://example.org/", text: "ğ".repeat(4100) })
        assert.ok(body.length < 8192)
        assert.ok(Buffer.byteLength(body) > 8192)
        const response = await fetch(base + path, { method: "POST", headers, body })
        assert.equal(response.status, 413)
        await response.json()
        assert.equal(called, 0)
      }, service, service)
    })
  }

  it("accepts an exactly 8192-byte body", async () => {
    await withServer(async base => {
      const minimal = JSON.stringify({ url: "https://example.org/", text: "" })
      const body = JSON.stringify({ url: "https://example.org/", text: "a".repeat(8192 - Buffer.byteLength(minimal)) })
      assert.equal(Buffer.byteLength(body), 8192)
      const response = await fetch(base + "/api/scan", { method: "POST", headers, body })
      assert.equal(response.status, 200)
      assert.equal((await response.json()).targetUrl, "https://example.org/")
    })
  })

  it("preserves UTF-8 characters split across incoming chunks", async () => {
    await withServer(async (base, server) => {
      const firstChunk = deferred()
      server.once("request", req => req.once("data", () => firstChunk.resolve()))
      const { request, result } = streamingPost(base)
      const bytes = Buffer.from(JSON.stringify({ url: "https://example.org/ğ" }))
      const split = bytes.indexOf(Buffer.from("ğ")) + 1
      request.write(bytes.subarray(0, split))
      await firstChunk.promise
      request.end(bytes.subarray(split))
      const response = await result
      assert.equal(response.status, 200)
      assert.equal(response.body.targetUrl, "https://example.org/ğ")
    })
  })

  it("admits only one scan when both headers arrive before their bodies", async () => {
    const release = deferred()
    const started = deferred()
    let calls = 0
    try {
      await withServer(async (base, server) => {
        const bothHeaders = deferred()
        let arrivals = 0
        server.on("request", () => { if (++arrivals === 2) bothHeaders.resolve() })
        const first = streamingPost(base)
        const second = streamingPost(base)
        await bothHeaders.promise
        const body = JSON.stringify({ url: "https://example.org/" })
        first.request.end(body)
        await started.promise
        second.request.end(body)
        try {
          assert.equal((await second.result).status, 429)
          assert.equal(calls, 1)
        } finally { release.resolve() }
        assert.equal((await first.result).status, 200)
        const after = await fetch(base + "/api/scan", { method: "POST", headers, body })
        assert.equal(after.status, 200)
        await after.json()
      }, async () => { calls++; started.resolve(); await release.promise; return {} })
    } finally { release.resolve() }
  })

  it("releases scanner admission after a scanner failure", async () => {
    let calls = 0
    await withServer(async base => {
      const request = () => fetch(base + "/api/scan", { method: "POST", headers, body: '{"url":"https://example.org/"}' })
      const failed = await request()
      assert.equal(failed.status, 504)
      await failed.json()
      const next = await request()
      assert.equal(next.status, 200)
      await next.json()
    }, async () => { if (++calls === 1) throw new Error("Timeout"); return {} })
  })

  it("handles an aborted body without invoking the scanner or blocking the next request", async () => {
    let calls = 0
    await withServer(async (base, server) => {
      const received = deferred()
      const aborted = deferred()
      server.once("request", req => {
        req.once("data", () => received.resolve())
        req.once("aborted", () => aborted.resolve())
      })
      const { request, result } = streamingPost(base)
      const failure = result.catch(error => error.code)
      request.write('{"url":')
      await received.promise
      request.destroy()
      await Promise.all([aborted.promise, failure])
      assert.equal(calls, 0)
      const next = await fetch(base + "/api/scan", { method: "POST", headers, body: '{"url":"https://example.org/"}' })
      assert.equal(next.status, 200)
      await next.json()
      assert.equal(calls, 1)
    }, async () => { calls++; return {} })
  })
})
