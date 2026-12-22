import type { CalEvent } from '../domain/event'
import type { Change } from '../domain/history'

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('time-grid', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('events', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void) {
  const db = await open()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction('events', mode)
      const request = work(tx.objectStore('events'))
      tx.oncomplete = () => resolve(request?.result)
      tx.onabort = tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export const loadAll = async () => (await run<CalEvent[]>('readonly', (s) => s.getAll())) ?? []

export const seed = (events: CalEvent[]) => run('readwrite', (s) => events.forEach((e) => s.put(e)))

export const save = (c: Change) =>
  run('readwrite', (s) => {
    if (c.after) s.put(c.after)
    else s.delete(c.id)
  })
