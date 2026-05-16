import { Capacitor } from "@capacitor/core"
import type { LearningPathNode, ProgressEvent } from "@/lib/hybrid/types"

const DB_NAME = "brightsparks_hybrid_v1"
const STORAGE_KEY = "brightsparks_hybrid_cache_v1"
const MAX_OUTBOX_RETRIES = 6
const BASE_RETRY_DELAY_MS = 5_000

type PersistedState = {
  learningPaths: LearningPathNode[]
  syncState: Record<string, { lastSyncedAt: number | null; checksum: string | null }>
  outbox: ProgressEvent[]
}

const INITIAL_STATE: PersistedState = {
  learningPaths: [],
  syncState: {},
  outbox: [],
}

type NativeSqliteDb = {
  open: () => Promise<void>
  close: () => Promise<void>
  execute: (statements: string, transaction?: boolean, isSQL92?: boolean) => Promise<unknown>
  query: (statement: string, values?: any[], isSQL92?: boolean) => Promise<{ values?: any[] }>
  run: (
    statement: string,
    values?: any[],
    transaction?: boolean,
    returnMode?: string,
    isSQL92?: boolean,
  ) => Promise<unknown>
}

const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS learning_paths (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  `
  CREATE TABLE IF NOT EXISTS levels (
    id TEXT PRIMARY KEY NOT NULL,
    path_id TEXT NOT NULL,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  `
  CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY NOT NULL,
    level_id TEXT NOT NULL,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  `
  CREATE TABLE IF NOT EXISTS puzzle_sets (
    id TEXT PRIMARY KEY NOT NULL,
    topic_id TEXT NOT NULL,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  `
  CREATE TABLE IF NOT EXISTS sync_state (
    entity_name TEXT PRIMARY KEY NOT NULL,
    last_synced_at INTEGER,
    checksum TEXT
  );`,
  `
  CREATE TABLE IF NOT EXISTS outbox_events (
    id TEXT PRIMARY KEY NOT NULL,
    device_id TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    occurred_at INTEGER NOT NULL,
    retry_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    next_retry_at INTEGER NOT NULL,
    last_error TEXT,
    updated_at INTEGER NOT NULL
  );`,
  "CREATE INDEX IF NOT EXISTS outbox_events_status_next_retry_idx ON outbox_events(status, next_retry_at);",
]

export function getHybridMigrations() {
  return [...MIGRATIONS]
}

export class HybridPersistence {
  private state: PersistedState = { ...INITIAL_STATE }
  private initialized = false
  private sqliteDb: NativeSqliteDb | null = null

  async initialize() {
    if (this.initialized) return
    if (this.isNativeSqliteEnabled()) {
      try {
        await this.initializeNativeSqlite()
        await this.loadStateFromNativeSqlite()
        this.initialized = true
        return
      } catch (error) {
        console.warn("Falling back to local persistence:", error)
        this.sqliteDb = null
      }
    }

    this.state = this.readLocalState()
    this.initialized = true
  }

  async replaceLearningPaths(paths: LearningPathNode[]) {
    await this.ensureInitialized()
    this.state.learningPaths = paths
    if (this.sqliteDb) {
      await this.replaceLearningPathsInNativeSqlite(paths)
      return
    }
    this.persistLocalState()
  }

  async readLearningPaths() {
    await this.ensureInitialized()
    return this.state.learningPaths
  }

  async upsertSyncState(entityName: string, lastSyncedAt: number, checksum: string | null = null) {
    await this.ensureInitialized()
    this.state.syncState[entityName] = { lastSyncedAt, checksum }
    if (this.sqliteDb) {
      await this.upsertSyncStateInNativeSqlite(entityName, lastSyncedAt, checksum)
      return
    }
    this.persistLocalState()
  }

  async getSyncState(entityName: string) {
    await this.ensureInitialized()
    return this.state.syncState[entityName] ?? { lastSyncedAt: null, checksum: null }
  }

  async enqueueOutbox(event: Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError">) {
    await this.ensureInitialized()
    const dedupeIndex = this.state.outbox.findIndex(
      (candidate) => candidate.idempotencyKey === event.idempotencyKey
    )
    const nextEvent: ProgressEvent = {
      ...event,
      status: "pending",
      retryCount: 0,
      nextRetryAt: event.occurredAt,
      lastError: null,
    }

    if (dedupeIndex >= 0) {
      this.state.outbox[dedupeIndex] = {
        ...this.state.outbox[dedupeIndex],
        ...nextEvent,
      }
    } else {
      this.state.outbox.push(nextEvent)
    }
    if (this.sqliteDb) {
      await this.upsertOutboxEventInNativeSqlite(nextEvent)
      return
    }
    this.persistLocalState()
  }

  async listReadyOutbox(now = Date.now(), limit = 50) {
    await this.ensureInitialized()
    return this.state.outbox
      .filter((event) => (event.status === "pending" || event.status === "retrying") && event.nextRetryAt <= now)
      .sort((left, right) => left.occurredAt - right.occurredAt)
      .slice(0, limit)
  }

  async markOutboxSent(id: string) {
    await this.ensureInitialized()
    this.state.outbox = this.state.outbox.filter((event) => event.id !== id)
    if (this.sqliteDb) {
      await this.deleteOutboxEventFromNativeSqlite(id)
      return
    }
    this.persistLocalState()
  }

  async markOutboxRetry(id: string, errorMessage: string, now = Date.now()) {
    await this.ensureInitialized()
    this.state.outbox = this.state.outbox.map((event) => {
      if (event.id !== id) return event
      const retryCount = event.retryCount + 1
      if (retryCount >= MAX_OUTBOX_RETRIES) {
        return {
          ...event,
          retryCount,
          status: "dead_letter",
          lastError: errorMessage,
          nextRetryAt: Number.MAX_SAFE_INTEGER,
        }
      }
      const jitter = Math.floor(Math.random() * 250)
      const delay = BASE_RETRY_DELAY_MS * Math.pow(2, retryCount - 1) + jitter
      return {
        ...event,
        retryCount,
        status: "retrying",
        lastError: errorMessage,
        nextRetryAt: now + delay,
      }
    })
    if (this.sqliteDb) {
      const retryEvent = this.state.outbox.find((event) => event.id === id)
      if (retryEvent) {
        await this.upsertOutboxEventInNativeSqlite(retryEvent)
      }
      return
    }
    this.persistLocalState()
  }

  async listOutbox(limit = 200) {
    await this.ensureInitialized()
    return [...this.state.outbox]
      .sort((left, right) => left.occurredAt - right.occurredAt)
      .slice(0, limit)
  }

  async getOutboxCounts() {
    await this.ensureInitialized()
    return this.state.outbox.reduce(
      (acc, event) => {
        if (event.status === "dead_letter") acc.deadLetter += 1
        else acc.pending += 1
        return acc
      },
      { pending: 0, deadLetter: 0 }
    )
  }

  private async ensureInitialized() {
    if (!this.initialized) {
      await this.initialize()
    }
  }

  private readLocalState(): PersistedState {
    if (typeof window === "undefined") {
      return { ...INITIAL_STATE }
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return { ...INITIAL_STATE }
      const parsed = JSON.parse(raw) as PersistedState
      return {
        learningPaths: parsed.learningPaths ?? [],
        syncState: parsed.syncState ?? {},
        outbox: parsed.outbox ?? [],
      }
    } catch {
      return { ...INITIAL_STATE }
    }
  }

  private persistLocalState() {
    if (typeof window === "undefined") return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
  }

  private isNativeSqliteEnabled() {
    if (!Capacitor.isNativePlatform()) {
      return false
    }

    if (typeof Capacitor.isPluginAvailable === "function") {
      return Capacitor.isPluginAvailable("CapacitorSQLite")
    }

    // Fallback for older Capacitor runtimes without isPluginAvailable.
    return true
  }

  async clearAllData() {
    await this.ensureInitialized()
    this.state = {
      learningPaths: [],
      syncState: {},
      outbox: [],
    }

    if (this.sqliteDb) {
      await this.sqliteDb.execute("DELETE FROM learning_paths")
      await this.sqliteDb.execute("DELETE FROM levels")
      await this.sqliteDb.execute("DELETE FROM topics")
      await this.sqliteDb.execute("DELETE FROM puzzle_sets")
      await this.sqliteDb.execute("DELETE FROM sync_state")
      await this.sqliteDb.execute("DELETE FROM outbox_events")
      return
    }

    this.persistLocalState()
  }

  private async initializeNativeSqlite() {
    const dynamicImport = new Function("modulePath", "return import(modulePath)") as (
      modulePath: string
    ) => Promise<any>
    const sqliteModule = await dynamicImport("@capacitor-community/sqlite")
    const sqlite = new sqliteModule.SQLiteConnection(sqliteModule.CapacitorSQLite)
    const consistency = await sqlite.checkConnectionsConsistency()
    const isConnected = (await sqlite.isConnection(DB_NAME, false)).result
    const db = isConnected && consistency.result
      ? await sqlite.retrieveConnection(DB_NAME, false)
      : await sqlite.createConnection(DB_NAME, false, "no-encryption", 1, false)
    await db.open()
    for (const statement of MIGRATIONS) {
      await db.execute(statement)
    }
    this.sqliteDb = db as NativeSqliteDb
  }

  private async loadStateFromNativeSqlite() {
    const db = this.sqliteDb
    if (!db) {
      this.state = { ...INITIAL_STATE }
      return
    }

    const [learningRows, syncRows, outboxRows] = await Promise.all([
      db.query("SELECT payload FROM learning_paths ORDER BY updated_at ASC"),
      db.query("SELECT entity_name, last_synced_at, checksum FROM sync_state"),
      db.query(`
        SELECT
          id,
          device_id,
          idempotency_key,
          event_type,
          payload,
          occurred_at,
          retry_count,
          status,
          next_retry_at,
          last_error
        FROM outbox_events
        ORDER BY occurred_at ASC
      `),
    ])

    const learningPaths: LearningPathNode[] = (learningRows.values ?? [])
      .map((row) => this.parseJsonValue<LearningPathNode>(this.readColumn(row, "payload", 0)))
      .filter((value): value is LearningPathNode => value !== null)

    const syncState: PersistedState["syncState"] = {}
    for (const row of syncRows.values ?? []) {
      const entityName = this.readColumn(row, "entity_name", 0)
      if (typeof entityName !== "string" || entityName.length === 0) {
        continue
      }
      const rawSyncedAt = this.readColumn(row, "last_synced_at", 1)
      const rawChecksum = this.readColumn(row, "checksum", 2)
      syncState[entityName] = {
        lastSyncedAt: typeof rawSyncedAt === "number" ? rawSyncedAt : null,
        checksum: typeof rawChecksum === "string" && rawChecksum.length > 0 ? rawChecksum : null,
      }
    }

    const outbox: ProgressEvent[] = (outboxRows.values ?? [])
      .map((row) => {
        const payload = this.parseJsonValue<ProgressEvent["payload"]>(this.readColumn(row, "payload", 4))
        if (!payload) {
          return null
        }

        const id = this.readColumn(row, "id", 0)
        const deviceId = this.readColumn(row, "device_id", 1)
        const idempotencyKey = this.readColumn(row, "idempotency_key", 2)
        const type = this.readColumn(row, "event_type", 3)
        const occurredAt = this.readColumn(row, "occurred_at", 5)
        const retryCount = this.readColumn(row, "retry_count", 6)
        const status = this.readColumn(row, "status", 7)
        const nextRetryAt = this.readColumn(row, "next_retry_at", 8)
        const lastError = this.readColumn(row, "last_error", 9)

        if (
          typeof id !== "string" ||
          typeof deviceId !== "string" ||
          typeof idempotencyKey !== "string" ||
          typeof type !== "string" ||
          typeof occurredAt !== "number" ||
          typeof retryCount !== "number" ||
          typeof status !== "string" ||
          typeof nextRetryAt !== "number"
        ) {
          return null
        }

        return {
          id,
          deviceId,
          idempotencyKey,
          type: type as ProgressEvent["type"],
          payload,
          occurredAt,
          retryCount,
          status: status as ProgressEvent["status"],
          nextRetryAt,
          lastError: typeof lastError === "string" && lastError.length > 0 ? lastError : null,
        } satisfies ProgressEvent
      })
      .filter((event): event is ProgressEvent => event !== null)

    this.state = {
      learningPaths,
      syncState,
      outbox,
    }
  }

  private async replaceLearningPathsInNativeSqlite(paths: LearningPathNode[]) {
    const db = this.sqliteDb
    if (!db) return
    await db.execute("DELETE FROM learning_paths")
    const now = Date.now()
    for (const path of paths) {
      await db.run(
        "INSERT INTO learning_paths (id, payload, updated_at) VALUES (?, ?, ?)",
        [path.id, JSON.stringify(path), now],
        false,
      )
    }
  }

  private async upsertSyncStateInNativeSqlite(entityName: string, lastSyncedAt: number, checksum: string | null) {
    const db = this.sqliteDb
    if (!db) return
    await db.run(
      `
      INSERT INTO sync_state (entity_name, last_synced_at, checksum)
      VALUES (?, ?, ?)
      ON CONFLICT(entity_name) DO UPDATE SET
        last_synced_at = excluded.last_synced_at,
        checksum = excluded.checksum
      `,
      [entityName, lastSyncedAt, checksum],
      false,
    )
  }

  private async upsertOutboxEventInNativeSqlite(event: ProgressEvent) {
    const db = this.sqliteDb
    if (!db) return
    await db.run(
      `
      INSERT INTO outbox_events (
        id,
        device_id,
        idempotency_key,
        event_type,
        payload,
        occurred_at,
        retry_count,
        status,
        next_retry_at,
        last_error,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(idempotency_key) DO UPDATE SET
        id = excluded.id,
        device_id = excluded.device_id,
        event_type = excluded.event_type,
        payload = excluded.payload,
        occurred_at = excluded.occurred_at,
        retry_count = excluded.retry_count,
        status = excluded.status,
        next_retry_at = excluded.next_retry_at,
        last_error = excluded.last_error,
        updated_at = excluded.updated_at
      `,
      [
        event.id,
        event.deviceId,
        event.idempotencyKey,
        event.type,
        JSON.stringify(event.payload),
        event.occurredAt,
        event.retryCount,
        event.status,
        event.nextRetryAt,
        event.lastError,
        Date.now(),
      ],
      false,
    )
  }

  private async deleteOutboxEventFromNativeSqlite(id: string) {
    const db = this.sqliteDb
    if (!db) return
    await db.run("DELETE FROM outbox_events WHERE id = ?", [id], false)
  }

  private readColumn(row: unknown, columnName: string, index: number) {
    if (Array.isArray(row)) {
      return row[index]
    }

    if (row && typeof row === "object") {
      const record = row as Record<string, unknown>
      return (
        record[columnName] ??
        record[columnName.toLowerCase()] ??
        record[columnName.toUpperCase()]
      )
    }

    return undefined
  }

  private parseJsonValue<T>(value: unknown): T | null {
    if (typeof value !== "string" || value.trim().length === 0) {
      return null
    }
    try {
      return JSON.parse(value) as T
    } catch {
      return null
    }
  }
}
