import { HybridPersistence, getHybridMigrations } from "@/lib/hybrid/persistence"

describe("HybridPersistence migrations", () => {
  it("includes all required v1 tables", () => {
    const migrations = getHybridMigrations().join("\n")
    expect(migrations).toContain("CREATE TABLE IF NOT EXISTS learning_paths")
    expect(migrations).toContain("CREATE TABLE IF NOT EXISTS levels")
    expect(migrations).toContain("CREATE TABLE IF NOT EXISTS topics")
    expect(migrations).toContain("CREATE TABLE IF NOT EXISTS puzzle_sets")
    expect(migrations).toContain("CREATE TABLE IF NOT EXISTS sync_state")
    expect(migrations).toContain("CREATE TABLE IF NOT EXISTS outbox_events")
  })
})

describe("HybridPersistence outbox", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("deduplicates by idempotency key", async () => {
    const persistence = new HybridPersistence()
    await persistence.initialize()

    const base = {
      id: "evt_1",
      deviceId: "device_1",
      idempotencyKey: "dedupe_key",
      type: "topic_started" as const,
      payload: { topicId: "topic_1" },
      occurredAt: Date.now(),
    }

    await persistence.enqueueOutbox(base)
    await persistence.enqueueOutbox({
      ...base,
      id: "evt_2",
    })

    const outbox = await persistence.listOutbox()
    expect(outbox).toHaveLength(1)
    expect(outbox[0]?.id).toBe("evt_2")
  })

  it("moves failed events to dead letter after max retries", async () => {
    const persistence = new HybridPersistence()
    await persistence.initialize()
    const now = Date.now()

    await persistence.enqueueOutbox({
      id: "evt_1",
      deviceId: "device_1",
      idempotencyKey: "key_1",
      type: "topic_completed",
      payload: { topicId: "topic_1", starsEarned: 3 },
      occurredAt: now,
    })

    for (let i = 0; i < 6; i += 1) {
      await persistence.markOutboxRetry("evt_1", "boom", now + i)
    }

    const event = (await persistence.listOutbox()).find((item) => item.id === "evt_1")
    expect(event?.status).toBe("dead_letter")
    expect(event?.retryCount).toBe(6)
  })
})
