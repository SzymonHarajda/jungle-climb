import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppState, GistConfig, SyncState } from '../types'
import { createPrivateGist, pullGist, pushGist } from '../lib/gistSync'
import { loadGistConfig, saveGistConfig } from '../lib/storage'

const DEBOUNCE_MS = 1500

export interface SyncActionResult {
  ok: boolean
  message: string
}

const parseTs = (iso: string | undefined) => {
  const t = iso ? Date.parse(iso) : NaN
  return Number.isNaN(t) ? 0 : t
}

export function useGistSync(
  state: AppState,
  localRevision: number,
  applyRemoteState: (remote: AppState) => void,
) {
  const [config, setConfigRaw] = useState<GistConfig>(loadGistConfig)
  const isConfigured = Boolean(config.token.trim() && config.gistId.trim())

  const [sync, setSync] = useState<SyncState>(() => ({
    status: isConfigured ? 'syncing' : 'local',
    lastSyncedAt: null,
    error: null,
  }))

  const stateRef = useRef(state)
  stateRef.current = state
  const revRef = useRef(localRevision)
  revRef.current = localRevision
  const configRef = useRef(config)
  configRef.current = config

  const timerRef = useRef<number | null>(null)
  const seqRef = useRef(0)

  const clearDebounce = () => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const updateConfig = useCallback((patch: Partial<GistConfig>) => {
    setConfigRaw((prev) => {
      const next: GistConfig = {
        token: patch.token ?? prev.token,
        gistId: patch.gistId ?? prev.gistId,
      }
      saveGistConfig(next)
      if (!next.token.trim() || !next.gistId.trim()) {
        clearDebounce()
        setSync({ status: 'local', lastSyncedAt: null, error: null })
      }
      return next
    })
  }, [])

  // 1) Pull przy starcie (jeśli token i Gist ID są skonfigurowane)
  useEffect(() => {
    const { token, gistId } = configRef.current
    if (!token.trim() || !gistId.trim()) {
      setSync({ status: 'local', lastSyncedAt: null, error: null })
      return
    }

    let cancelled = false
    const startRev = revRef.current
    const seq = ++seqRef.current
    setSync((s) => ({ ...s, status: 'syncing', error: null }))

    ;(async () => {
      try {
        const remote = await pullGist(token, gistId)
        if (cancelled || seq !== seqRef.current) return

        // Jeśli użytkownik zdążył coś lokalnie edytować w trakcie pobierania, nie nadpisuj jego edycji
        if (revRef.current !== startRev) return

        const remoteTs = parseTs(remote.state.updatedAt)
        const localTs = parseTs(stateRef.current.updatedAt)

        if (remoteTs > localTs) {
          applyRemoteState(remote.state)
          setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
        } else if (localTs > remoteTs) {
          await pushGist(token, gistId, stateRef.current)
          if (cancelled || seq !== seqRef.current) return
          setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
        } else {
          setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
        }
      } catch (e) {
        if (cancelled || seq !== seqRef.current) return
        setSync((s) => ({
          ...s,
          status: 'error',
          error: (e as Error).message || 'Nie udało się pobrać danych z GitHub Gist.',
        }))
      }
    })()

    return () => {
      cancelled = true
    }
    // Celowo uruchamiane raz przy starcie aplikacji
  }, [applyRemoteState])

  // 2) Auto-sync (Push) po każdej lokalnej zmianie z debounce 1.5s
  useEffect(() => {
    if (localRevision === 0) return
    const { token, gistId } = configRef.current
    if (!token.trim() || !gistId.trim()) return

    clearDebounce()
    setSync((s) => ({ ...s, status: 'syncing', error: null }))

    timerRef.current = window.setTimeout(async () => {
      timerRef.current = null
      const cur = configRef.current
      if (!cur.token.trim() || !cur.gistId.trim()) return
      const seq = ++seqRef.current
      try {
        await pushGist(cur.token, cur.gistId, stateRef.current)
        if (seq !== seqRef.current) return
        setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
      } catch (e) {
        if (seq !== seqRef.current) return
        setSync((s) => ({
          ...s,
          status: 'error',
          error: (e as Error).message || 'Nie udało się wysłać zmian do GitHub Gist.',
        }))
      }
    }, DEBOUNCE_MS)

    return clearDebounce
  }, [localRevision])

  // 3) Ręczne akcje w Ustawieniach
  const createGist = useCallback(async (): Promise<SyncActionResult> => {
    const token = configRef.current.token.trim()
    if (!token) return { ok: false, message: 'Najpierw wklej GitHub Personal Access Token.' }

    clearDebounce()
    const seq = ++seqRef.current
    setSync((s) => ({ ...s, status: 'syncing', error: null }))

    try {
      const payload: AppState = {
        ...stateRef.current,
        updatedAt:
          stateRef.current.updatedAt === '1970-01-01T00:00:00.000Z'
            ? new Date().toISOString()
            : stateRef.current.updatedAt,
      }
      const created = await createPrivateGist(token, payload)
      if (seq !== seqRef.current) return { ok: true, message: 'Utworzono prywatny Gist.' }
      applyRemoteState(payload)
      updateConfig({ gistId: created.id })
      setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
      return { ok: true, message: `Utworzono prywatny Gist (${created.id}) i zapisano dane.` }
    } catch (e) {
      const msg = (e as Error).message || 'Nie udało się utworzyć prywatnego Gista.'
      setSync((s) => ({ ...s, status: 'error', error: msg }))
      return { ok: false, message: msg }
    }
  }, [applyRemoteState, updateConfig])

  const manualPush = useCallback(async (): Promise<SyncActionResult> => {
    const { token, gistId } = configRef.current
    if (!token.trim() || !gistId.trim()) {
      return { ok: false, message: 'Uzupełnij Token PAT oraz Gist ID.' }
    }

    clearDebounce()
    const seq = ++seqRef.current
    setSync((s) => ({ ...s, status: 'syncing', error: null }))

    try {
      const payload: AppState = {
        ...stateRef.current,
        updatedAt: new Date().toISOString(),
      }
      await pushGist(token, gistId, payload)
      if (seq !== seqRef.current) return { ok: true, message: 'Wysłano dane.' }
      applyRemoteState(payload)
      setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
      return { ok: true, message: `Wysłano ${payload.games.length} gier do GitHub Gist.` }
    } catch (e) {
      const msg = (e as Error).message || 'Błąd wysyłania (Push).'
      setSync((s) => ({ ...s, status: 'error', error: msg }))
      return { ok: false, message: msg }
    }
  }, [applyRemoteState])

  const manualPull = useCallback(async (): Promise<SyncActionResult> => {
    const { token, gistId } = configRef.current
    if (!token.trim() || !gistId.trim()) {
      return { ok: false, message: 'Uzupełnij Token PAT oraz Gist ID.' }
    }

    clearDebounce()
    const seq = ++seqRef.current
    setSync((s) => ({ ...s, status: 'syncing', error: null }))

    try {
      const remote = await pullGist(token, gistId)
      if (seq !== seqRef.current) return { ok: true, message: 'Pobrano dane.' }

      const remoteTs = parseTs(remote.state.updatedAt)
      const localTs = parseTs(stateRef.current.updatedAt)

      if (localTs > remoteTs) {
        const proceed = confirm(
          'Lokalne dane wyglądają na nowsze niż wersja w Giście. Czy na pewno chcesz je nadpisać danymi z chmury?',
        )
        if (!proceed) {
          setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
          return { ok: true, message: 'Anulowano nadpisanie — zachowano lokalne dane.' }
        }
      }

      applyRemoteState(remote.state)
      setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: null })
      return { ok: true, message: `Pobrano stan z Gist (${remote.state.games.length} gier).` }
    } catch (e) {
      const msg = (e as Error).message || 'Błąd pobierania (Pull).'
      setSync((s) => ({ ...s, status: 'error', error: msg }))
      return { ok: false, message: msg }
    }
  }, [applyRemoteState])

  const disconnect = useCallback(() => {
    clearDebounce()
    seqRef.current++
    updateConfig({ token: '', gistId: '' })
    setSync({ status: 'local', lastSyncedAt: null, error: null })
  }, [updateConfig])

  return {
    config,
    isConfigured,
    sync,
    updateConfig,
    createGist,
    manualPush,
    manualPull,
    disconnect,
  }
}

export type GistSyncApi = ReturnType<typeof useGistSync>
