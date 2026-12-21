import type { DeathTag, Game, Mental, Rank, Role } from '../types'
import { DEATH_TAGS } from '../types'
import { championDisplay, gameRole, isFillGame, rankToScore } from './utils'

export const byDateAsc = (a: Game, b: Game) => a.date.localeCompare(b.date)
export const byDateDesc = (a: Game, b: Game) => b.date.localeCompare(a.date)

export function winRate(games: Game[]): number | null {
  if (!games.length) return null
  return (games.filter((g) => g.result === 'W').length / games.length) * 100
}

export function record(games: Game[]) {
  const w = games.filter((g) => g.result === 'W').length
  return { w, l: games.length - w }
}

export function avg(nums: number[]): number | null {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null
}

export const avgClear = (games: Game[]) =>
  avg(
    games
      .filter((g) => !isFillGame(g))
      .map((g) => g.firstClear)
      .filter((v): v is number => v != null),
  )

export const avgDuration = (games: Game[]) =>
  avg(games.map((g) => g.duration).filter((v): v is number => v != null))

export function avgMicro(games: Game[], last = 10) {
  return avg([...games].sort(byDateDesc).slice(0, last).map((g) => g.microGoalScore))
}

export function mistakeCounts(games: Game[]) {
  return DEATH_TAGS.map((tag) => {
    const withTag = games.filter((g) => g.deathTags.includes(tag))
    return {
      tag,
      loss: withTag.filter((g) => g.result === 'L').length,
      win: withTag.filter((g) => g.result === 'W').length,
      total: withTag.length,
    }
  }).sort((a, b) => b.total - a.total || b.loss - a.loss)
}

export function topMistake(games: Game[]): { tag: DeathTag; total: number } | null {
  const top = mistakeCounts(games)[0]
  return top && top.total > 0 ? { tag: top.tag, total: top.total } : null
}

export function matchups(games: Game[]) {
  const map = new Map<string, Game[]>()
  for (const g of games) {
    const k = g.enemyJungler.trim() || '—'
    map.set(k, [...(map.get(k) ?? []), g])
  }
  return [...map.entries()].map(([enemy, gs]) => {
    const r = record(gs)
    return {
      enemy,
      games: gs.length,
      ...r,
      wr: (r.w / gs.length) * 100,
      lp: gs.reduce((s, g) => s + g.lpChange, 0),
    }
  })
}

export function worstMatchup(games: Game[]) {
  const ms = matchups(games).filter((m) => m.l > 0)
  ms.sort((a, b) => a.wr - b.wr || b.l - a.l || a.lp - b.lp)
  return ms[0] ?? null
}

export function bestMatchup(games: Game[]) {
  const ms = matchups(games).filter((m) => m.w > 0)
  ms.sort((a, b) => b.wr - a.wr || b.w - a.w || b.lp - a.lp)
  return ms[0] ?? null
}

/**
 * Seria LP: liczona wstecz od bieżącej rangi, więc ręczna korekta rangi
 * zawsze pozostaje spójna z wykresem.
 */
export function lpSeries(games: Game[], current: Rank, gmThresholdLp?: number) {
  const sorted = [...games].sort(byDateAsc)
  const end = rankToScore(current, gmThresholdLp)
  const net = sorted.reduce((s, g) => s + g.lpChange, 0)
  let score = end - net
  const pts = [
    {
      idx: 0,
      label: 'Start',
      score,
      result: null as Game['result'] | null,
      champion: null as string | null,
      role: null as Role | null,
      enemy: '',
    },
  ]
  sorted.forEach((g, i) => {
    score += g.lpChange
    pts.push({
      idx: i + 1,
      label: `#${i + 1}`,
      score,
      result: g.result,
      champion: championDisplay(g),
      role: gameRole(g),
      enemy: g.enemyJungler,
    })
  })
  return pts
}

export function currentStreak(games: Game[]) {
  const s = [...games].sort(byDateDesc)
  if (!s.length) return null
  const r = s[0].result
  let n = 0
  for (const g of s) {
    if (g.result !== r) break
    n++
  }
  return { result: r, count: n }
}

const BAD_MENTAL: Mental[] = ['Zmęczony', 'Tilt']

export interface TiltState {
  triggered: boolean
  reasons: string[]
}

export function tiltGuard(blockGames: Game[]): TiltState {
  const reasons: string[] = []
  const sorted = [...blockGames].sort(byDateAsc)
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].result === 'L' && sorted[i - 1].result === 'L') {
      reasons.push('2 porażki z rzędu w bieżącym bloku')
      break
    }
  }
  const bad = sorted.find((g) => BAD_MENTAL.includes(g.mental))
  if (bad) reasons.push(`Zalogowany stan mentalny: ${bad.mental}`)
  return { triggered: reasons.length > 0, reasons }
}

export function mentalDistribution(games: Game[]) {
  const out: Record<Mental, number> = { Skupiony: 0, Neutralny: 0, Zmęczony: 0, Tilt: 0 }
  games.forEach((g) => out[g.mental]++)
  return out
}
