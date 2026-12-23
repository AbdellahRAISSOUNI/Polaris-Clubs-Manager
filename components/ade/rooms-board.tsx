"use client"

import { cn } from "@/lib/utils"
import { clubColor } from "./brand"
import { emblemIcon } from "./emblem"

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

/**
 * The ADE board: every room down the side, the day's hours across.
 * Each booking is a block in its club's colour. Waiting requests are striped.
 */
export function RoomsBoard({
  spaces,
  bookings,
  day,
  now,
  highlightClub,
  onSelect,
  compact = false,
  className,
}: {
  spaces: BoardSpace[]
  bookings: BoardBooking[]
  day: Date
  now?: Date
  highlightClub?: string | null
  onSelect?: (b: BoardBooking) => void
  compact?: boolean
  className?: string
}) {
  const sameDay = (iso: string) => {
    const d = new Date(iso)
    return d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate()
  }
  const todays = bookings.filter((b) => b.status !== "rejected" && sameDay(b.start_time))
  const span = END - START
  const pct = (h: number) => `${(Math.min(Math.max(h, START), END) - START) / span * 100}%`
  const nowH = now ? now.getHours() + now.getMinutes() / 60 : null
  const showNow = now && sameDay(now.toISOString()) && nowH! >= START && nowH! <= END
  const rowH = compact ? 44 : 56
  const ticks = Array.from({ length: span / 2 + 1 }, (_, i) => START + i * 2)

  return (
    <div className={cn("relative w-full", className)}>
      <div className="grid" style={{ gridTemplateColumns: compact ? "104px 1fr" : "148px 1fr" }}>
        <div />
        <div className="relative h-6">
          {ticks.map((t) => (
            <span key={t} className={cn("absolute text-[10px] font-semibold tabular text-muted-foreground", t === END ? "-translate-x-full" : t === START ? "" : "-translate-x-1/2")} style={{ left: pct(t) }}>
              {String(t).padStart(2, "0")}{compact ? "" : ":00"}
            </span>
          ))}
        </div>
        {spaces.map((s, i) => {
          const row = todays.filter((b) => b.space_id === s.id)
          return (
            <div key={s.id} className="contents">
              <div className={cn("flex flex-col justify-center pr-3", i && "border-t border-border/70")} style={{ height: rowH }}>
                <span className={cn("truncate font-semibold text-foreground", compact ? "text-[11px]" : "text-[13px]")}>{s.name}</span>
                {!compact && s.capacity ? <span className="text-[11px] text-muted-foreground tabular">{s.capacity} seats</span> : null}
              </div>
              <div className={cn("relative", i && "border-t border-border/70")} style={{ height: rowH }}>
                {ticks.map((t) => (
                  <span key={t} className="absolute top-0 h-full w-px bg-border/60" style={{ left: pct(t) }} />
                ))}
                {row.map((b) => {
                  const c = clubColor(b.club_id)
                  const a = hoursOf(b.start_time)
                  const z = hoursOf(b.end_time) || END
                  const dim = highlightClub && b.club_id !== highlightClub
                  const waiting = b.status === "pending"
                  const Icon = emblemIcon(b.club_name)
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelect?.(b)}
                      title={`${b.title} · ${b.club_name ?? ""}`}
                      className={cn(
                        "group absolute top-1.5 bottom-1.5 flex items-center gap-1.5 overflow-hidden rounded-[9px] px-2 text-left transition-transform hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]",
                        dim && "opacity-35 saturate-0",
                      )}
                      style={{
                        left: pct(a),
                        width: `calc(${pct(z)} - ${pct(a)} - 3px)`,
                        background: waiting ? c.soft : c.bg,
                        color: waiting ? "#1B1464" : c.ink,
                        boxShadow: waiting ? `inset 0 0 0 1.5px ${c.bg}` : "0 1px 0 rgba(27,20,100,.12)",
                      }}
                    >
                      {waiting && <span className="ade-stripes pointer-events-none absolute inset-0 opacity-[0.16]" style={{ color: c.bg }} />}
                      <Icon className="relative h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden />
                      {!compact && <span className="relative truncate text-[12px] font-semibold leading-tight">{b.title}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      {showNow && (
        <div className="pointer-events-none absolute bottom-0 top-6" style={{ left: `calc(${compact ? 104 : 148}px + (100% - ${compact ? 104 : 148}px) * ${(nowH! - START) / span})` }}>
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-[#FF6B00] px-1.5 py-0.5 text-[9px] font-bold text-white tabular">
            {String(now!.getHours()).padStart(2, "0")}:{String(now!.getMinutes()).padStart(2, "0")}
          </span>
          <span className="absolute left-0 top-3 bottom-0 w-[2px] -translate-x-1/2 bg-[#FF6B00]" />
        </div>
      )}
    </div>
  )
}
