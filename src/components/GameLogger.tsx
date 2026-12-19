import { useEffect, useRef, useState } from 'react'
import { Save, Trash2, X } from 'lucide-react'
import type { Champion, DeathTag, Game, Mental, Result } from '../types'
import { CHAMPIONS, DEATH_TAGS, MENTAL_STATES } from '../types'
import { fmtClear, parseClear, uid } from '../lib/utils'

const JUNGLERS = [
  'Lee Sin', 'Viego', 'Graves', 'Kindred', 'Kha\u2019Zix', 'Elise', 'Nidalee', 'Rengar', 'Kayn', 'Jarvan IV',
  'Xin Zhao', 'Vi', 'Hecarim', 'Ekko', 'Diana', 'Bel\u2019Veth', 'Lillia', 'Taliyah', 'Wukong', 'Sejuani',
  'Zac', 'Maokai', 'Nocturne', 'Master Yi', 'Briar', 'Kayn', 'Rek\u2019Sai', 'Evelynn', 'Shaco', 'Talon',
]

const MENTAL_STYLE: Record<Mental, string> = {
  Skupiony: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300',
  Neutralny: 'border-sky-500/60 bg-sky-500/15 text-sky-300',
  Zmęczony: 'border-amber-500/60 bg-amber-500/15 text-amber-300',
  Tilt: 'border-rose-500/60 bg-rose-500/15 text-rose-300',
}
const CHAMP_ON: Record<Champion, string> = {
  Rengar: 'border-amber-500/60 bg-amber-500/15 text-amber-300',
  Nidalee: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300',
  Inny: 'border-violet-500/60 bg-violet-500/15 text-violet-300',
}

interface Props {
  open: boolean
  initial: Game | null
  lastChampion?: Champion
  onClose: () => void
  onSave: (g: Game) => void
  onDelete?: (id: string) => void
}

interface Draft {
  champion: Champion
  enemyJungler: string
  result: Result | null
  lp: string
  lpTouched: boolean
  firstClear: string
  duration: string
  microGoalScore: number
  mental: Mental
  earlyGameNotes: string
  deathTags: DeathTag[]
  deathNote: string
  takeaway: string
}

const toDraft = (g: Game | null, champ: Champion): Draft =>
  g
    ? {
        champion: g.champion,
        enemyJungler: g.enemyJungler,
        result: g.result,
        lp: String(g.lpChange),
        lpTouched: true,
        firstClear: g.firstClear == null ? '' : fmtClear(g.firstClear),
        duration: g.duration == null ? '' : fmtClear(g.duration),
        microGoalScore: g.microGoalScore,
        mental: g.mental,
        earlyGameNotes: g.earlyGameNotes,
        deathTags: g.deathTags,
        deathNote: g.deathNote,
        takeaway: g.takeaway,
      }
    : {
        champion: champ,
        enemyJungler: '',
        result: null,
        lp: '',
        lpTouched: false,
        firstClear: '',
        duration: '',
        microGoalScore: 3,
        mental: 'Neutralny',
        earlyGameNotes: '',
        deathTags: [],
        deathNote: '',
        takeaway: '',
      }

export function GameLogger({ open, initial, lastChampion = 'Rengar', onClose, onSave, onDelete }: Props) {
  const [d, setD] = useState<Draft>(() => toDraft(initial, lastChampion))
  const [err, setErr] = useState<string | null>(null)
  const firstRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setD(toDraft(initial, lastChampion))
      setErr(null)
      setTimeout(() => firstRef.current?.focus(), 30)
    }
  }, [open, initial, lastChampion])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }))

  const setResult = (r: Result) =>
    setD((p) => ({
      ...p,
      result: r,
      lp: p.lpTouched ? (r === 'W' ? String(Math.abs(Number(p.lp) || 21)) : String(-Math.abs(Number(p.lp) || 19))) : r === 'W' ? '21' : '-19',
    }))

  const toggleTag = (t: DeathTag) =>
    set('deathTags', d.deathTags.includes(t) ? d.deathTags.filter((x) => x !== t) : [...d.deathTags, t])

  const submit = () => {
    if (!d.result) return setErr('Wybierz wynik (W / L).')
    const lp = Number(d.lp.replace('+', ''))
    if (!Number.isFinite(lp)) return setErr('Zmiana LP musi być liczbą (np. +21 / -19).')
    const fc = parseClear(d.firstClear)
    if (d.firstClear.trim() && fc == null) return setErr('Czas clearu w formacie m:ss, np. 3:18.')
    const du = parseClear(d.duration)
    if (d.duration.trim() && du == null) return setErr('Czas gry w formacie mm:ss, np. 27:40.')
    onSave({
      id: initial?.id ?? uid(),
      date: initial?.date ?? new Date().toISOString(),
      blockId: initial?.blockId ?? '',
      isMock: initial?.isMock,
      champion: d.champion,
      enemyJungler: d.enemyJungler.trim() || 'Nieznany',
      result: d.result,
      lpChange: Math.round(lp),
      firstClear: fc,
      duration: du,
      microGoalScore: d.microGoalScore,
      mental: d.mental,
      earlyGameNotes: d.earlyGameNotes.trim(),
      deathTags: d.deathTags,
      deathNote: d.deathNote.trim(),
      takeaway: d.takeaway.trim(),
    })
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onMouseDown={onClose}>
      <aside
        className="flex h-full w-full max-w-xl flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
        aria-label="Logger gry"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3">
          <div>
            <h2 className="font-semibold">{initial ? 'Edytuj grę' : 'Szybki log po grze'}</h2>
            <p className="text-xs text-zinc-500">Cel: ≤ 30 sekund · Ctrl+Enter zapisuje</p>
          </div>
          <button className="btn-ghost px-2" onClick={onClose} aria-label="Zamknij">
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Podstawy */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <div className="label mb-1.5">Champion</div>
              <div className="flex gap-1.5">
                {CHAMPIONS.map((c) => (
                  <button key={c} type="button" onClick={() => set('champion', c)} className={`chip flex-1 ${d.champion === c ? CHAMP_ON[c] : 'chip-off'}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="label mb-1.5">Przeciwny jungler</div>
              <input
                ref={firstRef}
                list="junglers"
                className="input"
                placeholder="np. Lee Sin"
                value={d.enemyJungler}
                onChange={(e) => set('enemyJungler', e.target.value)}
              />
              <datalist id="junglers">
                {[...new Set(JUNGLERS)].map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>
            </div>
            <div>
              <div className="label mb-1.5">Wynik</div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setResult('W')} className={`chip flex-1 py-2 text-sm font-bold ${d.result === 'W' ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-300' : 'chip-off'}`}>
                  W
                </button>
                <button type="button" onClick={() => setResult('L')} className={`chip flex-1 py-2 text-sm font-bold ${d.result === 'L' ? 'border-rose-500/70 bg-rose-500/20 text-rose-300' : 'chip-off'}`}>
                  L
                </button>
              </div>
            </div>
            <div>
              <div className="label mb-1.5">Zmiana LP</div>
              <input
                className="input font-mono"
                inputMode="numeric"
                placeholder="+21 / -19"
                value={d.lp}
                onChange={(e) => setD((p) => ({ ...p, lp: e.target.value, lpTouched: true }))}
              />
            </div>
          </div>

          {/* Metryki jungle */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="label mb-1.5">Pierwszy clear</div>
              <input className="input font-mono" placeholder="3:18" value={d.firstClear} onChange={(e) => set('firstClear', e.target.value)} />
            </div>
            <div>
              <div className="label mb-1.5">Czas gry (opc.)</div>
              <input className="input font-mono" placeholder="27:40" value={d.duration} onChange={(e) => set('duration', e.target.value)} />
            </div>
            <div className="col-span-2">
              <div className="label mb-1.5">Realizacja mikro-celu</div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => set('microGoalScore', n)}
                    className={`chip flex-1 py-2 font-mono text-sm ${d.microGoalScore === n ? 'border-sky-500/70 bg-sky-500/20 text-sky-200' : 'chip-off'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <div className="label mb-1.5">Stan mentalny</div>
              <div className="grid grid-cols-4 gap-1.5">
                {MENTAL_STATES.map((m) => (
                  <button key={m} type="button" onClick={() => set('mental', m)} className={`chip ${d.mental === m ? MENTAL_STYLE[m] : 'chip-off'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* VOD */}
          <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="text-xs font-semibold text-zinc-300">10-min VOD Review</div>
            <div>
              <div className="label mb-1.5">Early game (0–10 min)</div>
              <textarea
                rows={3}
                className="input resize-y"
                placeholder="Pathing, pierwszy gank, gdzie był wrogi jungler, scuttle…"
                value={d.earlyGameNotes}
                onChange={(e) => set('earlyGameNotes', e.target.value)}
              />
            </div>
            <div>
              <div className="label mb-1.5">Główna przyczyna śmierci</div>
              <div className="flex flex-wrap gap-1.5">
                {DEATH_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTag(t)}
                    className={`chip ${d.deathTags.includes(t) ? 'border-rose-500/60 bg-rose-500/15 text-rose-200' : 'chip-off'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input
                className="input mt-2"
                placeholder="1 zdanie: co dokładnie się stało?"
                value={d.deathNote}
                onChange={(e) => set('deathNote', e.target.value)}
              />
            </div>
            <div>
              <div className="label mb-1.5">Jeden wniosek na kolejną grę</div>
              <input
                className="input border-sky-900/60"
                placeholder="np. Invade tylko z prio na 2 liniach"
                value={d.takeaway}
                onChange={(e) => set('takeaway', e.target.value)}
              />
            </div>
          </div>
          {err && <div className="rounded-md border border-rose-800 bg-rose-950/50 px-3 py-2 text-sm text-rose-300">{err}</div>}
        </div>

        <div className="flex items-center gap-2 border-t border-zinc-800 px-5 py-3">
          {initial && onDelete && (
            <button
              className="btn-danger"
              onClick={() => {
                if (confirm('Usunąć tę grę?')) {
                  onDelete(initial.id)
                  onClose()
                }
              }}
            >
              <Trash2 className="size-4" /> Usuń
            </button>
          )}
          <div className="flex-1" />
          <button className="btn-ghost" onClick={onClose}>
            Anuluj
          </button>
          <button className="btn-primary" onClick={submit}>
            <Save className="size-4" /> Zapisz grę
          </button>
        </div>
      </aside>
    </div>
  )
}
