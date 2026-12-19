import { useState } from 'react'
import { Check, Crown, Pencil, Trophy, X } from 'lucide-react'
import type { Rank } from '../types'
import { DIVISIONS, TIERS } from '../types'
import {
  MASTER_BASE,
  gmScore,
  isApex,
  rankLabel,
  rankToScore,
} from '../lib/utils'

const TIER_COLOR: Record<string, string> = {
  Iron: 'text-zinc-400',
  Bronze: 'text-orange-700',
  Silver: 'text-slate-300',
  Gold: 'text-yellow-400',
  Platinum: 'text-teal-300',
  Emerald: 'text-emerald-400',
  Diamond: 'text-sky-300',
  Master: 'text-fuchsia-400',
  Grandmaster: 'text-rose-400',
  Challenger: 'text-amber-300',
}

interface Props {
  rank: Rank
  startRank: Rank
  gmThresholdLp: number
  onChange: (r: Rank) => void
  onOpenSettings?: () => void
  streak: { result: 'W' | 'L'; count: number } | null
  totalGames: number
}

function buildMilestones(start: number, target: number, gmThresholdLp: number) {
  const raw: { label: string; score: number; priority: number }[] = [
    { label: 'E1', score: 5 * 400 + 300, priority: 1 },
    { label: 'D4', score: 6 * 400, priority: 2 },
    { label: 'D2', score: 6 * 400 + 200, priority: 1 },
    { label: 'Master', score: MASTER_BASE, priority: 4 },
    { label: 'GM', score: target, priority: 5 },
  ]

  // Dodaj pośrednie progi LP w Masterze (np. M500, M1000 dla GM 1500 LP)
  if (gmThresholdLp >= 600) {
    const step = gmThresholdLp >= 1200 ? 500 : gmThresholdLp >= 800 ? 400 : 300
    for (let lp = step; lp < gmThresholdLp - step * 0.4; lp += step) {
      raw.push({ label: `M${lp}`, score: MASTER_BASE + lp, priority: 2 })
    }
  }

  const range = Math.max(1, target - start)
  const visible = raw
    .filter((m) => m.score > start && m.score <= target)
    .map((m) => ({ ...m, pct: ((m.score - start) / range) * 100 }))
    .sort((a, b) => a.score - b.score)

  // Usuń nakładające się etykiety (< 7.5% odstępu), zachowując wyższy priorytet
  const kept: typeof visible = []
  for (const m of visible) {
    const prev = kept[kept.length - 1]
    if (prev && m.pct - prev.pct < 7.5) {
      if (m.priority > prev.priority) kept[kept.length - 1] = m
    } else {
      kept.push(m)
    }
  }
  return kept
}

export function Header({ rank, startRank, gmThresholdLp, onChange, onOpenSettings, streak, totalGames }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Rank>(rank)

  const target = gmScore(gmThresholdLp)
  const start = Math.min(rankToScore(startRank, gmThresholdLp), target - 1)
  const cur = rankToScore(rank, gmThresholdLp)
  const pct = Math.max(0, Math.min(100, ((cur - start) / (target - start)) * 100))
  const toGo = Math.max(0, target - cur)
  const milestones = buildMilestones(start, target, gmThresholdLp)

  const open = () => {
    setDraft(rank)
    setEditing(true)
  }
  const save = () => {
    onChange({ ...draft, lp: Math.max(0, Math.round(draft.lp || 0)) })
    setEditing(false)
  }

  return (
    <header className="card overflow-hidden">
      <div className="flex flex-col gap-6 p-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4">
          <div className="grid size-14 place-items-center rounded-xl border border-zinc-800 bg-zinc-950">
            <Trophy className={`size-7 ${TIER_COLOR[rank.tier]}`} />
          </div>
          <div>
            <div className="label">Aktualna ranga</div>
            {!editing ? (
              <button
                onClick={open}
                className="group flex items-center gap-2 text-left"
                title="Kliknij, aby edytować"
              >
                <span className={`text-2xl font-bold tracking-tight ${TIER_COLOR[rank.tier]}`}>
                  {rankLabel(rank)}
                </span>
                <Pencil className="size-4 text-zinc-600 opacity-0 transition group-hover:opacity-100" />
              </button>
            ) : (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <select
                  className="input w-auto py-1"
                  value={draft.tier}
                  onChange={(e) => setDraft({ ...draft, tier: e.target.value as Rank['tier'] })}
                >
                  {TIERS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                {!isApex(draft.tier) && (
                  <select
                    className="input w-auto py-1"
                    value={draft.division}
                    onChange={(e) => setDraft({ ...draft, division: e.target.value as Rank['division'] })}
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                )}
                <input
                  type="number"
                  className="input w-20 py-1"
                  value={draft.lp}
                  min={0}
                  onChange={(e) => setDraft({ ...draft, lp: Number(e.target.value) })}
                  onKeyDown={(e) => e.key === 'Enter' && save()}
                />
                <span className="text-sm text-zinc-500">LP</span>
                <button className="btn-primary px-2 py-1" onClick={save} aria-label="Zapisz">
                  <Check className="size-4" />
                </button>
                <button className="btn-ghost px-2 py-1" onClick={() => setEditing(false)} aria-label="Anuluj">
                  <X className="size-4" />
                </button>
              </div>
            )}
            <div className="mt-1 flex gap-3 text-xs text-zinc-500">
              <span>{totalGames} gier</span>
              {streak && (
                <span className={streak.result === 'W' ? 'text-emerald-400' : 'text-rose-400'}>
                  seria: {streak.count}
                  {streak.result}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1">
          <div className="mb-2 flex items-end justify-between">
            <div className="label">Progres do Grandmastera</div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-mono font-semibold text-zinc-100">{pct.toFixed(1)}%</span>
              <span className="text-zinc-500">· {toGo} LP do celu</span>
              <Crown className="size-4 text-rose-400" />
            </div>
          </div>
          <div className="relative h-3 rounded-full bg-zinc-800/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-sky-500 to-rose-500 transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
            {milestones.map((m) => (
              <div key={m.label} className="absolute top-0 h-full" style={{ left: `${m.pct}%` }}>
                <div className="h-full w-px bg-zinc-950/80" />
              </div>
            ))}
          </div>
          <div className="relative mt-1 h-4 text-[10px] text-zinc-500">
            {milestones.map((m) => (
              <span
                key={m.label}
                className="absolute -translate-x-1/2 whitespace-nowrap font-mono"
                style={{ left: `${Math.min(Math.max(m.pct, 3), 97)}%` }}
              >
                {m.label}
              </span>
            ))}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-zinc-600">
            <span>
              Start: {rankLabel(startRank)} · próg GM: Master {gmThresholdLp} LP
            </span>
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-sky-400/80 underline-offset-2 hover:text-sky-300 hover:underline"
              >
                Zmień w Ustawieniach
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
