"use client"

import { cn } from "@/lib/utils"

/** Ten club colours, picked to sit beside the ADE navy and orange. */
export const CLUB_COLORS = [
  { bg: "#3B49DF", ink: "#FFFFFF", soft: "#E4E7FC" },
  { bg: "#FF6B00", ink: "#FFFFFF", soft: "#FFE9D9" },
  { bg: "#0E9F8E", ink: "#FFFFFF", soft: "#D9F3EF" },
  { bg: "#C2338A", ink: "#FFFFFF", soft: "#F8E0EF" },
  { bg: "#F5B700", ink: "#1B1464", soft: "#FDF2CC" },
  { bg: "#7A3FE0", ink: "#FFFFFF", soft: "#ECE3FB" },
  { bg: "#1B1464", ink: "#FFFFFF", soft: "#E3E2F2" },
  { bg: "#2C9C3F", ink: "#FFFFFF", soft: "#DDF2E0" },
  { bg: "#E5484D", ink: "#FFFFFF", soft: "#FCE3E3" },
  { bg: "#0C82C4", ink: "#FFFFFF", soft: "#DAEEF9" },
]

export function clubColor(id?: string | null) {
  if (!id) return CLUB_COLORS[6]
  const m = id.match(/\d+/)
  let n = m ? parseInt(m[0], 10) - 1 : [...id].reduce((a, c) => a + c.charCodeAt(0), 0)
  return CLUB_COLORS[((n % CLUB_COLORS.length) + CLUB_COLORS.length) % CLUB_COLORS.length]
}

export function initials(name?: string | null) {
  if (!name) return "C"
  const w = name.trim().split(/\s+/).filter(Boolean)
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase()
}

/** A club "patch": a slanted block that echoes the slashes in the ADE logo. */
export function ClubPatch({ id, name, size = 40, className }: { id?: string | null; name?: string | null; size?: number; className?: string }) {
  const c = clubColor(id)
  return (
    <span
      aria-hidden
      className={cn("ade-slash inline-flex shrink-0 items-center justify-center font-display tabular", className)}
      style={{ width: size * 1.25, height: size, background: c.bg, color: c.ink, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  )
}

export function AdeLogo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/polaris-logo.png"
      alt="ADE ENSA Tétouan"
      className={cn("h-9 w-auto select-none", light && "brightness-0 invert", className)}
      draggable={false}
    />
  )
}

const STATUS = {
  approved: { label: "Approved", cls: "text-[#127A4E]", dot: "bg-[#1F9D63]" },
  pending: { label: "Waiting", cls: "text-[#9A5B00]", dot: "bg-[#F29D0C]" },
  rejected: { label: "Declined", cls: "text-[#B4282D]", dot: "bg-[#E5484D]" },
} as const

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const s = STATUS[(status as keyof typeof STATUS)] || STATUS.pending
  return (
    <span className={cn("inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-[5px] border border-line bg-white px-1.5 text-[11.5px] font-medium", s.cls, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  )
}

export function statusLabel(status: string) {
  return (STATUS as any)[status]?.label || status
}

/** A club's mark: a small square in its colour with its initials. Quiet enough to sit in any list. */
export function ClubMark({ id, name, size = 20, className }: { id?: string | null; name?: string | null; size?: number; className?: string }) {
  const c = clubColor(id)
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center font-semibold tabular leading-none", className)}
      style={{ width: size, height: size, borderRadius: Math.max(4, size * 0.24), background: c.bg, color: c.ink, fontSize: Math.max(8.5, size * 0.4), letterSpacing: "-0.02em" }}
    >
      {initials(name)}
    </span>
  )
}
