import { AlertCircle, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react'
import type { SyncState } from '../types'

interface Props {
  sync: SyncState
  onClick?: () => void
}

const META = {
  local: {
    label: 'Tylko lokalnie',
    cls: 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200',
    icon: CloudOff,
    spin: false,
  },
  syncing: {
    label: 'Synchronizuję...',
    cls: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    icon: RefreshCw,
    spin: true,
  },
  synced: {
    label: 'Zsynchronizowano',
    cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:border-emerald-500/60',
    icon: CheckCircle2,
    spin: false,
  },
  error: {
    label: 'Błąd sync',
    cls: 'border-rose-500/50 bg-rose-500/15 text-rose-300 hover:border-rose-500/70',
    icon: AlertCircle,
    spin: false,
  },
} as const

export function SyncBadge({ sync, onClick }: Props) {
  const m = META[sync.status]
  const Icon = m.icon
  const title =
    sync.status === 'error'
      ? sync.error ?? 'Błąd synchronizacji z GitHub Gist'
      : sync.status === 'synced' && sync.lastSyncedAt
        ? `Ostatnia synchronizacja: ${new Date(sync.lastSyncedAt).toLocaleTimeString('pl-PL')}`
        : sync.status === 'local'
          ? 'Kliknij, aby skonfigurować Cloud Sync (GitHub Gist)'
          : 'Synchronizacja z GitHub Gist w toku...'

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${m.cls}`}
    >
      <Icon className={`size-3.5 ${m.spin ? 'animate-spin' : ''}`} />
      <span>{m.label}</span>
    </button>
  )
}
