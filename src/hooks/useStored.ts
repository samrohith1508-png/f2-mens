import { useSyncExternalStore } from 'react'
import { read, subscribe } from '../services/storage'

/** Subscribe a component to a LocalStorage-backed key. */
export function useStored<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    (cb) => subscribe(key, cb),
    () => read<T>(key, fallback),
    () => fallback,
  )
}
