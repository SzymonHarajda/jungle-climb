import { useCallback, useEffect, useMemo, useState } from 'react'
import type { AppState, Game, Rank, StudyEntry } from '../types'
import { loadState, saveState } from '../lib/storage'
import { rankToScore, scoreToRank, uid } from '../lib/utils'

const shiftRank = (r: Rank, delta: number, gmThresholdLp: number): Rank =>
  scoreToRank(rankToScore(r, gmThresholdLp) + delta, gmThresholdLp)

export function useAppState() {
  const [state, setStateRaw] = useState<AppState>(loadState)
  /** Zwiększany wyłącznie przy lokalnych zmianach użytkownika (do auto-push do Gist) */
  const [localRevision, setLocalRevision] = useState(0)

  useEffect(() => saveState(state), [state])

  // synchronizacja między kartami tej samej przeglądarki
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'jungle-climb:v1') setStateRaw(loadState())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /** Lokalna mutacja: aktualizuje updatedAt i wyzwala debounced push do Gista */
  const mutate = useCallback((updater: (prev: AppState) => AppState) => {
    setStateRaw((prev) => {
      const next = updater(prev)
      if (next === prev) return prev
      return { ...next, updatedAt: new Date().toISOString() }
    })
    setLocalRevision((r) => r + 1)
  }, [])

  /** Zastąpienie stanu (Import JSON / Reset / Demo) — traktowane jako lokalna zmiana */
  const replaceState = useCallback((next: AppState) => {
    setStateRaw({ ...next, updatedAt: new Date().toISOString() })
    setLocalRevision((r) => r + 1)
  }, [])

  /** Aplikuje stan pobrany z chmury (Gist Pull) bez wywoływania echo-pusha */
  const applyRemoteState = useCallback((remote: AppState) => {
    setStateRaw(remote)
  }, [])

  const blockGames = useMemo(
    () => state.games.filter((g) => g.blockId === state.session.blockId),
    [state.games, state.session.blockId],
  )

  const upsertGame = useCallback(
    (g: Game) => {
      mutate((s) => {
        const prev = s.games.find((x) => x.id === g.id)
        if (prev) {
          return {
            ...s,
            rank: shiftRank(s.rank, g.lpChange - prev.lpChange, s.gmThresholdLp),
            games: s.games.map((x) => (x.id === g.id ? g : x)),
          }
        }
        // nowa gra: jeśli bieżący blok jest pełny (3 gry) — automatycznie otwieramy kolejny
        let session = s.session
        const inBlock = s.games.filter((x) => x.blockId === session.blockId).length
        if (inBlock >= 3) session = { blockId: uid(), startedAt: new Date().toISOString() }
        return {
          ...s,
          session,
          rank: shiftRank(s.rank, g.lpChange, s.gmThresholdLp),
          games: [...s.games, { ...g, blockId: session.blockId }],
        }
      })
    },
    [mutate],
  )

  const deleteGame = useCallback(
    (id: string) => {
      mutate((s) => {
        const g = s.games.find((x) => x.id === id)
        if (!g) return s
        return {
          ...s,
          rank: shiftRank(s.rank, -g.lpChange, s.gmThresholdLp),
          games: s.games.filter((x) => x.id !== id),
        }
      })
    },
    [mutate],
  )

  const newBlock = useCallback(
    () => mutate((s) => ({ ...s, session: { blockId: uid(), startedAt: new Date().toISOString() } })),
    [mutate],
  )

  const setRank = useCallback((rank: Rank) => mutate((s) => ({ ...s, rank })), [mutate])
  const setWeeklyGoal = useCallback((weeklyGoal: string) => mutate((s) => ({ ...s, weeklyGoal })), [mutate])
  const patch = useCallback((p: Partial<AppState>) => mutate((s) => ({ ...s, ...p })), [mutate])

  const addStudy = useCallback(
    (e: Omit<StudyEntry, 'id' | 'date'>) =>
      mutate((s) => ({ ...s, study: [{ ...e, id: uid(), date: new Date().toISOString() }, ...s.study] })),
    [mutate],
  )
  const updateStudy = useCallback(
    (e: StudyEntry) => mutate((s) => ({ ...s, study: s.study.map((x) => (x.id === e.id ? e : x)) })),
    [mutate],
  )
  const deleteStudy = useCallback(
    (id: string) => mutate((s) => ({ ...s, study: s.study.filter((x) => x.id !== id) })),
    [mutate],
  )

  /** Usuwa dane przykładowe i cofa ich wpływ na LP. */
  const clearMock = useCallback(() => {
    mutate((s) => {
      const mock = s.games.filter((g) => g.isMock)
      const net = mock.reduce((a, g) => a + g.lpChange, 0)
      return {
        ...s,
        rank: shiftRank(s.rank, -net, s.gmThresholdLp),
        games: s.games.filter((g) => !g.isMock),
        study: s.study.filter((x) => !x.isMock),
      }
    })
  }, [mutate])

  return {
    state,
    localRevision,
    setState: replaceState,
    applyRemoteState,
    blockGames,
    upsertGame,
    deleteGame,
    newBlock,
    setRank,
    setWeeklyGoal,
    patch,
    addStudy,
    updateStudy,
    deleteStudy,
    clearMock,
  }
}

export type AppApi = ReturnType<typeof useAppState>
