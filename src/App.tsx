import { useMemo, useState } from 'react'
import { BarChart3, CalendarCheck, History, Plus, Settings as SettingsIcon, Swords } from 'lucide-react'
import type { Game } from './types'
import { useAppState } from './hooks/useAppState'
import { useGistSync } from './hooks/useGistSync'
import { byDateDesc, currentStreak } from './lib/stats'
import { exportCsv } from './lib/storage'
import { isFillGame } from './lib/utils'
import { Header } from './components/Header'
import { SyncBadge } from './components/SyncBadge'
import { WeeklyGoalBanner } from './components/WeeklyGoalBanner'
import { Roadmap } from './components/Roadmap'
import { SessionManager } from './components/SessionManager'
import { GameLogger } from './components/GameLogger'
import { Dashboard } from './components/Dashboard'
import { GameHistory } from './components/GameHistory'
import { WeeklyReview } from './components/WeeklyReview'
import { Settings } from './components/Settings'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'history', label: 'Historia gier', icon: History },
  { id: 'review', label: 'Weekly Review', icon: CalendarCheck },
  { id: 'settings', label: 'Ustawienia', icon: SettingsIcon },
] as const
type Tab = (typeof TABS)[number]['id']

export default function App() {
  const app = useAppState()
  const { state } = app
  const gistSync = useGistSync(state, app.localRevision, app.applyRemoteState)
  const [tab, setTab] = useState<Tab>('dashboard')
  const [logger, setLogger] = useState<{ open: boolean; game: Game | null }>({ open: false, game: null })

  const lastChampion = useMemo(
    () => [...state.games].filter((g) => !isFillGame(g)).sort(byDateDesc)[0]?.champion ?? 'Rengar',
    [state.games],
  )
  const clearTarget = useMemo(
    () => state.phases.find((p) => p.kpiType === 'avgClear')?.kpiTarget ?? 200,
    [state.phases],
  )
  const openNew = () => setLogger({ open: true, game: null })
  const openEdit = (g: Game) => setLogger({ open: true, game: g })
  const openSettings = (sectionId?: string) => {
    setTab('settings')
    if (sectionId) {
      setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.06),transparent_50%)] px-4 pb-16 sm:px-6">
      <WeeklyGoalBanner value={state.weeklyGoal} onChange={app.setWeeklyGoal} />

      <div className="mx-auto max-w-7xl space-y-4 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-amber-500 to-emerald-500">
              <Swords className="size-4 text-zinc-950" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight">Jungle Climb</h1>
              <p className="text-[11px] text-zinc-500">Emerald → Grandmaster · Rengar / Nidalee · Deliberate Practice</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <SyncBadge sync={gistSync.sync} onClick={() => openSettings('cloud-sync')} />
            <button className="btn-primary" onClick={openNew}>
              <Plus className="size-4" /> Loguj grę
            </button>
          </div>
        </div>

        <Header
          rank={state.rank}
          startRank={state.startRank}
          gmThresholdLp={state.gmThresholdLp}
          onChange={app.setRank}
          onOpenSettings={() => openSettings()}
          streak={currentStreak(state.games)}
          totalGames={state.games.length}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <SessionManager blockGames={app.blockGames} startedAt={state.session.startedAt} onNewBlock={app.newBlock} onLog={openNew} />
          <div className="lg:col-span-2">
            <Roadmap
              startDate={state.startDate}
              phases={state.phases}
              games={state.games}
              onEdit={() => openSettings('roadmap-editor')}
            />
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-zinc-800">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                tab === t.id ? 'border-sky-500 text-zinc-50' : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </nav>

        {tab === 'dashboard' && (
          <Dashboard
            games={state.games}
            rank={state.rank}
            gmThresholdLp={state.gmThresholdLp}
            clearTarget={clearTarget}
          />
        )}
        {tab === 'history' && <GameHistory games={state.games} onEdit={openEdit} onExportCsv={() => exportCsv(state.games)} />}
        {tab === 'review' && (
          <WeeklyReview games={state.games} study={state.study} onAddStudy={app.addStudy} onDeleteStudy={app.deleteStudy} />
        )}
        {tab === 'settings' && (
          <Settings
            state={state}
            gistSync={gistSync}
            onReplace={app.setState}
            onPatch={app.patch}
            onClearMock={app.clearMock}
          />
        )}
      </div>

      <GameLogger
        open={logger.open}
        initial={logger.game}
        lastChampion={lastChampion}
        onClose={() => setLogger({ open: false, game: null })}
        onSave={app.upsertGame}
        onDelete={app.deleteGame}
      />
    </div>
  )
}
