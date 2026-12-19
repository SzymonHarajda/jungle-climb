import type { AppState } from '../types'
import { normalize } from './storage'

export const GIST_FILENAME = 'lol-tracker-data.json'
const GIST_API = 'https://api.github.com/gists'

interface GistFilePayload {
  filename?: string
  content?: string
  truncated?: boolean
  raw_url?: string
}

interface GistApiResponse {
  id: string
  html_url?: string
  updated_at?: string
  files?: Record<string, GistFilePayload | undefined>
  message?: string
}

function buildHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  }
}

async function formatApiError(res: Response): Promise<string> {
  let detail = ''
  try {
    const body = (await res.json()) as { message?: string }
    if (body?.message) detail = body.message
  } catch {
    // ignore non-json error body
  }
  if (res.status === 401) return 'Nieprawidłowy GitHub PAT (401 Unauthorized).'
  if (res.status === 403) return detail ? `Brak uprawnień lub limit API (403): ${detail}` : 'Brak uprawnień tokena (wymagany scope gist).'
  if (res.status === 404) return 'Nie znaleziono Gista o podanym ID (404).'
  return detail ? `GitHub API (${res.status}): ${detail}` : `Błąd GitHub API (HTTP ${res.status}).`
}

export async function createPrivateGist(
  token: string,
  state: AppState,
): Promise<{ id: string; htmlUrl: string; updatedAt: string }> {
  const payloadState: AppState = {
    ...state,
    updatedAt: state.updatedAt === '1970-01-01T00:00:00.000Z' ? new Date().toISOString() : state.updatedAt,
  }
  const res = await fetch(GIST_API, {
    method: 'POST',
    headers: buildHeaders(token),
    body: JSON.stringify({
      description: 'Jungle Climb — LoL Progress Tracker Backup',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payloadState, null, 2),
        },
      },
    }),
  })

  if (!res.ok) throw new Error(await formatApiError(res))
  const data = (await res.json()) as GistApiResponse
  return {
    id: data.id,
    htmlUrl: data.html_url ?? `https://gist.github.com/${data.id}`,
    updatedAt: data.updated_at ?? payloadState.updatedAt,
  }
}

export async function pushGist(
  token: string,
  gistId: string,
  state: AppState,
): Promise<{ updatedAt: string }> {
  const res = await fetch(`${GIST_API}/${encodeURIComponent(gistId.trim())}`, {
    method: 'PATCH',
    headers: buildHeaders(token),
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(state, null, 2),
        },
      },
    }),
  })

  if (!res.ok) throw new Error(await formatApiError(res))
  const data = (await res.json()) as GistApiResponse
  return {
    updatedAt: data.updated_at ?? state.updatedAt,
  }
}

export async function pullGist(
  token: string,
  gistId: string,
): Promise<{ state: AppState; gistUpdatedAt: string }> {
  const res = await fetch(`${GIST_API}/${encodeURIComponent(gistId.trim())}`, {
    method: 'GET',
    headers: buildHeaders(token),
    cache: 'no-store',
  })

  if (!res.ok) throw new Error(await formatApiError(res))
  const data = (await res.json()) as GistApiResponse
  const files = data.files ?? {}
  const file =
    files[GIST_FILENAME] ??
    Object.values(files).find((f) => f?.filename?.endsWith('.json'))

  if (!file) {
    throw new Error(`Brak pliku ${GIST_FILENAME} w podanym Giście.`)
  }

  let content = file.content ?? ''
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, { cache: 'no-store' })
    if (!rawRes.ok) throw new Error(`Nie udało się pobrać pełnego pliku z Gista (HTTP ${rawRes.status}).`)
    content = await rawRes.text()
  }

  if (!content.trim()) {
    throw new Error(`Plik ${GIST_FILENAME} w Giście jest pusty.`)
  }

  const parsed = normalize(JSON.parse(content))
  // Jeśli plik z Gista nie miał własnego updatedAt, użyj updated_at samego Gista
  const updatedAt =
    parsed.updatedAt === '1970-01-01T00:00:00.000Z' && data.updated_at
      ? data.updated_at
      : parsed.updatedAt

  return {
    state: { ...parsed, updatedAt },
    gistUpdatedAt: data.updated_at ?? updatedAt,
  }
}
