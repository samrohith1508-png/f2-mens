/**
 * Tiny reactive LocalStorage store used by every demo service.
 *
 * Services call `read`/`write`; React reads through `useStored` (see hooks),
 * which subscribes with useSyncExternalStore so every component updates
 * instantly, including across browser tabs (storage event).
 *
 * To move to a real backend, replace the service functions with API calls;
 * components only talk to services/hooks, never to LocalStorage directly.
 */
const PREFIX = 'f2mens:v1:'
type Listener = () => void
const listeners = new Map<string, Set<Listener>>()
const cache = new Map<string, unknown>()

export function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T
  let value = fallback
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw != null) value = JSON.parse(raw) as T
  } catch {
    value = fallback
  }
  cache.set(key, value)
  return value
}

export function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (err) {
    // Quota exceeded (e.g. many uploaded images): keep in memory and surface the error.
    cache.set(key, value)
    emit(key)
    throw new StorageError('Could not save to this browser’s storage. Free some space and try again.', err)
  }
  cache.set(key, value)
  emit(key)
}

export function remove(key: string): void {
  localStorage.removeItem(PREFIX + key)
  cache.delete(key)
  emit(key)
}

export function subscribe(key: string, fn: Listener): () => void {
  if (!listeners.has(key)) listeners.set(key, new Set())
  listeners.get(key)!.add(fn)
  return () => listeners.get(key)?.delete(fn)
}

function emit(key: string) {
  listeners.get(key)?.forEach((fn) => fn())
}

export function resetAllDemoData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k))
  sessionStorage.clear()
  cache.clear()
}

export class StorageError extends Error {
  cause?: unknown
  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'StorageError'
    this.cause = cause
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(PREFIX)) return
    const key = e.key.slice(PREFIX.length)
    cache.delete(key)
    emit(key)
  })
}
