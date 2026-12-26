import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { STORE_SCHEMA_V1, STORE_SCHEMA_V2 } from '@/infrastructure/database/schema'
import { createId } from '@/shared/utils/id'

describe('database migrations', () => {
  const names: string[] = []

  afterEach(async () => {
    await Promise.all(names.map((name) => Dexie.delete(name)))
    names.length = 0
  })

  it('upgrades v2 data to v3 without losing tasks', async () => {
    const name = `momentum-migrate-${createId()}`
    names.push(name)
    const legacy = new Dexie(name)
    legacy.version(1).stores(STORE_SCHEMA_V1)
    legacy.version(2).stores(STORE_SCHEMA_V2)
    await legacy.open()
    await legacy.table('tasks').put({
      id: 'task-legacy',
      title: 'Keep me',
      priority: 'medium',
      status: 'pending',
      createdAt: 1,
      updatedAt: 1,
      syncStatus: 'local',
    })
    legacy.close()

    const upgraded = new MomentumDatabase(name)
    await upgraded.open()
    expect(upgraded.verno).toBe(3)
    expect(await upgraded.tasks.get('task-legacy')).toMatchObject({ title: 'Keep me' })
    expect(await upgraded.recurringSeries.count()).toBe(0)
    expect(await upgraded.timerSessions.count()).toBe(0)
    upgraded.close()
  })
})
