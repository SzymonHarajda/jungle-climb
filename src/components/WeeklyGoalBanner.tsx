import { useEffect, useRef, useState } from 'react'
import { Crosshair, Pencil } from 'lucide-react'

export function WeeklyGoalBanner({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) ref.current?.focus()
  }, [editing])

  const commit = () => {
    onChange(draft.trim())
    setEditing(false)
  }

  return (
    <div className="sticky top-0 z-30 -mx-4 border-b border-sky-900/40 bg-zinc-950/85 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center gap-3">
        <div className="flex shrink-0 items-center gap-2 rounded-md bg-sky-500/10 px-2 py-1 text-sky-300">
          <Crosshair className="size-4" />
          <span className="text-[11px] font-bold uppercase tracking-wider">Mikro-cel tygodnia</span>
        </div>
        {editing ? (
          <input
            ref={ref}
            className="input py-1"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit()
              if (e.key === 'Escape') {
                setDraft(value)
                setEditing(false)
              }
            }}
            placeholder="np. Pierwszy clear < 3:20 + tracking junglera do 3:30"
          />
        ) : (
          <button
            onClick={() => {
              setDraft(value)
              setEditing(true)
            }}
            className="group flex min-w-0 flex-1 items-center gap-2 text-left"
            title="Kliknij, aby edytować"
          >
            <span className={`truncate text-sm font-medium ${value ? 'text-zinc-100' : 'text-zinc-500 italic'}`}>
              {value || 'Kliknij, aby ustawić mikro-cel na ten tydzień…'}
            </span>
            <Pencil className="size-3.5 shrink-0 text-zinc-600 group-hover:text-zinc-300" />
          </button>
        )}
      </div>
    </div>
  )
}
