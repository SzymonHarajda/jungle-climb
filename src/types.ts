export const CHAMPIONS = ['Rengar', 'Nidalee', 'Inny'] as const
export type Champion = (typeof CHAMPIONS)[number]

export const ROLES = ['Jungle', 'Top', 'Mid', 'ADC', 'Support'] as const
export type Role = (typeof ROLES)[number]

export const MENTAL_STATES = ['Skupiony', 'Neutralny', 'Zmęczony', 'Tilt'] as const
export type Mental = (typeof MENTAL_STATES)[number]

export const DEATH_TAGS = [
  'Brak prio',
  'Zły recall',
  'Greedy invade',
  'Brak trackingu',
  'Mechanika',
] as const
export type DeathTag = (typeof DEATH_TAGS)[number]

export type Result = 'W' | 'L'

export interface Game {
  id: string
  /** ISO timestamp */
  date: string
  /** Rola w grze — domyślnie 'Jungle'; inne wartości oznaczają grę Fill (off-role) */
  role?: Role
  champion: Champion
  /** Opcjonalna nazwa championa gdy wybrano 'Inny' (np. Nautilus, Ornn) */
  customChampion?: string
  enemyJungler: string
  result: Result
  lpChange: number
  /** Czas pierwszego clearu w sekundach (null = nie zmierzono) */
  firstClear: number | null
  /** Długość gry w sekundach (opcjonalnie — cel fazy 3: < 28 min) */
  duration: number | null
  /** 1–5 */
  microGoalScore: number
  mental: Mental
  earlyGameNotes: string
  deathTags: DeathTag[]
  deathNote: string
  takeaway: string
  /** ID 3-Blocku, w którym zagrano grę */
  blockId: string
  isMock?: boolean
}

export const TIERS = [
  'Iron',
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Emerald',
  'Diamond',
  'Master',
  'Grandmaster',
  'Challenger',
] as const
export type Tier = (typeof TIERS)[number]
export const DIVISIONS = ['IV', 'III', 'II', 'I'] as const
export type Division = (typeof DIVISIONS)[number]

export interface Rank {
  tier: Tier
  division: Division
  lp: number
}

export interface Session {
  blockId: string
  startedAt: string
}

export interface StudyEntry {
  id: string
  date: string
  url: string
  title: string
  matchup: string
  notes: string
  isMock?: boolean
}

export type PhaseKpiType =
  | 'avgClear'
  | 'greedyInvades'
  | 'avgWinDuration'
  | 'winRate'
  | 'avgMicro'
  | 'none'

export interface RoadmapPhase {
  id: string
  title: string
  /** Zakres miesięcy planu (1-indeksowany, np. 1–3) */
  monthStart: number
  monthEnd: number
  /** Opcjonalny cel rangowy na koniec fazy, np. "Diamond IV" */
  targetRank?: string
  /** Lista celów do realizacji w fazie */
  focus: string[]
  /** Automatyczny wskaźnik KPI w karcie fazy */
  kpiType: PhaseKpiType
  /** Próg KPI (sekundy dla czasów, % dla WR, liczba dla reszty) */
  kpiTarget: number
}

export interface AppState {
  version: 1
  /** Ostatnia modyfikacja stanu (ISO) — służy do porównywania przy syncu z Gist */
  updatedAt: string
  /** Data rozpoczęcia planu (ISO) */
  startDate: string
  rank: Rank
  /** Ranga na start — punkt odniesienia dla paska postępu */
  startRank: Rank
  /** Próg LP w Masterze wymagany do Grandmastera */
  gmThresholdLp: number
  /** Konfigurowalne fazy i cele czasowe */
  phases: RoadmapPhase[]
  weeklyGoal: string
  session: Session
  games: Game[]
  study: StudyEntry[]
}

export interface GistConfig {
  token: string
  gistId: string
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error'

export interface SyncState {
  status: SyncStatus
  lastSyncedAt: string | null
  error: string | null
}
