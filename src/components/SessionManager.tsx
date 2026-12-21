import { AlertOctagon, Layers, Plus, RotateCcw } from 'lucide-react'
import type { Game } from '../types'
import { tiltGuard } from '../lib/stats'
import { CHAMP_TEXT, ROLE_SHORT, championDisplay, fmtLp, gameRole, isFillGame } from '../lib/utils'

interface Props {
  blockGames: Game[]
  startedAt: string
  onNewBlock: () => void
  onLog: () => void
}

export function SessionManager({ blockGames, startedAt, onNewBlock, onLog }: Props) {
  const sorted = [...blockGames].sort((a, b) => a.date.localeCompare(b.date))
  const count = sorted.length
  const full = count >= 3
  const tilt = tiltGuard(sorted)
  const net = sorted.reduce((s, g) => s + g.lpChange, 0)

  return (
    <section className={`card flex flex-col p-5 ${tilt.triggered ? 'border-rose-700/70' : ''}`}>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-zinc-400" />
          <h2 className="font-semibold">3-Block Session</h2>
        </div>
        <span className="text-xs text-zinc-500">
          od {new Date(startedAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      <div className="flex items-end justify-between">
        <div>
          <div className="label">{full ? 'Blok zakończony' : 'Następna gra'}</div>
          <div className="font-mono text-4xl font-bold tracking-tight text-zinc-50">
            Gra {full ? 3 : count + 1}
            <span className="text-zinc-600">/3</span>
          </div>
        </div>
        <div className="text-right">
          <div className="label">Bilans bloku</div>
          <div className={`font-mono text-lg font-semibold ${net > 0 ? 'text-emerald-400' : net < 0 ? 'text-rose-400' : 'text-zinc-400'}`}>
            {fmtLp(net)} LP
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => {
          const g = sorted[i]
          return (
            <div
              key={i}
              className={`rounded-lg border px-2 py-2 text-center ${
                !g
                  ? i === count
                    ? 'border-dashed border-sky-700/60 bg-sky-500/5'
                    : 'border-dashed border-zinc-800'
                  : g.result === 'W'
                    ? 'border-emerald-700/50 bg-emerald-500/10'
                    : 'border-rose-700/50 bg-rose-500/10'
              }`}
            >
              {g ? (
                <>
                  <div className={`text-sm font-bold ${g.result === 'W' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {g.result} <span className="font-mono text-xs">{fmtLp(g.lpChange)}</span>
                  </div>
                  <div className={`truncate text-[11px] ${CHAMP_TEXT[g.champion]}`}>{championDisplay(g)}</div>
                  <div className="truncate text-[10px] text-zinc-500">
                    {isFillGame(g) ? (
                      <span className="font-mono text-violet-300">FILL · {ROLE_SHORT[gameRole(g)]}</span>
                    ) : (
                      g.mental
                    )}
                  </div>
                </>
              ) : (
                <div className="py-2 text-xs text-zinc-600">Gra {i + 1}</div>
              )}
            </div>
          )
        })}
      </div>

      {tilt.triggered && (
        <div role="alert" className="mt-4 rounded-lg border border-rose-600/60 bg-rose-950/60 p-3">
          <div className="flex items-start gap-2">
            <AlertOctagon className="mt-0.5 size-5 shrink-0 animate-pulse text-rose-400" />
            <div>
              <div className="text-sm font-bold text-rose-200">STOP: Zamknij blok i zrób 30–60 min przerwy</div>
              <ul className="mt-1 text-xs text-rose-300/80">
                {tilt.reasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {full && !tilt.triggered && (
        <div className="mt-4 rounded-lg border border-sky-800/50 bg-sky-950/30 p-3 text-xs text-sky-200">
          Blok 3 gier zakończony. Zrób VOD review i krótką przerwę przed kolejnym blokiem.
        </div>
      )}

      <div className="mt-auto flex gap-2 pt-4">
        <button className="btn-primary flex-1" onClick={onLog}>
          <Plus className="size-4" /> Loguj grę
        </button>
        <button className="btn-ghost" onClick={onNewBlock} title="Rozpocznij nowy 3-Block">
          <RotateCcw className="size-4" /> Nowy 3-Block
        </button>
      </div>
    </section>
  )
}
