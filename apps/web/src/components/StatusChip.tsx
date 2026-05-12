import type { StudyStatus, SessionStatus } from "@lampstand/types"

type Status = StudyStatus | SessionStatus

const config: Record<Status, { label: string; className: string }> = {
  draft:      { label: "Draft",       className: "bg-zinc-100 text-zinc-500" },
  active:     { label: "Active",      className: "bg-green-50 text-green-700 ring-1 ring-green-200" },
  completed:  { label: "Completed",   className: "bg-blue-50 text-blue-700 ring-1 ring-blue-200" },
  stub:       { label: "Not started", className: "bg-zinc-100 text-zinc-400" },
  generated:  { label: "Generated",   className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" },
  published:  { label: "Published",   className: "bg-green-50 text-green-700 ring-1 ring-green-200" },
}

export function StatusChip({ status }: { status: Status }) {
  const { label, className } = config[status] ?? config.draft
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${className}`}>
      {label}
    </span>
  )
}
