import crypto from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"
import pg from "pg"

const MAX_REPORTS_PER_USER = 100

function makeEmailExistsError() {
  const error = new Error("Bu e-posta adresi zaten kayıtlı.")
  error.code = "EMAIL_EXISTS"
  return error
}

function toPublicUser(row) {
  if (!row) return null
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name ?? ""),
    createdAt: row.createdAt instanceof Date
      ? row.createdAt.toISOString()
      : String(row.createdAt ?? row.created_at ?? new Date().toISOString()),
  }
}

function toReportSummary(row) {
  return {
    id: String(row.id),
    targetUrl: String(row.targetUrl ?? row.target_url),
    targetTitle: String(row.targetTitle ?? row.target_title),
    scannedAt: row.scannedAt instanceof Date
      ? row.scannedAt.toISOString()
      : row.scanned_at instanceof Date
        ? row.scanned_at.toISOString()
        : String(row.scannedAt ?? row.scanned_at),
    summary: row.summary ?? {
      violationRuleCount: Number(row.violation_rule_count),
      affectedNodeCount: Number(row.affected_node_count),
      passedRuleCount: Number(row.passed_rule_count),
      incompleteCount: Number(row.incomplete_count),
    },
    createdAt: row.createdAt instanceof Date
      ? row.createdAt.toISOString()
      : row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.createdAt ?? row.created_at),
  }
}

export function createMemoryStore() {
  const usersById = new Map()
  const usersByEmail = new Map()
  const reports = []

  return {
    kind: "memory",
    async init() {},
    async close() {},
    async createUser({ email, name, passwordHash }) {
      if (usersByEmail.has(email)) {
        throw makeEmailExistsError()
      }
      const user = {
        id: crypto.randomUUID(),
        email,
        name: name ?? "",
        passwordHash,
        createdAt: new Date().toISOString(),
      }
      usersById.set(user.id, user)
      usersByEmail.set(user.email, user)
      return toPublicUser(user)
    },
    async findUserByEmail(email) {
      const user = usersByEmail.get(email)
      return user ? { ...user } : null
    },
    async findUserById(id) {
      return toPublicUser(usersById.get(id))
    },
    async saveReport(userId, result) {
      const now = new Date().toISOString()
      const record = {
        id: crypto.randomUUID(),
        userId,
        targetUrl: result.targetUrl,
        targetTitle: result.targetTitle,
        scannedAt: result.scannedAt,
        summary: { ...result.summary },
        createdAt: now,
        result: structuredClone(result),
      }
      reports.unshift(record)
      let userCount = 0
      for (let i = 0; i < reports.length; i += 1) {
        if (reports[i].userId === userId) {
          userCount += 1
          if (userCount > MAX_REPORTS_PER_USER) {
            reports.splice(i, 1)
            i -= 1
          }
        }
      }
      return toReportSummary(record)
    },
    async listReports(userId, limit = 50) {
      const capped = Math.max(1, Math.min(MAX_REPORTS_PER_USER, Number(limit) || 50))
      return reports
        .filter((item) => item.userId === userId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, capped)
        .map(toReportSummary)
    },
    async getReportById(userId, reportId) {
      const found = reports.find((item) => item.id === reportId && item.userId === userId)
      if (!found) return null
      return {
        ...toReportSummary(found),
        result: structuredClone(found.result),
      }
    },
    async deleteReport(userId, reportId) {
      const idx = reports.findIndex((item) => item.id === reportId && item.userId === userId)
      if (idx === -1) return false
      reports.splice(idx, 1)
      return true
    },
  }
}

export function createFileStore(filePath) {
  let state = { users: [], reports: [] }
  let writeChain = Promise.resolve()

  const persist = () => {
    const task = writeChain.then(async () => {
      const dir = path.dirname(filePath)
      await fs.mkdir(dir, { recursive: true })
      const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`
      await fs.writeFile(tmpPath, JSON.stringify(state), "utf8")
      await fs.rename(tmpPath, filePath)
    })
    writeChain = task.catch(() => {})
    return task
  }

  return {
    kind: "file",
    async init() {
      try {
        const raw = await fs.readFile(filePath, "utf8")
        const parsed = JSON.parse(raw)
        state = {
          users: Array.isArray(parsed?.users) ? parsed.users : [],
          reports: Array.isArray(parsed?.reports) ? parsed.reports : [],
        }
      } catch (error) {
        if (error?.code !== "ENOENT") {
          throw error
        }
        state = { users: [], reports: [] }
      }
    },
    async close() {
      await writeChain
    },
    async createUser({ email, name, passwordHash }) {
      if (state.users.some((u) => u.email === email)) {
        throw makeEmailExistsError()
      }
      const user = {
        id: crypto.randomUUID(),
        email,
        name: name ?? "",
        passwordHash,
        createdAt: new Date().toISOString(),
      }
      state.users.push(user)
      await persist()
      return toPublicUser(user)
    },
    async findUserByEmail(email) {
      const user = state.users.find((u) => u.email === email)
      return user ? { ...user } : null
    },
    async findUserById(id) {
      return toPublicUser(state.users.find((u) => u.id === id))
    },
    async saveReport(userId, result) {
      const record = {
        id: crypto.randomUUID(),
        userId,
        targetUrl: result.targetUrl,
        targetTitle: result.targetTitle,
        scannedAt: result.scannedAt,
        summary: { ...result.summary },
        createdAt: new Date().toISOString(),
        result: structuredClone(result),
      }
      state.reports.unshift(record)
      let userCount = 0
      state.reports = state.reports.filter((item) => {
        if (item.userId !== userId) return true
        userCount += 1
        return userCount <= MAX_REPORTS_PER_USER
      })
      await persist()
      return toReportSummary(record)
    },
    async listReports(userId, limit = 50) {
      const capped = Math.max(1, Math.min(MAX_REPORTS_PER_USER, Number(limit) || 50))
      return state.reports
        .filter((item) => item.userId === userId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, capped)
        .map(toReportSummary)
    },
    async getReportById(userId, reportId) {
      const found = state.reports.find((item) => item.id === reportId && item.userId === userId)
      if (!found) return null
      return {
        ...toReportSummary(found),
        result: structuredClone(found.result),
      }
    },
    async deleteReport(userId, reportId) {
      const before = state.reports.length
      state.reports = state.reports.filter((item) => !(item.id === reportId && item.userId === userId))
      if (state.reports.length === before) return false
      await persist()
      return true
    },
  }
}

function shouldUseSsl(databaseUrl) {
  try {
    const parsed = new URL(databaseUrl)
    if (parsed.searchParams.get("sslmode") === "disable") return false
    return !["localhost", "127.0.0.1", "::1"].includes(parsed.hostname)
  } catch {
    return true
  }
}

export function createPostgresStore(databaseUrl) {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: shouldUseSsl(databaseUrl) ? { rejectUnauthorized: false } : false,
    max: 5,
  })

  return {
    kind: "postgres",
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL DEFAULT '',
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS reports (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          target_url TEXT NOT NULL,
          target_title TEXT NOT NULL,
          scanned_at TIMESTAMPTZ NOT NULL,
          violation_rule_count INTEGER NOT NULL,
          affected_node_count INTEGER NOT NULL,
          passed_rule_count INTEGER NOT NULL,
          incomplete_count INTEGER NOT NULL,
          result_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_reports_user_created ON reports (user_id, created_at DESC);
      `)
    },
    async close() {
      await pool.end()
    },
    async createUser({ email, name, passwordHash }) {
      const id = crypto.randomUUID()
      try {
        const { rows } = await pool.query(
          `INSERT INTO users (id, email, name, password_hash)
           VALUES ($1, $2, $3, $4)
           RETURNING id, email, name, created_at`,
          [id, email, name ?? "", passwordHash]
        )
        return toPublicUser(rows[0])
      } catch (error) {
        if (error?.code === "23505") {
          throw makeEmailExistsError()
        }
        throw error
      }
    },
    async findUserByEmail(email) {
      const { rows } = await pool.query(
        `SELECT id, email, name, password_hash, created_at FROM users WHERE email = $1 LIMIT 1`,
        [email]
      )
      if (!rows[0]) return null
      return {
        id: String(rows[0].id),
        email: String(rows[0].email),
        name: String(rows[0].name ?? ""),
        passwordHash: String(rows[0].password_hash),
        createdAt: rows[0].created_at instanceof Date
          ? rows[0].created_at.toISOString()
          : String(rows[0].created_at),
      }
    },
    async findUserById(id) {
      const { rows } = await pool.query(
        `SELECT id, email, name, created_at FROM users WHERE id = $1 LIMIT 1`,
        [id]
      )
      return toPublicUser(rows[0])
    },
    async saveReport(userId, result) {
      const id = crypto.randomUUID()
      const { rows } = await pool.query(
        `INSERT INTO reports (
           id, user_id, target_url, target_title, scanned_at,
           violation_rule_count, affected_node_count, passed_rule_count, incomplete_count,
           result_json
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
         RETURNING id, target_url, target_title, scanned_at,
                   violation_rule_count, affected_node_count, passed_rule_count, incomplete_count,
                   created_at`,
        [
          id,
          userId,
          result.targetUrl,
          result.targetTitle,
          result.scannedAt,
          result.summary.violationRuleCount,
          result.summary.affectedNodeCount,
          result.summary.passedRuleCount,
          result.summary.incompleteCount,
          JSON.stringify(result),
        ]
      )
      // Prune older reports beyond MAX_REPORTS_PER_USER
      await pool.query(
        `DELETE FROM reports
         WHERE user_id = $1 AND id IN (
           SELECT id FROM reports
           WHERE user_id = $1
           ORDER BY created_at DESC
           OFFSET $2
         )`,
        [userId, MAX_REPORTS_PER_USER]
      )
      return toReportSummary(rows[0])
    },
    async listReports(userId, limit = 50) {
      const capped = Math.max(1, Math.min(MAX_REPORTS_PER_USER, Number(limit) || 50))
      const { rows } = await pool.query(
        `SELECT id, target_url, target_title, scanned_at,
                violation_rule_count, affected_node_count, passed_rule_count, incomplete_count,
                created_at
         FROM reports
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [userId, capped]
      )
      return rows.map(toReportSummary)
    },
    async getReportById(userId, reportId) {
      const { rows } = await pool.query(
        `SELECT id, target_url, target_title, scanned_at,
                violation_rule_count, affected_node_count, passed_rule_count, incomplete_count,
                result_json, created_at
         FROM reports
         WHERE user_id = $1 AND id = $2
         LIMIT 1`,
        [userId, reportId]
      )
      if (!rows[0]) return null
      return {
        ...toReportSummary(rows[0]),
        result: rows[0].result_json,
      }
    },
    async deleteReport(userId, reportId) {
      const result = await pool.query(
        `DELETE FROM reports WHERE user_id = $1 AND id = $2`,
        [userId, reportId]
      )
      return (result.rowCount ?? 0) > 0
    },
  }
}

export function createStoreFromEnv(env = process.env) {
  const databaseUrl = env.DATABASE_URL?.trim()
  if (databaseUrl) {
    return createPostgresStore(databaseUrl)
  }
  const filePath = env.DATA_FILE?.trim() || path.resolve("data/accesslab-store.json")
  return createFileStore(filePath)
}
