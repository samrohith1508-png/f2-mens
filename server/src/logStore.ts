/**
 * Message log persistence. A JSON file keeps the reference server dependency-free;
 * swap for a database table (e.g. PostgreSQL `whatsapp_messages`) in production.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { config } from './config.js'

export type LogStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed'

export interface ServerMessageLog {
  logId?: string
  orderId: string
  to: string
  type: string
  templateName: string
  providerMessageId: string
  status: LogStatus
  attempts: number
  error?: string
  createdAt: string
  updatedAt: string
}

let cache: ServerMessageLog[] | null = null

function load(): ServerMessageLog[] {
  if (cache) return cache
  try {
    cache = JSON.parse(readFileSync(config.logFile, 'utf8')) as ServerMessageLog[]
  } catch {
    cache = []
  }
  return cache
}

function persist() {
  mkdirSync(dirname(config.logFile), { recursive: true })
  const tmp = `${config.logFile}.tmp`
  writeFileSync(tmp, JSON.stringify(cache, null, 2))
  renameSync(tmp, config.logFile)
}

export function listLogs(limit = 500): ServerMessageLog[] {
  return load().slice(0, limit)
}

export function addLog(log: ServerMessageLog) {
  load().unshift(log)
  cache = cache!.slice(0, 5000)
  persist()
}

const RANK: Record<LogStatus, number> = { queued: 0, sent: 1, delivered: 2, read: 3, failed: 4 }

/** Apply a webhook status update. Ignores out-of-order updates (e.g. "delivered" after "read"). */
export function updateByProviderId(providerMessageId: string, status: LogStatus, error?: string): boolean {
  const log = load().find((l) => l.providerMessageId === providerMessageId)
  if (!log) return false
  if (status !== 'failed' && RANK[status] <= RANK[log.status]) return false
  log.status = status
  log.error = error
  log.updatedAt = new Date().toISOString()
  persist()
  return true
}
