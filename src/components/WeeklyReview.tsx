import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, ExternalLink, Pause, Play, Plus, RotateCcw, Trash2, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react'
import type { Game, StudyEntry } from '../types'
import {
  avgClear,
  avgMicro,
  bestMatchup,
  byDateDesc,
  matchups,
  mentalDistribution,
  record,
  topMistake,
  winRate,
} from '../lib/stats'
import { fmtClear, fmtDate, fmtLp, isFillGame } from '../lib/utils'
import { ALL_CHAMPIONS } from '../lib/champions'

interface Props {
  games: Game[]
  study: StudyEntry[]
  onAddStudy: (e: Omit<StudyEntry, 'id' | 'date'>) => void
  onDeleteStudy: (id: string) => void
}

const ytId = (url: string) => url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1] ?? null

export function WeeklyReview({ games, study, onAddStudy, onDeleteStudy }: Props) {
  const [n, setN] = useState<15 | 20>(20)
  const sample = [...games].sort(byDateDesc).slice(0, n)
  const jungleSample = sample.filter((g) => !isFillGame(g))
  const fillSample = sample.filter((g) => isFillGame(g))
  const fillRec = record(fillSample)
  const fillLp = fillSample.reduce((s, g) => s + g.lpChange, 0)
  const r = record(sample)
  const wr = winRate(sample)
  const mistake = topMistake(sample)
  const worstList = matchups(jungleSample)
    .filter((m) => m.l > 0)
    .sort((a, b) => a.wr - b.wr || b.l - a.l || a.lp - b.lp)
  const worst = worstList[0] ?? null
  const best = bestMatchup(jungleSample)
  const net = sample.reduce((s, g) => s + g.lpChange, 0)
  const mental = mentalDistribution(sample)
  const takeaways = sample.filter((g) => g.takeaway).slice(0, 5)

  return (
    <div className="space-y-4">
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold">Weekly Review</h3>
            <p className="text-xs text-zinc-500">Automatyczne podsumowanie ostatnich {sample.length} gier</p>
          </div>
          <div className="flex gap-1 rounded-lg bg-zinc-950 p-1">
            {([15, 20] as const).map((x) => (
              <button
                key={x}
                onClick={() => setN(x)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${n === x ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500'}`}
              >
                Ostatnie {x}
              </button>
            ))}
          </div>
        </div>

        {sample.length === 0 ? (
          <div className="py-8 text-center text-sm text-zinc-600">Brak gier do podsumowania</div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Winrate" value={wr == null ? '—' : `${wr.toFixed(0)}%`} sub={`${r.w}W ${r.l}L · ${fmtLp(net)} LP`} tone={wr != null && wr >= 50 ? 'good' : 'bad'} />
              <Stat
                label="Najczęstszy błąd"
                value={mistake?.tag ?? 'brak'}
                sub={mistake ? `${mistake.total}× w ${sample.length} grach` : 'brak tagów'}
                tone={mistake ? 'bad' : 'neutral'}
                icon={<TriangleAlert className="size-4" />}
              />
              <Stat
                label="Najgorszy matchup"
                value={worst ? `vs ${worst.enemy}` : '—'}
                sub={worst ? `${worst.w}W ${worst.l}L · ${fmtLp(worst.lp)} LP` : 'brak porażek'}
                tone={worst ? 'bad' : 'neutral'}
                icon={<TrendingDown className="size-4" />}
              />
              <Stat
                label="Najlepszy matchup"
                value={best ? `vs ${best.enemy}` : '—'}
                sub={best ? `${best.w}W ${best.l}L · ${fmtLp(best.lp)} LP` : '—'}
                tone="good"
                icon={<TrendingUp className="size-4" />}
              />
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
                <div className="label mb-2">Jungle metryki</div>
                <Row k="Śr. 1. clear" v={fmtClear(avgClear(jungleSample))} />
                <Row k="Śr. mikro-cel" v={avgMicro(jungleSample, n)?.toFixed(1) ?? '—'} />
                {fillSample.length > 0 && (
                  <Row k="Gry fill" v={`${fillSample.length} (${fillRec.w}W-${fillRec.l}L · ${fmtLp(fillLp)})`} />
                )}
                <div className="label mb-2 mt-4">Stan mentalny</div>
                <div className="flex h-2 overflow-hidden rounded-full bg-zinc-800">
                  {(
                    [
                      ['Skupiony', '#10b981'],
                      ['Neutralny', '#38bdf8'],
                      ['Zmęczony', '#f59e0b'],
                      ['Tilt', '#f43f5e'],
                    ] as const
                  ).map(([k, c]) => (
                    <div key={k} style={{ width: `${(mental[k] / sample.length) * 100}%`, background: c }} title={`${k}: ${mental[k]}`} />
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-zinc-500">
                  {Object.entries(mental).map(([k, v]) => (
                    <span key={k}>
                      {k}: <span className="font-mono text-zinc-300">{v}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
                <div className="label mb-2">Matchupy Jungle (WR rosnąco)</div>
                <div className="space-y-1.5">
                  {matchups(jungleSample)
                    .sort((a, b) => a.wr - b.wr || b.games - a.games)
                    .slice(0, 6)
                    .map((m) => (
                      <div key={m.enemy} className="flex items-center gap-2 text-xs">
                        <span className="w-24 truncate text-zinc-300">{m.enemy}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-rose-500/30">
                          <div className="h-full bg-emerald-500" style={{ width: `${m.wr}%` }} />
                        </div>
                        <span className="w-12 text-right font-mono text-zinc-400">
                          {m.w}-{m.l}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="rounded-lg border border-sky-900/50 bg-sky-950/10 p-4">
                <div className="label mb-2">Ostatnie wnioski</div>
                <ul className="space-y-2 text-xs text-zinc-300">
                  {takeaways.map((g) => (
                    <li key={g.id} className="flex gap-2">
                      <span className={`mt-0.5 font-bold ${g.result === 'W' ? 'text-emerald-400' : 'text-rose-400'}`}>{g.result}</span>
                      <span>{g.takeaway}</span>
                    </li>
                  ))}
                  {takeaways.length === 0 && <li className="text-zinc-600">brak</li>}
                </ul>
              </div>
            </div>
          </>
        )}
      </section>

      <StudySession study={study} onAdd={onAddStudy} onDelete={onDeleteStudy} />
    </div>
  )
}

function Stat({
  label,
  value,
  sub,
  tone,
  icon,
}: {
  label: string
  value: string
  sub: string
  tone: 'good' | 'bad' | 'neutral'
  icon?: ReactNode
}) {
  const c = tone === 'good' ? 'text-emerald-400' : tone === 'bad' ? 'text-rose-400' : 'text-zinc-300'
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
      <div className="flex items-center gap-1.5 text-zinc-500">
        {icon}
        <span className="label">{label}</span>
      </div>
      <div className={`mt-1.5 truncate text-lg font-bold ${c}`}>{value}</div>
      <div className="text-xs text-zinc-500">{sub}</div>
    </div>
  )
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between py-0.5 text-sm">
    <span className="text-zinc-500">{k}</span>
    <span className="font-mono text-zinc-200">{v}</span>
  </div>
)

const STUDY_SECONDS = 45 * 60

function StudySession({
  study,
  onAdd,
  onDelete,
}: {
  study: StudyEntry[]
  onAdd: Props['onAddStudy']
  onDelete: Props['onDeleteStudy']
}) {
  const [form, setForm] = useState({ url: '', title: '', matchup: '', notes: '' })
  const [left, setLeft] = useState(STUDY_SECONDS)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => clearInterval(t)
  }, [running])

  useEffect(() => {
    if (left === 0 && running) setRunning(false)
  }, [left, running])

  const add = () => {
    if (!form.url.trim() && !form.notes.trim()) return
    onAdd({ ...form, url: form.url.trim(), title: form.title.trim() || 'Powtórka Challengera' })
    setForm({ url: '', title: '', matchup: '', notes: '' })
  }

  const pct = ((STUDY_SECONDS - left) / STUDY_SECONDS) * 100

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-zinc-400" />
          <div>
            <h3 className="font-semibold">45-min Study Session</h3>
            <p className="text-xs text-zinc-500">Powtórki Challengerów z YouTube + notatki z matchupów</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5">
          <div className="relative h-1.5 w-24 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full bg-sky-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className={`font-mono text-sm ${left === 0 ? 'text-emerald-400' : 'text-zinc-200'}`}>{fmtClear(left)}</span>
          <button className="text-zinc-400 hover:text-zinc-100" onClick={() => setRunning((r) => !r)} aria-label={running ? 'Pauza' : 'Start'}>
            {running ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            className="text-zinc-500 hover:text-zinc-100"
            onClick={() => {
              setRunning(false)
              setLeft(STUDY_SECONDS)
            }}
            aria-label="Reset"
          >
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-12">
        <input className="input md:col-span-4" placeholder="Link YouTube (https://youtu.be/…)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        <input className="input md:col-span-3" placeholder="Tytuł (np. Canyon Nidalee)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input list="study-champions" className="input md:col-span-2" placeholder="Matchup (vs …)" value={form.matchup} onChange={(e) => setForm({ ...form, matchup: e.target.value })} />
        <datalist id="study-champions">
          {ALL_CHAMPIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <button className="btn-primary md:col-span-3" onClick={add}>
          <Plus className="size-4" /> Dodaj do biblioteki
        </button>
        <textarea
          rows={2}
          className="input md:col-span-12"
          placeholder="Notatki: pathing, timingi, co robi inaczej niż ja, jak gra matchup…"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {study.map((s) => {
          const id = ytId(s.url)
          return (
            <article key={s.id} className="flex gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
              {id ? (
                <a href={s.url} target="_blank" rel="noreferrer" className="shrink-0">
                  <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" className="h-20 w-36 rounded object-cover" loading="lazy" />
                </a>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-zinc-100">{s.title}</div>
                    <div className="text-[11px] text-zinc-500">
                      {fmtDate(s.date)}
                      {s.matchup && <> · vs {s.matchup}</>}
                    </div>
                  </div>
                  {s.url && (
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-sky-300" aria-label="Otwórz">
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                  <button className="text-zinc-600 hover:text-rose-400" onClick={() => confirm('Usunąć wpis?') && onDelete(s.id)} aria-label="Usuń">
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {s.notes && <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs text-zinc-400">{s.notes}</p>}
              </div>
            </article>
          )
        })}
        {study.length === 0 && <div className="col-span-2 py-6 text-center text-sm text-zinc-600">Brak zapisanych powtórek</div>}
      </div>
    </section>
  )
}
