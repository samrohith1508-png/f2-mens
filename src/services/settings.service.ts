import { DEFAULT_STORE_SETTINGS } from '../config/site'
import type { StoreSettings } from '../types'
import { read, write } from './storage'

export const SETTINGS_KEY = 'store-settings'

export function getStoreSettings(): StoreSettings {
  return { ...DEFAULT_STORE_SETTINGS, ...read<Partial<StoreSettings>>(SETTINGS_KEY, {}) }
}

export function saveStoreSettings(patch: Partial<StoreSettings>) {
  write(SETTINGS_KEY, { ...read<Partial<StoreSettings>>(SETTINGS_KEY, {}), ...patch })
}
