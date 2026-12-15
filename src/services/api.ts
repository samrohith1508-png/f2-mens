/**
 * Minimal fetch wrapper for the optional F2 MENS backend (see /server).
 * All calls time out and convert network / HTTP failures into ApiError so the
 * UI can show a clear message instead of failing silently.
 */
export class ApiError extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(
  baseUrl: string,
  path: string,
  init: RequestInit & { timeoutMs?: number; adminKey?: string } = {},
): Promise<T> {
  if (!baseUrl) throw new ApiError('Backend API URL is not configured.')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 12_000)
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init.adminKey ? { Authorization: `Bearer ${init.adminKey}` } : {}),
        ...init.headers,
      },
    })
    const text = await res.text()
    const data = text ? (JSON.parse(text) as unknown) : null
    if (!res.ok) {
      const msg = (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`
      throw new ApiError(msg, res.status)
    }
    return data as T
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err instanceof DOMException && err.name === 'AbortError') throw new ApiError('The server took too long to respond.')
    throw new ApiError('Could not reach the server. Check the API URL and that the backend is running.')
  } finally {
    clearTimeout(timer)
  }
}
