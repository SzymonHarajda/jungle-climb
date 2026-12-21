import type { Champion, Game, Rank, Role } from '../types'
import { DIVISIONS, TIERS } from '../types'

export const uid = () =>
  (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36))

/** "3:18" -> 198; zwraca null dla niepoprawnych wartości */
export function parseClear(v: string): number | null {
  const s = v.trim()
  if (!s) return null
  const m = s.match(/^(\d{1,2})[:.,](\d{1,2})$/)
  if (m) {
    const sec = Number(m[2])
    if (sec >= 60) return null
    return Number(m[1]) * 60 + sec
  }
  if (/^\d{3}$/.test(s)) return Number(s[0]) * 60 + Number(s.slice(1)) // "318"
  if (/^\d{4}$/.test(s)) return Number(s.slice(0, 2)) * 60 + Number(s.slice(2)) // "2740"
  return null
}

export function fmtClear(sec: number | null | undefined): string {
  if (sec == null || Number.isNaN(sec)) return '—'
  const s = Math.round(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export const fmtLp = (n: number) => (n > 0 ? `+${n}` : `${n}`)

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

/* ---------- Skala rang ----------
 * Iron IV 0 LP = 0, każda dywizja = 100 pkt.
 * Od Mastera ranga jest bez dywizji: Master 0 LP = 2800.
 * Próg GM (LP w Masterze) jest konfigurowalny w Ustawieniach (domyślnie 1500 LP).
 */
export const MASTER_BASE = 7 * 400
export const DEFAULT_GM_THRESHOLD_LP = 1500

export const gmScore = (gmThresholdLp = DEFAULT_GM_THRESHOLD_LP) =>
  MASTER_BASE + Math.max(0, Math.round(gmThresholdLp))

export const isApex = (tier: Rank['tier']) =>
  tier === 'Master' || tier === 'Grandmaster' || tier === 'Challenger'

export function rankToScore(r: Rank, gmThresholdLp = DEFAULT_GM_THRESHOLD_LP): number {
  const t = TIERS.indexOf(r.tier)
  if (isApex(r.tier)) {
    const extra = r.tier === 'Grandmaster' ? gmThresholdLp : r.tier === 'Challenger' ? gmThresholdLp + 300 : 0
    return MASTER_BASE + Math.max(extra, r.lp)
  }
  return t * 400 + DIVISIONS.indexOf(r.division) * 100 + r.lp
}

export function scoreToRank(score: number, gmThresholdLp = DEFAULT_GM_THRESHOLD_LP): Rank {
  if (score >= MASTER_BASE) {
    const lp = score - MASTER_BASE
    return { tier: lp >= gmThresholdLp ? 'Grandmaster' : 'Master', division: 'I', lp }
  }
  const s = Math.max(0, score)
  const t = Math.floor(s / 400)
  const d = Math.floor((s % 400) / 100)
  return { tier: TIERS[t], division: DIVISIONS[d], lp: s % 100 }
}

export function rankLabel(r: Rank): string {
  return isApex(r.tier) ? `${r.tier} ${r.lp} LP` : `${r.tier} ${r.division} · ${r.lp} LP`
}

export function shortRank(score: number, gmThresholdLp = DEFAULT_GM_THRESHOLD_LP): string {
  const r = scoreToRank(score, gmThresholdLp)
  if (isApex(r.tier)) return r.lp >= gmThresholdLp ? `GM` : `M ${r.lp}`
  return `${r.tier[0]}${4 - DIVISIONS.indexOf(r.division)}`
}

/** Zwraca skróconą etykietę zakresu miesięcy kalendarzowych dla danej fazy planu. */
export function phaseCalendarRange(startDateIso: string, monthStart: number, monthEnd: number): string {
  const base = new Date(startDateIso)
  if (Number.isNaN(base.getTime())) return ''
  const fmt = (offset: number) => {
    const d = new Date(base.getFullYear(), base.getMonth() + offset, 1)
    return d.toLocaleDateString('pl-PL', { month: 'short', year: '2-digit' })
  }
  const a = fmt(Math.max(0, monthStart - 1))
  const b = fmt(Math.max(0, monthEnd - 1))
  return a === b ? a : `${a} – ${b}`
}

export const CHAMP_COLOR: Record<Champion, string> = {
  Rengar: '#f59e0b',
  Nidalee: '#10b981',
  Inny: '#8b5cf6',
}

export const CHAMP_TEXT: Record<Champion, string> = {
  Rengar: 'text-amber-400',
  Nidalee: 'text-emerald-400',
  Inny: 'text-violet-400',
}

export const CHAMP_BG: Record<Champion, string> = {
  Rengar: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
  Nidalee: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
  Inny: 'bg-violet-500/10 border-violet-500/30 text-violet-300',
}

export const ROLE_SHORT: Record<Role, string> = {
  Jungle: 'JNG',
  Top: 'TOP',
  Mid: 'MID',
  ADC: 'ADC',
  Support: 'SUP',
}

export const gameRole = (g: Pick<Game, 'role'>): Role => g.role ?? 'Jungle'
export const isFillGame = (g: Pick<Game, 'role'>): boolean => gameRole(g) !== 'Jungle'
export const championDisplay = (g: Pick<Game, 'champion' | 'customChampion'>): string =>
  g.champion === 'Inny' && g.customChampion?.trim() ? g.customChampion.trim() : g.champion
