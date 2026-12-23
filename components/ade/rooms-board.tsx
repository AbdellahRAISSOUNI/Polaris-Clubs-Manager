"use client"

import { cn } from "@/lib/utils"
import { clubColor } from "./brand"

export type BoardSpace = { id: string; name: string; capacity?: number }
export type BoardBooking = {
  id: string
  space_id: string
  club_id: string
  club_name?: string
  title: string
  start_time: string
  end_time: string
  status: string
}

const START = 8
const END = 22

function hoursOf(iso: string) {
  const d = new Date(iso)
  return d.getHours() + d.getMinutes() / 60
}

export function tint(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

const hhmm = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`

/**
 * The ADE board: every room down the side, the day's hours across.
 * A booking is a quiet block with its club's colour on the edge. Requests still waiting are hatched.
 */
export function RoomsBoard({
  spaces,
  bookings,
  day,
  now,
  highlightClub,
  selectedId,
  onSelect,
  compact = false,
  labelWidth,
  className,
}: {
  spaces: BoardSpace[]
  bookings: BoardBooking[]
  day: Date
  now?: Date
  highlightClub?: string | null
  selectedId?: string | null
  onSelect?: (b: BoardBooking) => void
  compact?: boolean
  labelWidth?: number
  className?: string
}) {
  const sameDay = (iso: string) => {
    const d = new Date(iso)
    return d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate()
  }
  const todays = bookings.filter((b) => b.status !== "rejected" && sameDay(b.start_time))
  const span = END - START
  const frac = (h: number) => (Math.min(Math.max(h, START), END) - START) / span
  const pct = (h: number) => `${frac(h) * 100}%`
  const nowH = now ? now.getHours() + now.getMinutes() / 60 : null
  const showNow = now && sameDay(now.toISOString()) && nowH! >= START && nowH! <= END
  const rowH = compact ? 40 : 52
  const label = labelWidth ?? (compact ? 112 : 168)
  const ticks = Array.from({ length: span / 2 + 1 }, (_, i) => START + i * 2)

  return (
    <div className={cn("relative w-full", className)}>
      <div className="grid" style={{ gridTemplateColumns: `${label}px 1fr` }}>
        <div />
        <div className="relative h-7">
          {ticks.filter((t) => !(showNow && Math.abs(t - nowH!) < 0.9)).map((t) => (
            <span key={t} className={cn("absolute top-1 text-[11px] tabular text-graphite-3", t === END ? "-translate-x-full" : t === START ? "" : "-translate-x-1/2")} style={{ left: pct(t) }}>
              {String(t).padStart(2, "0")}:00
            </span>
          ))}
        </div>
        {spaces.map((s) => {
          const row = todays.filter((b) => b.space_id === s.id)
          return (
            <div key={s.id} className="contents">
              <div className="flex items-center gap-2 border-t border-line pr-4" style={{ height: rowH }}>
                <span className={cn("truncate text-graphite", compact ? "text-[12px]" : "text-[13px] font-medium")}>{s.name}</span>
                {!compact && s.capacity ? <span className="ml-auto text-[11.5px] tabular text-graphite-3">{s.capacity}</span> : null}
              </div>
              <div className="relative border-t border-line" style={{ height: rowH }}>
                {ticks.slice(1, -1).map((t) => (
                  <span key={t} className="absolute inset-y-0 w-px bg-line/70" style={{ left: pct(t) }} />
                ))}
                {row.map((b) => {
                  const c = clubColor(b.club_id)
                  const a = hoursOf(b.start_time)
                  const z = hoursOf(b.end_time) || END
                  const dim = highlightClub && b.club_id !== highlightClub
                  const waiting = b.status === "pending"
                  const sel = selectedId === b.id
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelect?.(b)}
                      title={`${b.title}, ${b.club_name ?? ""}, ${hhmm(a)} to ${hhmm(z)}`}
                      className={cn(
                        "absolute top-1 bottom-1 flex flex-col justify-center overflow-hidden rounded-[5px] pl-2.5 pr-1.5 text-left transition-[box-shadow,opacity] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B1464]",
                        dim && "opacity-40",
                        !onSelect && "cursor-default",
                      )}
                      style={{
                        left: `calc(${pct(a)} + 1px)`,
                        width: `calc(${pct(z)} - ${pct(a)} - 3px)`,
                        background: waiting ? "#fff" : tint(c.bg, sel ? 0.2 : 0.11),
                        boxShadow: sel
                          ? `inset 0 0 0 1.5px ${c.bg}`
                          : waiting
                            ? `inset 0 0 0 1px ${tint(c.bg, 0.45)}`
                            : `inset 0 0 0 1px ${tint(c.bg, 0.16)}`,
                      }}
                    >
                      {waiting && <span className="ade-hatch pointer-events-none absolute inset-0 opacity-[0.12]" style={{ color: c.bg }} />}
                      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: c.bg }} />
                      <span className={cn("relative truncate font-medium leading-tight text-graphite", compact ? "text-[11px]" : "text-[12px]")}>{b.title}</span>
                      {!compact && rowH >= 52 && (
                        <span className="relative truncate text-[11px] leading-tight text-graphite-2 tabular">{b.club_name}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      {showNow && (
        <div className="pointer-events-none absolute bottom-0 top-7" style={{ left: `calc(${label}px + (100% - ${label}px) * ${frac(nowH!)})` }}>
          <span className="absolute -top-[22px] left-1/2 -translate-x-1/2 rounded-[4px] bg-[#FF6B00] px-1 py-px text-[10.5px] font-semibold text-white tabular">
            {hhmm(nowH!)}
          </span>
          <span className="absolute inset-y-0 left-0 w-px -translate-x-1/2 bg-[#FF6B00]" />
        </div>
      )}
    </div>
  )
}
