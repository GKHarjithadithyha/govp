import { seed, type Complaint } from './model'

let connection: Promise<IDBDatabase> | undefined
function database() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('jana-samparka', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('cases', { keyPath: 'id' })
      request.result.createObjectStore('photos')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
}
function complete(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

// The index is expendable. IndexedDB commits records and evidence together.
function index(records: Complaint[]) {
  try {
    localStorage.setItem(
      'js:complaints',
      JSON.stringify(
        records.map(({ id, status, category, photoId, updatedAt }) => ({
          id,
          status,
          category,
          photoId,
          updatedAt,
        })),
      ),
    )
  } catch {
    /* Rebuilt on next load if storage is available. */
  }
  return records
}
export async function readCases() {
  const db = await database()
  const tx = db.transaction('cases')
  const all = tx.objectStore('cases').getAll()
  await complete(tx)
  const rows: Complaint[] = all.result
  return rows.length ? index(rows.sort((a, b) => b.createdAt - a.createdAt)) : resetCases()
}
export async function resetCases() {
  const rows = seed()
  const photos = await Promise.all(
    rows.map(async (c) => {
      const res = await fetch('/' + c.category + '.jpg')
      if (!res.ok || !res.headers.get('Content-Type')?.startsWith('image/'))
        throw new Error('Sample unavailable')
      return res.blob()
    }),
  )
  const db = await database()
  const tx = db.transaction(['cases', 'photos'], 'readwrite')
  const cases = tx.objectStore('cases'),
    evidence = tx.objectStore('photos')
  cases.clear()
  evidence.clear()
  rows.forEach((c, i) => {
    cases.add(c)
    evidence.add(photos[i], c.photoId)
  })
  await complete(tx)
  return index(rows)
}
export async function saveCase(record: Complaint, photo?: Blob) {
  const db = await database()
  const tx = db.transaction(['cases', 'photos'], 'readwrite')
  const records = tx.objectStore('cases')
  if (photo) {
    records.add(record)
    tx.objectStore('photos').add(photo, record.photoId)
  } else {
    // Refuse a stale action if a second tab has updated or removed this case.
    const current = records.get(record.id)
    current.onsuccess = () => {
      if (current.result?.events.at(-1)?.id !== record.events.at(-2)?.id) tx.abort()
      else records.put(record)
    }
  }
  await complete(tx)
  return readCases()
}
export async function readPhoto(id: string): Promise<Blob> {
  const db = await database()
  const tx = db.transaction('photos')
  const file = tx.objectStore('photos').get(id)
  await complete(tx)
  if (!file.result) throw new Error('Missing photo')
  return file.result
}
export async function compress(file: File) {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || !file.size)
    throw new Error('Invalid photo')
  const img = new Image()
  const url = URL.createObjectURL(file)
  try {
    img.src = url
    await img.decode()
    const ratio = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(img, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.87, 0.75, 0.6]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      )
      if (blob && (blob.size < 1000000 || quality === 0.6)) return blob
    }
    throw new Error('Compression failed')
  } finally {
    URL.revokeObjectURL(url)
  }
}
