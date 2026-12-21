import { CheckCircle2, Circle, Flag, SlidersHorizontal } from 'lucide-react'
import type { Game, RoadmapPhase } from '../types'
import { avgClear, avgDuration, avgMicro, winRate } from '../lib/stats'
import { fmtClear, isFillGame, phaseCalendarRange } from '../lib/utils'

function evalPhaseKpi(
  phase: RoadmapPhase,
  sortedGames: Game[],
): { label: string; value: string; targetText: string; ok: boolean | null } | null {
  const last20 = sortedGames.slice(-20)
  const last20Jng = sortedGames.filter((g) => !isFillGame(g)).slice(-20)
  switch (phase.kpiType) {
    case 'none':
      return null
    case 'avgClear': {
      const c = avgClear(last20Jng)
      return {
        label: 'Śr. clear (20g)',
        value: fmtClear(c),
        targetText: `< ${fmtClear(phase.kpiTarget)}`,
        ok: c == null ? null : c < phase.kpiTarget,
      }
    }
    case 'greedyInvades': {
      const greedy = last20Jng.filter((x) => x.deathTags.includes('Greedy invade')).length
      return {
        label: 'Greedy invade (20g)',
        value: `${greedy}×`,
        targetText: `≤ ${phase.kpiTarget}×`,
        ok: last20Jng.length ? greedy <= phase.kpiTarget : null,
      }
    }
    case 'avgWinDuration': {
      const wins = sortedGames.filter((x) => x.result === 'W').slice(-20)
      const d = avgDuration(wins)
      return {
        label: 'Śr. czas wygranej',
        value: fmtClear(d),
        targetText: `< ${fmtClear(phase.kpiTarget)}`,
        ok: d == null ? null : d < phase.kpiTarget,
      }
    }
    case 'winRate': {
      const wr = winRate(last20)
      return {
        label: 'WR (20g)',
        value: wr == null ? '—' : `${wr.toFixed(0)}%`,
        targetText: `≥ ${phase.kpiTarget}%`,
        ok: wr == null ? null : wr >= phase.kpiTarget,
      }
    }
    case 'avgMicro': {
      const m = avgMicro(last20Jng, 20)
      return {
        label: 'Śr. mikro-cel (20g)',
        value: m == null ? '—' : `${m.toFixed(1)}/5`,
        targetText: `≥ ${phase.kpiTarget}/5`,
        ok: m == null ? null : m >= phase.kpiTarget,
      }
    }
  }
}

interface Props {
  startDate: string
  phases: RoadmapPhase[]
  games: Game[]
  onEdit?: () => void
}

export function Roadmap({ startDate, phases, games, onEdit }: Props) {
  const start = new Date(startDate)
  const now = new Date()
  const month = Math.max(
    1,
    (now.getFullYear() - start.getFullYear()) * 12 +
      now.getMonth() -
      start.getMonth() +
      (now.getDate() >= start.getDate() ? 1 : 0),
  )
  const totalMonths = Math.max(1, ...phases.map((p) => p.monthEnd))
  const current =
    phases.find((p) => month >= p.monthStart && month <= p.monthEnd) ?? phases[phases.length - 1]
  const sorted = [...games].sort((a, b) => a.date.localeCompare(b.date))
  const cols = phases.length <= 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flag className="size-4 text-zinc-400" />
          <h2 className="font-semibold">Roadmapa Emerald → GM</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-300">
            Miesiąc {Math.min(month, totalMonths)}/{totalMonths}
          </span>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="btn-ghost px-2 py-1 text-xs"
              title="Edytuj fazy, przedziały czasowe i cele"
            >
              <SlidersHorizontal className="size-3.5" /> Edytuj cele
            </button>
          )}
        </div>
      </div>

      <div className={`grid gap-3 ${cols}`}>
        {phases.map((p, idx) => {
          const active = p.id === current?.id
          const done = month > p.monthEnd
          const k = evalPhaseKpi(p, sorted)
          const cal = phaseCalendarRange(startDate, p.monthStart, p.monthEnd)
          return (
            <div
              key={p.id}
              className={`flex flex-col rounded-lg border p-4 transition ${
                active
                  ? 'border-sky-500/50 bg-sky-500/[0.06] shadow-[0_0_0_1px_rgba(14,165,233,0.15)]'
                  : 'border-zinc-800 bg-zinc-950/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Faza {idx + 1} · M{p.monthStart}
                  {p.monthEnd !== p.monthStart ? `–${p.monthEnd}` : ''}
                </span>
                {done ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                ) : active ? (
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">TERAZ</span>
                ) : (
                  <Circle className="size-4 shrink-0 text-zinc-700" />
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
                <div className={`font-semibold ${active ? 'text-zinc-50' : 'text-zinc-300'}`}>{p.title}</div>
                {cal && <span className="font-mono text-[10px] text-zinc-500">{cal}</span>}
              </div>

              {p.targetRank?.trim() && (
                <div className="mt-1.5 inline-flex w-fit items-center rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[11px] text-zinc-300">
                  Cel: <span className="ml-1 font-mono font-semibold text-sky-300">{p.targetRank}</span>
                </div>
              )}

              <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                {p.focus.filter(Boolean).map((f, i) => (
                  <li key={`${i}-${f}`} className="flex gap-1.5">
                    <span className="text-zinc-600">›</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {k && (
                <div className="mt-auto pt-3">
                  <div className="flex items-center justify-between gap-2 rounded-md bg-zinc-900/80 px-2 py-1.5 text-xs">
                    <span className="truncate text-zinc-500" title={`Cel: ${k.targetText}`}>
                      {k.label}
                    </span>
                    <span
                      className={`shrink-0 font-mono font-semibold ${
                        k.ok == null ? 'text-zinc-400' : k.ok ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                      title={`Cel: ${k.targetText}`}
                    >
                      {k.value}
                      <span className="ml-1 text-[10px] font-normal text-zinc-500">({k.targetText})</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
