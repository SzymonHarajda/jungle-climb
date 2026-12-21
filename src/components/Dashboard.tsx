import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, Gauge, Swords, Target, Timer } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Game, Rank } from '../types'
import { avgClear, avgMicro, lpSeries, mistakeCounts, record, winRate } from '../lib/stats'
import { CHAMP_COLOR, ROLE_SHORT, fmtClear, fmtLp, isFillGame, rankLabel, scoreToRank, shortRank } from '../lib/utils'

const fmtPct = (v: number | null) => (v == null ? '—' : `${v.toFixed(0)}%`)
const wrColor = (v: number | null) =>
  v == null ? 'text-zinc-400' : v >= 55 ? 'text-emerald-400' : v >= 50 ? 'text-sky-300' : 'text-rose-400'

function Kpi({
  icon,
  label,
  value,
  sub,
  valueClass = 'text-zinc-50',
  accent,
}: {
  icon: ReactNode
  label: string
  value: string
  sub?: string
  valueClass?: string
  accent?: string
}) {
  return (
    <div className="card relative overflow-hidden p-4">
      {accent && <div className="absolute inset-x-0 top-0 h-0.5" style={{ background: accent }} />}
      <div className="flex items-center gap-1.5 text-zinc-500">
        {icon}
        <span className="label">{label}</span>
      </div>
      <div className={`mt-2 font-mono text-2xl font-bold ${valueClass}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-zinc-500">{sub}</div>}
    </div>
  )
}

const tooltipStyle = {
  contentStyle: { background: '#09090b', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 },
  labelStyle: { color: '#a1a1aa' },
  itemStyle: { color: '#e4e4e7' },
}

export function Dashboard({
  games,
  rank,
  gmThresholdLp,
  clearTarget = 200,
}: {
  games: Game[]
  rank: Rank
  gmThresholdLp: number
  clearTarget?: number
}) {
  const jungleGames = games.filter((g) => !isFillGame(g))
  const fillGames = games.filter((g) => isFillGame(g))
  const rengar = jungleGames.filter((g) => g.champion === 'Rengar')
  const nidalee = jungleGames.filter((g) => g.champion === 'Nidalee')
  const all = record(games)
  const fillRec = record(fillGames)
  const fillLp = fillGames.reduce((s, g) => s + g.lpChange, 0)
  const micro = avgMicro(jungleGames, 10)
  const clear = avgClear(jungleGames)
  const series = lpSeries(games, rank, gmThresholdLp)
  const mistakes = mistakeCounts(games)

  const scores = series.map((p) => p.score)
  const min = Math.floor((Math.min(...scores) - 20) / 50) * 50
  const max = Math.ceil((Math.max(...scores) + 20) / 50) * 50
  const divLines: number[] = []
  for (let s = Math.ceil(min / 100) * 100; s <= max; s += 100) divLines.push(s)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi
          icon={<Activity className="size-3.5" />}
          label="Winrate ogólny"
          value={fmtPct(winRate(games))}
          valueClass={wrColor(winRate(games))}
          sub={
            fillGames.length > 0
              ? `${all.w}W ${all.l}L · w tym ${fillGames.length} fill (${fillRec.w}W ${fillRec.l}L, ${fmtLp(fillLp)} LP)`
              : `${all.w}W ${all.l}L · ${games.length} gier`
          }
          accent="#38bdf8"
        />
        <Kpi
          icon={<Swords className="size-3.5" />}
          label="WR Rengar"
          value={fmtPct(winRate(rengar))}
          valueClass={wrColor(winRate(rengar))}
          sub={`${record(rengar).w}W ${record(rengar).l}L`}
          accent={CHAMP_COLOR.Rengar}
        />
        <Kpi
          icon={<Swords className="size-3.5" />}
          label="WR Nidalee"
          value={fmtPct(winRate(nidalee))}
          valueClass={wrColor(winRate(nidalee))}
          sub={`${record(nidalee).w}W ${record(nidalee).l}L`}
          accent={CHAMP_COLOR.Nidalee}
        />
        <Kpi
          icon={<Target className="size-3.5" />}
          label="Mikro-cel (10 gier)"
          value={micro == null ? '—' : `${micro.toFixed(1)}/5`}
          valueClass={micro == null ? 'text-zinc-400' : micro >= 4 ? 'text-emerald-400' : micro >= 3 ? 'text-sky-300' : 'text-amber-400'}
          sub="średnia ocena realizacji"
          accent="#a78bfa"
        />
        <Kpi
          icon={<Timer className="size-3.5" />}
          label="Śr. 1. clear"
          value={fmtClear(clear)}
          valueClass={clear == null ? 'text-zinc-400' : clear < clearTarget ? 'text-emerald-400' : 'text-amber-400'}
          sub={`cel: < ${fmtClear(clearTarget)}`}
          accent="#f472b6"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="card p-5 xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="size-4 text-zinc-400" />
              <h3 className="font-semibold">Progresja LP</h3>
            </div>
            <span className="text-xs text-zinc-500">{rankLabel(rank)}</span>
          </div>
          <div className="h-72">
            {games.length === 0 ? (
              <Empty />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#52525b" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis
                    domain={[min, max]}
                    stroke="#52525b"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    ticks={divLines}
                    tickFormatter={(v: number) => shortRank(v, gmThresholdLp)}
                  />
                  {divLines.map((s) => (
                    <ReferenceLine key={s} y={s} stroke="#3f3f46" strokeDasharray="2 4" />
                  ))}
                  <Tooltip
                    {...tooltipStyle}
                    formatter={(v) => [rankLabel(scoreToRank(Number(v), gmThresholdLp)), 'Ranga']}
                    labelFormatter={(l, p) => {
                      const d = p?.[0]?.payload as (typeof series)[number] | undefined
                      if (!d?.champion) return String(l)
                      const fillTag = d.role && d.role !== 'Jungle' ? ` [Fill: ${ROLE_SHORT[d.role]}]` : ''
                      return `${l} · ${d.champion}${fillTag} vs ${d.enemy} (${d.result})`
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    isAnimationActive={false}
                    dot={(props) => {
                      const { cx, cy, payload, index } = props as {
                        cx: number
                        cy: number
                        index: number
                        payload: (typeof series)[number]
                      }
                      const fill = payload.result === 'W' ? '#10b981' : payload.result === 'L' ? '#f43f5e' : '#71717a'
                      return <circle key={index} cx={cx} cy={cy} r={4} fill={fill} stroke="#09090b" strokeWidth={2} />
                    }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Top Mistakes</h3>
            <span className="text-xs text-zinc-500">tagi przyczyn śmierci</span>
          </div>
          <div className="h-72">
            {mistakes.every((m) => m.total === 0) ? (
              <Empty text="Brak otagowanych błędów" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mistakes} layout="vertical" margin={{ top: 0, right: 12, left: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#27272a" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="#52525b" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="tag" width={104} stroke="#52525b" tick={{ fontSize: 11, fill: '#a1a1aa' }} tickLine={false} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: '#27272a55' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="loss" name="W porażkach" stackId="a" fill="#f43f5e" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="win" name="W wygranych" stackId="a" fill="#f43f5e55" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function Empty({ text = 'Zaloguj pierwszą grę, aby zobaczyć wykres' }: { text?: string }) {
  return <div className="grid h-full place-items-center text-sm text-zinc-600">{text}</div>
}
