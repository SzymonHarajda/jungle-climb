import { Fragment, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Download, Pencil } from 'lucide-react'
import type { Champion, Game, Result } from '../types'
import { CHAMPIONS } from '../types'
import { byDateDesc, record, winRate } from '../lib/stats'
import { CHAMP_BG, ROLE_SHORT, championDisplay, fmtClear, fmtDateTime, fmtLp, gameRole, isFillGame } from '../lib/utils'

const MENTAL_TEXT: Record<Game['mental'], string> = {
  Skupiony: 'text-emerald-400',
  Neutralny: 'text-zinc-400',
  Zmęczony: 'text-amber-400',
  Tilt: 'text-rose-400',
}

interface Props {
  games: Game[]
  onEdit: (g: Game) => void
  onExportCsv: () => void
}

export function GameHistory({ games, onEdit, onExportCsv }: Props) {
  const [champ, setChamp] = useState<Champion | 'all'>('all')
  const [roleFilter, setRoleFilter] = useState<'all' | 'jungle' | 'fill'>('all')
  const [res, setRes] = useState<Result | 'all'>('all')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = useMemo(
    () =>
      [...games]
        .sort(byDateDesc)
        .filter((g) => (champ === 'all' || g.champion === champ) && (res === 'all' || g.result === res))
        .filter((g) => (roleFilter === 'all' ? true : roleFilter === 'fill' ? isFillGame(g) : !isFillGame(g)))
        .filter((g) => {
          const needle = q.trim().toLowerCase()
          if (!needle) return true
          return (
            g.enemyJungler.toLowerCase().includes(needle) ||
            championDisplay(g).toLowerCase().includes(needle) ||
            gameRole(g).toLowerCase().includes(needle)
          )
        }),
    [games, champ, roleFilter, res, q],
  )
  const r = record(rows)
  const wr = winRate(rows)

  return (
    <section className="card">
      <div className="flex flex-wrap items-center gap-3 border-b border-zinc-800 p-4">
        <h3 className="mr-2 font-semibold">Historia gier</h3>
        <div className="flex gap-1 rounded-lg bg-zinc-950 p-1">
          {(['all', ...CHAMPIONS] as const).map((c) => (
            <button
              key={c}
              onClick={() => setChamp(c)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${champ === c ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              {c === 'all' ? 'Wszyscy' : c}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-zinc-950 p-1">
          {(
            [
              ['all', 'Wszystkie'],
              ['jungle', 'Jungle'],
              ['fill', 'Fill'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setRoleFilter(id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                roleFilter === id
                  ? id === 'fill'
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-zinc-950 p-1">
          {(['all', 'W', 'L'] as const).map((x) => (
            <button
              key={x}
              onClick={() => setRes(x)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                res === x
                  ? x === 'W'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : x === 'L'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {x === 'all' ? 'W + L' : x}
            </button>
          ))}
        </div>
        <input className="input w-44 py-1 text-xs" placeholder="Szukaj przeciwnika / roli…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="ml-auto flex items-center gap-3 text-xs text-zinc-500">
          <span>
            {rows.length} gier · {r.w}W {r.l}L · <span className="font-mono">{wr == null ? '—' : `${wr.toFixed(0)}%`}</span>
          </span>
          <button className="btn-ghost py-1 text-xs" onClick={onExportCsv}>
            <Download className="size-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-zinc-500">
              <th className="w-8 px-3 py-2" />
              <th className="px-3 py-2 font-semibold">Data</th>
              <th className="px-3 py-2 font-semibold">Champion / Rola</th>
              <th className="px-3 py-2 font-semibold">Przeciwnik</th>
              <th className="px-3 py-2 font-semibold">Wynik</th>
              <th className="px-3 py-2 text-right font-semibold">LP</th>
              <th className="px-3 py-2 text-right font-semibold">1. clear</th>
              <th className="px-3 py-2 text-center font-semibold">Mikro</th>
              <th className="px-3 py-2 font-semibold">Mental</th>
              <th className="px-3 py-2 font-semibold">Błędy</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="px-3 py-10 text-center text-zinc-600">
                  Brak gier dla wybranych filtrów
                </td>
              </tr>
            )}
            {rows.map((g) => {
              const open = openId === g.id
              return (
                <Fragment key={g.id}>
                  <tr
                    onClick={() => setOpenId(open ? null : g.id)}
                    className={`cursor-pointer border-t border-zinc-800/70 transition hover:bg-zinc-800/30 ${open ? 'bg-zinc-800/30' : ''}`}
                  >
                    <td className={`border-l-2 px-3 py-2.5 ${g.result === 'W' ? 'border-l-emerald-500' : 'border-l-rose-500'}`}>
                      {open ? <ChevronDown className="size-4 text-zinc-400" /> : <ChevronRight className="size-4 text-zinc-600" />}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-zinc-400">{fmtDateTime(g.date)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`rounded border px-1.5 py-0.5 text-xs font-medium ${CHAMP_BG[g.champion]}`}>
                          {championDisplay(g)}
                        </span>
                        {isFillGame(g) && (
                          <span className="rounded border border-violet-500/40 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                            FILL · {ROLE_SHORT[gameRole(g)]}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-zinc-200">{g.enemyJungler}</td>
                    <td className={`px-3 py-2.5 font-bold ${g.result === 'W' ? 'text-emerald-400' : 'text-rose-400'}`}>{g.result}</td>
                    <td className={`px-3 py-2.5 text-right font-mono ${g.lpChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmtLp(g.lpChange)}</td>
                    <td className={`px-3 py-2.5 text-right font-mono ${g.firstClear != null && g.firstClear < 200 ? 'text-emerald-400' : 'text-zinc-300'}`}>
                      {fmtClear(g.firstClear)}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-zinc-300">{g.microGoalScore}</td>
                    <td className={`px-3 py-2.5 text-xs ${MENTAL_TEXT[g.mental]}`}>{g.mental}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {g.deathTags.map((t) => (
                          <span key={t} className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300">
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-zinc-950/60">
                      <td />
                      <td colSpan={9} className="px-3 pb-4 pt-2">
                        <div className="grid gap-4 md:grid-cols-3">
                          <Note title="Early game (0–10 min)" text={g.earlyGameNotes} />
                          <Note title="Przyczyna śmierci" text={g.deathNote} />
                          <Note title="Wniosek na kolejną grę" text={g.takeaway} accent />
                        </div>
                        <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                          <span>
                            Rola:{' '}
                            <span className={isFillGame(g) ? 'font-medium text-violet-300' : 'text-zinc-300'}>
                              {isFillGame(g) ? `Fill (${gameRole(g)})` : 'Jungle'}
                            </span>
                          </span>
                          <span>Czas gry: <span className="font-mono text-zinc-300">{fmtClear(g.duration)}</span></span>
                          {g.isMock && <span className="rounded bg-zinc-800 px-1.5 py-0.5">dane przykładowe</span>}
                          <button
                            className="btn-ghost ml-auto py-1 text-xs"
                            onClick={(e) => {
                              e.stopPropagation()
                              onEdit(g)
                            }}
                          >
                            <Pencil className="size-3.5" /> Edytuj grę / notatki VOD
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Note({ title, text, accent }: { title: string; text: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${accent ? 'border-sky-900/60 bg-sky-950/20' : 'border-zinc-800 bg-zinc-900/40'}`}>
      <div className="label mb-1">{title}</div>
      <p className={`whitespace-pre-wrap text-sm leading-relaxed ${text ? 'text-zinc-300' : 'italic text-zinc-600'}`}>{text || 'brak notatki'}</p>
    </div>
  )
}
