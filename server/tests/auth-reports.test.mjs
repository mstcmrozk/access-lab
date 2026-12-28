import assert from "node:assert/strict"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { describe, it } from "node:test"
import { createScannerServer } from "../src/server.mjs"
import { createFileStore, createMemoryStore } from "../src/store.mjs"

const ORIGIN = "http://localhost:5173"
const AUTH_SECRET = "test-auth-secret-value-at-least-32-chars"

const SAMPLE_SCAN = {
  targetUrl: "https://example.com/",
  targetTitle: "Example Domain",
  scannedAt: "2026-12-28T10:00:00.000Z",
  violations: [
    {
      ruleId: "landmark-one-main",
      impact: "moderate",
      description: "Sayfada bir main alanı olmalıdır.",
      help: "Document should have one main landmark",
      helpUrl: "https://dequeuniversity.com/rules/axe/4.10/landmark-one-main",
      wcagTags: ["wcag2a", "wcag131"],
      nodes: [
        {
          target: ["html"],
          html: "<html><body>Hi</body></html>",
          failureSummary: "Document does not have a main landmark",
        },
      ],
      nodeCount: 1,
    },
  ],
  summary: {
    violationRuleCount: 1,
    affectedNodeCount: 1,
    incompleteCount: 0,
    passedRuleCount: 10,
  },
  manualChecksRequired: ["Klavye kullanımı ve odak sırası"],
}

async function withServer(options, callback) {
  const server = createScannerServer(
    async (url) => ({ ...SAMPLE_SCAN, targetUrl: url }),
    async (body) => body,
    { authSecret: AUTH_SECRET, ...options }
  )
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    return await callback(base)
  } finally {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
  }
}

function apiFetch(base, route, { method = "GET", token, body } = {}) {
  const headers = { Origin: ORIGIN }
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(base + route, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

describe("auth and report history API", () => {
  it("supports register, duplicate rejection, validation, login, and /api/auth/me", async () => {
    await withServer({ store: createMemoryStore() }, async (base) => {
      const badEmail = await apiFetch(base, "/api/auth/register", {
        method: "POST",
        body: { email: "not-an-email", password: "password123" },
      })
      assert.equal(badEmail.status, 400)

      const weakPass = await apiFetch(base, "/api/auth/register", {
        method: "POST",
        body: { email: "user@example.com", password: "123" },
      })
      assert.equal(weakPass.status, 400)

      const register = await apiFetch(base, "/api/auth/register", {
        method: "POST",
        body: { email: "  User@Example.com ", password: "password123", name: "Ada" },
      })
      assert.equal(register.status, 201)
      const regJson = await register.json()
      assert.equal(regJson.user.email, "user@example.com")
      assert.equal(regJson.user.name, "Ada")
      assert.equal("passwordHash" in regJson.user, false)
      assert.equal(typeof regJson.token, "string")

      const duplicate = await apiFetch(base, "/api/auth/register", {
        method: "POST",
        body: { email: "user@example.com", password: "password123" },
      })
      assert.equal(duplicate.status, 409)

      const wrongPass = await apiFetch(base, "/api/auth/login", {
        method: "POST",
        body: { email: "user@example.com", password: "wrong-password" },
      })
      assert.equal(wrongPass.status, 401)

      const login = await apiFetch(base, "/api/auth/login", {
        method: "POST",
        body: { email: "USER@example.com", password: "password123" },
      })
      assert.equal(login.status, 200)
      const loginJson = await login.json()
      assert.equal(loginJson.user.id, regJson.user.id)

      const meOk = await apiFetch(base, "/api/auth/me", { token: loginJson.token })
      assert.equal(meOk.status, 200)
      assert.equal((await meOk.json()).user.email, "user@example.com")

      const meMissing = await apiFetch(base, "/api/auth/me")
      assert.equal(meMissing.status, 401)

      const meTampered = await apiFetch(base, "/api/auth/me", { token: `${loginJson.token}x` })
      assert.equal(meTampered.status, 401)
    })
  })

  it("saves, lists, fetches, deletes reports and enforces strict per-user isolation", async () => {
    await withServer({ store: createMemoryStore() }, async (base) => {
      const regA = await (
        await apiFetch(base, "/api/auth/register", {
          method: "POST",
          body: { email: "alice@example.com", password: "password123" },
        })
      ).json()
      const regB = await (
        await apiFetch(base, "/api/auth/register", {
          method: "POST",
          body: { email: "bob@example.com", password: "password123" },
        })
      ).json()

      const invalidSave = await apiFetch(base, "/api/reports", {
        method: "POST",
        token: regA.token,
        body: { result: { broken: true } },
      })
      assert.equal(invalidSave.status, 400)

      const saveRes = await apiFetch(base, "/api/reports", {
        method: "POST",
        token: regA.token,
        body: { result: SAMPLE_SCAN },
      })
      assert.equal(saveRes.status, 201)
      const saved = (await saveRes.json()).report
      assert.equal(saved.targetUrl, SAMPLE_SCAN.targetUrl)
      assert.equal("result" in saved, false)

      const listA = await (await apiFetch(base, "/api/reports", { token: regA.token })).json()
      assert.equal(listA.reports.length, 1)
      assert.equal(listA.reports[0].id, saved.id)

      const listB = await (await apiFetch(base, "/api/reports", { token: regB.token })).json()
      assert.equal(listB.reports.length, 0)

      const getB = await apiFetch(base, `/api/reports/${saved.id}`, { token: regB.token })
      assert.equal(getB.status, 404)

      const delB = await apiFetch(base, `/api/reports/${saved.id}`, {
        method: "DELETE",
        token: regB.token,
      })
      assert.equal(delB.status, 404)

      const getA = await apiFetch(base, `/api/reports/${saved.id}`, { token: regA.token })
      assert.equal(getA.status, 200)
      const detail = (await getA.json()).report
      assert.equal(detail.result.violations[0].ruleId, "landmark-one-main")

      const delA = await apiFetch(base, `/api/reports/${saved.id}`, {
        method: "DELETE",
        token: regA.token,
      })
      assert.equal(delA.status, 200)

      const listAfter = await (await apiFetch(base, "/api/reports", { token: regA.token })).json()
      assert.equal(listAfter.reports.length, 0)
    })
  })

  it("enforces report payload size limit and exposes CORS headers for Authorization/DELETE", async () => {
    await withServer({ store: createMemoryStore() }, async (base) => {
      const preflight = await fetch(`${base}/api/reports`, {
        method: "OPTIONS",
        headers: { Origin: ORIGIN },
      })
      assert.equal(preflight.status, 204)
      assert.match(preflight.headers.get("access-control-allow-methods") || "", /DELETE/)
      assert.match(preflight.headers.get("access-control-allow-headers") || "", /Authorization/)

      const reg = await (
        await apiFetch(base, "/api/auth/register", {
          method: "POST",
          body: { email: "size@example.com", password: "password123" },
        })
      ).json()

      const tooLarge = await apiFetch(base, "/api/reports", {
        method: "POST",
        token: reg.token,
        body: { padding: "x".repeat(270_000) },
      })
      assert.equal(tooLarge.status, 413)
    })
  })

  it("persists users and reports across file store restarts", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "accesslab-store-"))
    const filePath = path.join(tmpDir, "store.json")
    try {
      const store1 = createFileStore(filePath)
      await store1.init()
      const user = await store1.createUser({
        email: "persist@example.com",
        name: "Persist",
        passwordHash: "scrypt:0011223344556677:aabbccdd",
      })
      const saved = await store1.saveReport(user.id, SAMPLE_SCAN)
      await store1.close()

      const store2 = createFileStore(filePath)
      await store2.init()
      const foundUser = await store2.findUserByEmail("persist@example.com")
      assert.equal(foundUser?.id, user.id)
      const list = await store2.listReports(user.id)
      assert.equal(list.length, 1)
      assert.equal(list[0].id, saved.id)
      const detail = await store2.getReportById(user.id, saved.id)
      assert.equal(detail?.result.targetTitle, "Example Domain")
      await store2.close()
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true })
    }
  })

  it("reports authEnabled and storage kind from /health", async () => {
    await withServer({ store: createMemoryStore() }, async (base) => {
      const health = await (await fetch(`${base}/health`)).json()
      assert.equal(health.ok, true)
      assert.equal(health.authEnabled, true)
      assert.equal(health.storage, "memory")
    })
  })
})
