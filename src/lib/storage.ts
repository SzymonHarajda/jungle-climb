import type { AppState, Game, GistConfig, RoadmapPhase, Role } from '../types'
import { ROLES } from '../types'
import { createDefaultPhases, createDefaultState } from './mock'
import { DEFAULT_GM_THRESHOLD_LP, championDisplay, fmtClear, gameRole, uid } from './utils'

const KEY = 'jungle-climb:v1'
const GIST_CONFIG_KEY = 'jungle-climb:gist-config'

export function loadGistConfig(): GistConfig {
  try {
    const raw = localStorage.getItem(GIST_CONFIG_KEY)
    if (!raw) return { token: '', gistId: '' }
    const o = JSON.parse(raw) as Partial<GistConfig>
    return {
      token: typeof o.token === 'string' ? o.token : '',
      gistId: typeof o.gistId === 'string' ? o.gistId : '',
    }
  } catch {
    return { token: '', gistId: '' }
  }
}

export function saveGistConfig(cfg: GistConfig) {
  try {
    if (!cfg.token && !cfg.gistId) {
      localStorage.removeItem(GIST_CONFIG_KEY)
    } else {
      localStorage.setItem(GIST_CONFIG_KEY, JSON.stringify(cfg))
    }
  } catch (e) {
    console.error('Nie udało się zapisać konfiguracji Gist w localStorage', e)
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return createDefaultState(true)
    return normalize(JSON.parse(raw))
  } catch {
    return createDefaultState(true)
  }
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch (e) {
    console.error('Nie udało się zapisać do localStorage', e)
  }
}

/** Waliduje i uzupełnia brakujące pola (import / stare wersje). */
export function normalize(input: unknown): AppState {
  if (!input || typeof input !== 'object') throw new Error('Niepoprawny plik')
  const o = input as Partial<AppState>
  if (!Array.isArray(o.games)) throw new Error('Brak tablicy "games" w pliku')
  const def = createDefaultState(false)
  const gmThresholdLp =
    typeof o.gmThresholdLp === 'number' && Number.isFinite(o.gmThresholdLp) && o.gmThresholdLp >= 0
      ? Math.round(o.gmThresholdLp)
      : DEFAULT_GM_THRESHOLD_LP
  const phases: RoadmapPhase[] =
    Array.isArray(o.phases) && o.phases.length > 0
      ? (o.phases as Partial<RoadmapPhase>[]).map((p, idx) => ({
          id: p.id || uid(),
          title: p.title?.trim() || `Faza ${idx + 1}`,
          monthStart: Math.max(1, Number(p.monthStart) || 1),
          monthEnd: Math.max(Math.max(1, Number(p.monthStart) || 1), Number(p.monthEnd) || 1),
          targetRank: p.targetRank ?? '',
          focus: Array.isArray(p.focus) ? p.focus.map(String) : [],
          kpiType: p.kpiType ?? 'none',
          kpiTarget: Number.isFinite(Number(p.kpiTarget)) ? Number(p.kpiTarget) : 0,
        }))
      : createDefaultPhases()
  return {
    ...def,
    ...o,
    version: 1,
    updatedAt: typeof o.updatedAt === 'string' && !Number.isNaN(Date.parse(o.updatedAt))
      ? o.updatedAt
      : '1970-01-01T00:00:00.000Z',
    gmThresholdLp,
    phases,
    rank: { ...def.rank, ...o.rank },
    startRank: { ...def.startRank, ...o.startRank },
    session: { ...def.session, ...o.session },
    study: Array.isArray(o.study) ? o.study : [],
    games: (o.games as Partial<Game>[]).map((g) => ({
      deathTags: [],
      deathNote: '',
      earlyGameNotes: '',
      takeaway: '',
      firstClear: null,
      duration: null,
      microGoalScore: 3,
      mental: 'Neutralny',
      blockId: 'imported',
      ...g,
      role: g.role && ROLES.includes(g.role as Role) ? g.role : 'Jungle',
      customChampion: typeof g.customChampion === 'string' ? g.customChampion : '',
    })) as Game[],
  }
}

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const stamp = () => new Date().toISOString().slice(0, 10)

export function exportJson(s: AppState) {
  download(`jungle-climb-backup-${stamp()}.json`, JSON.stringify(s, null, 2), 'application/json')
}

export function readJsonFile(file: File): Promise<AppState> {
  return file.text().then((t) => normalize(JSON.parse(t)))
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v)
  return /[";\n\r,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function exportCsv(games: Game[]) {
  const head = [
    'Data',
    'Rola',
    'Champion',
    'Przeciwnik',
    'Wynik',
    'LP',
    'Pierwszy clear',
    'Czas gry',
    'Mikro-cel (1-5)',
    'Stan mentalny',
    'Tagi śmierci',
    'Opis śmierci',
    'Early Game (0-10)',
    'Wniosek',
  ]
  const rows = [...games]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((g) =>
      [
        new Date(g.date).toLocaleString('pl-PL'),
        gameRole(g),
        championDisplay(g),
        g.enemyJungler,
        g.result,
        g.lpChange,
        fmtClear(g.firstClear),
        fmtClear(g.duration),
        g.microGoalScore,
        g.mental,
        g.deathTags.join(' | '),
        g.deathNote,
        g.earlyGameNotes,
        g.takeaway,
      ]
        .map(csvCell)
        .join(','),
    )
  // BOM => Excel poprawnie czyta polskie znaki
  download(`jungle-climb-games-${stamp()}.csv`, '\uFEFF' + [head.join(','), ...rows].join('\r\n'), 'text/csv;charset=utf-8')
}
