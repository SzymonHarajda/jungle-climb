import { useEffect, useRef, useState } from 'react'
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Crown,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson,
  FileSpreadsheet,
  Flag,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlink,
  Upload,
} from 'lucide-react'
import type { AppState, PhaseKpiType, Rank, RoadmapPhase } from '../types'
import type { GistSyncApi } from '../hooks/useGistSync'
import { DIVISIONS, TIERS } from '../types'
import { exportCsv, exportJson, readJsonFile } from '../lib/storage'
import { createDefaultPhases, createDefaultState } from '../lib/mock'
import { GIST_FILENAME } from '../lib/gistSync'
import { SyncBadge } from './SyncBadge'
import {
  fmtClear,
  gmScore,
  isApex,
  parseClear,
  phaseCalendarRange,
  rankToScore,
  uid,
} from '../lib/utils'

interface Props {
  state: AppState
  gistSync: GistSyncApi
  onReplace: (s: AppState) => void
  onPatch: (p: Partial<AppState>) => void
  onClearMock: () => void
}

const KPI_OPTIONS: { value: PhaseKpiType; label: string; defaultTarget: number; mode: 'time' | 'number' | 'none'; unit?: string }[] = [
  { value: 'avgClear', label: 'Śr. 1. clear (< czas)', defaultTarget: 200, mode: 'time' },
  { value: 'greedyInvades', label: 'Greedy invade (≤ liczba / 20g)', defaultTarget: 1, mode: 'number', unit: '×' },
  { value: 'avgWinDuration', label: 'Śr. czas wygranej (< czas)', defaultTarget: 28 * 60, mode: 'time' },
  { value: 'winRate', label: 'Winrate 20g (≥ %)', defaultTarget: 55, mode: 'number', unit: '%' },
  { value: 'avgMicro', label: 'Śr. mikro-cel (≥ 1–5)', defaultTarget: 4, mode: 'number', unit: '/5' },
  { value: 'none', label: 'Brak automatycznego KPI', defaultTarget: 0, mode: 'none' },
]

function TimeTargetInput({ seconds, onChange }: { seconds: number; onChange: (sec: number) => void }) {
  const [text, setText] = useState(() => fmtClear(seconds))

  useEffect(() => {
    setText(fmtClear(seconds))
  }, [seconds])

  const commit = () => {
    const parsed = parseClear(text)
    if (parsed != null && parsed > 0) onChange(parsed)
    else setText(fmtClear(seconds))
  }

  return (
    <input
      className="input w-24 font-mono"
      value={text}
      placeholder="3:20"
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  )
}

export function Settings({ state, gistSync, onReplace, onPatch, onClearMock }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [syncMsg, setSyncMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [showToken, setShowToken] = useState(false)
  const mockCount = state.games.filter((g) => g.isMock).length
  const busy = gistSync.sync.status === 'syncing'

  const runSyncAction = async (fn: () => Promise<{ ok: boolean; message: string }>) => {
    setSyncMsg(null)
    const res = await fn()
    setSyncMsg({ ok: res.ok, text: res.message })
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const s = await readJsonFile(f)
      if (!confirm(`Zaimportować backup (${s.games.length} gier)? Obecne dane zostaną zastąpione.`)) return
      onReplace(s)
      setMsg({ ok: true, text: `Zaimportowano ${s.games.length} gier.` })
    } catch (e) {
      setMsg({ ok: false, text: `Błąd importu: ${(e as Error).message}` })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const setStart = (r: Partial<Rank>) => onPatch({ startRank: { ...state.startRank, ...r } })

  const totalLpFromStart = Math.max(
    0,
    gmScore(state.gmThresholdLp) - rankToScore(state.startRank, state.gmThresholdLp),
  )

  const updatePhase = (id: string, patch: Partial<RoadmapPhase>) => {
    onPatch({
      phases: state.phases.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
  }

  const addPhase = () => {
    const last = state.phases[state.phases.length - 1]
    const nextStart = last ? last.monthEnd + 1 : 1
    onPatch({
      phases: [
        ...state.phases,
        {
          id: uid(),
          title: `Faza ${state.phases.length + 1}`,
          monthStart: nextStart,
          monthEnd: nextStart + 2,
          targetRank: '',
          focus: ['Nowy cel fazy'],
          kpiType: 'winRate',
          kpiTarget: 55,
        },
      ],
    })
  }

  const removePhase = (id: string) => {
    if (state.phases.length <= 1) return
    onPatch({ phases: state.phases.filter((p) => p.id !== id) })
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Crown className="size-4 text-rose-400" />
          <h3 className="font-semibold">Plan i próg Grandmastera</h3>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="col-span-2 sm:col-span-1">
              <div className="label mb-1.5">Start planu</div>
              <input
                type="date"
                className="input"
                value={state.startDate.slice(0, 10)}
                onChange={(e) => e.target.value && onPatch({ startDate: new Date(e.target.value).toISOString() })}
              />
            </label>
            <div className="col-span-2 sm:col-span-1">
              <div className="label mb-1.5">Ranga startowa (0% paska)</div>
              <div className="flex gap-1.5">
                <select
                  className="input"
                  value={state.startRank.tier}
                  onChange={(e) => setStart({ tier: e.target.value as Rank['tier'] })}
                >
                  {TIERS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                {!isApex(state.startRank.tier) && (
                  <select
                    className="input w-20"
                    value={state.startRank.division}
                    onChange={(e) => setStart({ division: e.target.value as Rank['division'] })}
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                )}
                <input
                  type="number"
                  className="input w-20 font-mono"
                  min={0}
                  value={state.startRank.lp}
                  onChange={(e) => setStart({ lp: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="label">Próg GM (LP w Masterze)</div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Łącznie od rangi startowej do GM: <span className="font-mono text-zinc-300">{totalLpFromStart} LP</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step={50}
                  min={0}
                  className="input w-28 font-mono"
                  value={state.gmThresholdLp}
                  onChange={(e) =>
                    onPatch({ gmThresholdLp: Math.max(0, Math.round(Number(e.target.value) || 0)) })
                  }
                />
                <span className="text-xs text-zinc-500">LP</span>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[500, 800, 1000, 1500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onPatch({ gmThresholdLp: preset })}
                  className={`chip py-1 font-mono ${
                    state.gmThresholdLp === preset
                      ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                      : 'chip-off'
                  }`}
                >
                  Master {preset} LP
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Database className="size-4 text-zinc-400" />
          <h3 className="font-semibold">Backup danych</h3>
        </div>
        <p className="mb-4 text-sm text-zinc-500">
          Dane (gry, ustawienia, próg GM i własna roadmapa) zapisują się lokalnie w przeglądarce (localStorage). Rób regularny eksport JSON, aby nie stracić historii.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => exportJson(state)}>
            <FileJson className="size-4" /> Export JSON (pełny backup)
          </button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Import JSON
          </button>
          <button className="btn-ghost" onClick={() => exportCsv(state.games)}>
            <FileSpreadsheet className="size-4" /> Export CSV (gry)
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {msg && (
          <div
            className={`mt-3 rounded-md border px-3 py-2 text-sm ${
              msg.ok ? 'border-emerald-800 bg-emerald-950/40 text-emerald-300' : 'border-rose-800 bg-rose-950/40 text-rose-300'
            }`}
          >
            {msg.text}
          </div>
        )}
      </section>

      <section className="card p-5 lg:col-span-2" id="cloud-sync">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="size-4 text-sky-400" />
            <div>
              <h3 className="font-semibold">Cloud Sync (GitHub Gist)</h3>
              <p className="text-xs text-zinc-500">
                Prywatny Gist (<code className="font-mono text-zinc-400">{GIST_FILENAME}</code>) · auto-push po 1,5 s od zmian + pull przy starcie.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {gistSync.sync.lastSyncedAt && (
              <span className="text-[11px] text-zinc-500">
                Ostatnio: {new Date(gistSync.sync.lastSyncedAt).toLocaleTimeString('pl-PL')}
              </span>
            )}
            <SyncBadge sync={gistSync.sync} />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <div className="label mb-1.5">GitHub Personal Access Token (PAT)</div>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                className="input pr-9 font-mono text-xs"
                placeholder="ghp_… (wymagany scope: gist)"
                value={gistSync.config.token}
                onChange={(e) => gistSync.updateConfig({ token: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                aria-label={showToken ? 'Ukryj token' : 'Pokaż token'}
              >
                {showToken ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
              <ShieldCheck className="size-3.5 shrink-0 text-emerald-400" />
              Zapisywany wyłącznie w localStorage tej przeglądarki (nie trafia do JSON ani Gista).
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <div className="label">Gist ID (opcjonalne)</div>
              {gistSync.config.gistId.trim() && (
                <a
                  href={`https://gist.github.com/${encodeURIComponent(gistSync.config.gistId.trim())}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300"
                >
                  Otwórz na GitHubie <ExternalLink className="size-3" />
                </a>
              )}
            </div>
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              className="input font-mono text-xs"
              placeholder="Zostaw puste i kliknij „Utwórz prywatny Gist”"
              value={gistSync.config.gistId}
              onChange={(e) => gistSync.updateConfig({ gistId: e.target.value })}
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              Na drugim urządzeniu wklej ten sam PAT i Gist ID, a aplikacja pobierze najnowszy stan.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {!gistSync.config.gistId.trim() && (
            <button
              type="button"
              className="btn-primary"
              disabled={!gistSync.config.token.trim() || busy}
              onClick={() => runSyncAction(gistSync.createGist)}
            >
              <Plus className="size-4" /> Utwórz prywatny Gist
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            disabled={!gistSync.isConfigured || busy}
            onClick={() => runSyncAction(gistSync.manualPull)}
          >
            <CloudDownload className="size-4" /> Pull (pobierz z Gist)
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={!gistSync.isConfigured || busy}
            onClick={() => runSyncAction(gistSync.manualPush)}
          >
            <CloudUpload className="size-4" /> Push (wyślij do Gist)
          </button>
          {(gistSync.config.token || gistSync.config.gistId) && (
            <button
              type="button"
              className="btn-danger ml-auto"
              disabled={busy}
              onClick={() => {
                if (confirm('Usunąć zapisany token PAT i Gist ID z tej przeglądarki? Lokalne dane gier zostaną zachowane.')) {
                  gistSync.disconnect()
                  setSyncMsg({ ok: true, text: 'Odłączono GitHub Gist. Aplikacja działa tylko lokalnie.' })
                }
              }}
            >
              <Unlink className="size-4" /> Odłącz
            </button>
          )}
        </div>

        {(syncMsg || gistSync.sync.error) && (
          <div
            className={`mt-3 rounded-md border px-3 py-2 text-sm ${
              gistSync.sync.status === 'error' || (syncMsg && !syncMsg.ok)
                ? 'border-rose-800 bg-rose-950/40 text-rose-300'
                : 'border-emerald-800 bg-emerald-950/40 text-emerald-300'
            }`}
          >
            {syncMsg?.text ?? gistSync.sync.error}
          </div>
        )}
      </section>

      <section className="card p-5 lg:col-span-2" id="roadmap-editor">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag className="size-4 text-sky-400" />
            <div>
              <h3 className="font-semibold">Roadmapa — cele na dany czas</h3>
              <p className="text-xs text-zinc-500">
                Ustaw przedziały miesięcy, docelową rangę, listę nawyków i próg KPI dla każdej fazy.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-ghost py-1.5 text-xs"
              onClick={() =>
                confirm('Przywrócić domyślne 3 fazy roadmapy?') && onPatch({ phases: createDefaultPhases() })
              }
            >
              <RotateCcw className="size-3.5" /> Domyślne fazy
            </button>
            <button type="button" className="btn-primary py-1.5 text-xs" onClick={addPhase}>
              <Plus className="size-3.5" /> Dodaj fazę
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {state.phases.map((p, idx) => {
            const kpiMeta = KPI_OPTIONS.find((k) => k.value === p.kpiType) ?? KPI_OPTIONS[0]
            const cal = phaseCalendarRange(state.startDate, p.monthStart, p.monthEnd)
            return (
              <div key={p.id} className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="label text-sky-400">
                    Faza {idx + 1} {cal && `· ${cal}`}
                  </span>
                  {state.phases.length > 1 && (
                    <button
                      type="button"
                      className="text-zinc-600 hover:text-rose-400"
                      onClick={() => removePhase(p.id)}
                      aria-label="Usuń fazę"
                      title="Usuń fazę"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                <div>
                  <div className="label mb-1">Nazwa fazy</div>
                  <input
                    className="input"
                    value={p.title}
                    onChange={(e) => updatePhase(p.id, { title: e.target.value })}
                    placeholder="np. Fundamenty"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label>
                    <div className="label mb-1">Od mies.</div>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      className="input font-mono"
                      value={p.monthStart}
                      onChange={(e) => {
                        const m = Math.max(1, Number(e.target.value) || 1)
                        updatePhase(p.id, { monthStart: m, monthEnd: Math.max(m, p.monthEnd) })
                      }}
                    />
                  </label>
                  <label>
                    <div className="label mb-1">Do mies.</div>
                    <input
                      type="number"
                      min={p.monthStart}
                      max={36}
                      className="input font-mono"
                      value={p.monthEnd}
                      onChange={(e) =>
                        updatePhase(p.id, { monthEnd: Math.max(p.monthStart, Number(e.target.value) || p.monthStart) })
                      }
                    />
                  </label>
                  <label>
                    <div className="label mb-1">Cel rangi</div>
                    <input
                      className="input"
                      value={p.targetRank ?? ''}
                      onChange={(e) => updatePhase(p.id, { targetRank: e.target.value })}
                      placeholder="np. Master"
                    />
                  </label>
                </div>

                <div>
                  <div className="label mb-1">Cele w fazie (1 linia = 1 punkt)</div>
                  <textarea
                    rows={3}
                    className="input resize-y text-xs leading-relaxed"
                    value={p.focus.join('\n')}
                    onChange={(e) => updatePhase(p.id, { focus: e.target.value.split('\n') })}
                    placeholder={'Pierwszy clear < 3:20\nTracking junglera\n...'}
                  />
                </div>

                <div>
                  <div className="label mb-1">Automatyczny KPI fazy</div>
                  <div className="flex items-center gap-2">
                    <select
                      className="input flex-1 text-xs"
                      value={p.kpiType}
                      onChange={(e) => {
                        const next = e.target.value as PhaseKpiType
                        const opt = KPI_OPTIONS.find((k) => k.value === next)
                        updatePhase(p.id, {
                          kpiType: next,
                          kpiTarget: opt ? opt.defaultTarget : 0,
                        })
                      }}
                    >
                      {KPI_OPTIONS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                    {kpiMeta.mode === 'time' && (
                      <TimeTargetInput
                        seconds={p.kpiTarget}
                        onChange={(sec) => updatePhase(p.id, { kpiTarget: sec })}
                      />
                    )}
                    {kpiMeta.mode === 'number' && (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step={p.kpiType === 'avgMicro' ? 0.5 : 1}
                          min={0}
                          max={p.kpiType === 'winRate' ? 100 : p.kpiType === 'avgMicro' ? 5 : 99}
                          className="input w-20 font-mono"
                          value={p.kpiTarget}
                          onChange={(e) => updatePhase(p.id, { kpiTarget: Math.max(0, Number(e.target.value) || 0) })}
                        />
                        {kpiMeta.unit && <span className="text-xs text-zinc-500">{kpiMeta.unit}</span>}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card p-5 lg:col-span-2">
        <h3 className="mb-2 font-semibold">Strefa danych</h3>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-danger"
            disabled={mockCount === 0}
            onClick={() => confirm('Usunąć gry przykładowe? Ich LP zostanie odjęte od aktualnej rangi.') && onClearMock()}
          >
            <Trash2 className="size-4" /> Wyczyść dane przykładowe {mockCount > 0 && `(${mockCount})`}
          </button>
          <button
            className="btn-ghost"
            onClick={() => confirm('Przywrócić dane przykładowe? Obecne dane zostaną zastąpione.') && onReplace(createDefaultState(true))}
          >
            <RotateCcw className="size-4" /> Przywróć demo
          </button>
          <button
            className="btn-danger"
            onClick={() => confirm('Usunąć WSZYSTKIE dane? Tej operacji nie można cofnąć (zrób wcześniej Export JSON).') && onReplace(createDefaultState(false))}
          >
            <Trash2 className="size-4" /> Reset wszystkich danych
          </button>
        </div>
      </section>
    </div>
  )
}
