"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format, isSameDay, startOfWeek, addDays, differenceInMinutes } from "date-fns"
import { ArrowUpRight, Clock, MapPin, Plus, Users } from "lucide-react"
import { ReservationForm } from "@/components/reservation-form"
import { getClubId } from "@/lib/storage"
import { successNotification, errorNotification } from "@/lib/notifications"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getCurrentPeriod, getPreviousPeriod, type TimePeriod } from "@/lib/time-periods-client"
import { StatusPill, clubColor } from "@/components/ade/brand"
import { ClubEmblem } from "@/components/ade/emblem"
import { CampusScene, type CampusBooking, type RoomKey } from "@/components/ade/campus"
import { RoomsBoard } from "@/components/ade/rooms-board"
import { cn } from "@/lib/utils"

type Reservation = {
  id: string
  title: string
  description?: string
  start_time: string
  end_time: string
  status: "pending" | "approved" | "rejected"
  space_id: string
  space_name?: string
  club_id: string
  club_name?: string
  admin_message?: string
  is_full_day?: boolean
}
type Space = { id: string; name: string; capacity: number; features?: string[] }

const t = (iso: string) => format(new Date(iso), "HH:mm")

export default function ClubDashboard() {
  const [clubId, setClubId] = useState<string | null>(null)
  const [clubName, setClubName] = useState<string>("")
  const [mine, setMine] = useState<Reservation[]>([])
  const [all, setAll] = useState<Reservation[]>([])
  const [spaces, setSpaces] = useState<Space[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState<Reservation | null>(null)
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const [editDesc, setEditDesc] = useState("")
  const [toDelete, setToDelete] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState<"upcoming" | "pending" | "past">("upcoming")

  const [mandates, setMandates] = useState<TimePeriod[]>([])
  const [scope, setScope] = useState<"current" | "previous" | "all">("current")

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    fetch("/api/time-periods?type=mandate").then((r) => (r.ok ? r.json() : [])).then((d) => setMandates(d || [])).catch(() => {})
  }, [])

  const periodId = scope === "all" ? null : scope === "current" ? getCurrentPeriod(mandates)?.id : getPreviousPeriod(mandates, getCurrentPeriod(mandates))?.id

  const load = async () => {
    const id = getClubId()
    if (!id) return setError("Your session ended. Sign in again to see your club.")
    setClubId(id)
    setLoading(true)
    try {
      const q = new URLSearchParams()
      if (periodId) { q.set("periodType", "mandate"); q.set("periodId", periodId) }
      const sfx = q.toString()
      const [a, b, c, d] = await Promise.all([
        fetch(`/api/reservations?clubId=${id}${sfx ? "&" + sfx : ""}`),
        fetch(sfx ? `/api/reservations?${sfx}` : "/api/reservations"),
        fetch("/api/spaces"),
        fetch(`/api/clubs?id=${id}`),
      ])
      if (!a.ok || !b.ok || !c.ok) throw new Error("load")
      setMine(await a.json())
      setAll(await b.json())
      setSpaces(await c.json())
      if (d.ok) setClubName((await d.json())?.name || "")
      setError(null)
    } catch {
      setError("The bookings didn't load. Check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [periodId]) // eslint-disable-line react-hooks/exhaustive-deps

  const upcoming = useMemo(
    () => mine.filter((r) => r.status !== "rejected" && new Date(r.end_time) > now).sort((a, b) => +new Date(a.start_time) - +new Date(b.start_time)),
    [mine, now],
  )
  const next = upcoming.find((r) => r.status === "approved") || upcoming[0]
  const waiting = mine.filter((r) => r.status === "pending" && new Date(r.end_time) > now)
  const approvedCount = mine.filter((r) => r.status === "approved").length
  const hours = Math.round(mine.filter((r) => r.status === "approved").reduce((s, r) => s + differenceInMinutes(new Date(r.end_time), new Date(r.start_time)), 0) / 60)
  const list = filter === "upcoming" ? upcoming : filter === "pending" ? waiting : mine.filter((r) => new Date(r.end_time) <= now || r.status === "rejected").sort((a, b) => +new Date(b.start_time) - +new Date(a.start_time))
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(now, { weekStartsOn: 1 }), i))
  const spaceName = (id: string) => spaces.find((s) => s.id === id)?.name || "Room"

  const countdown = (iso: string) => {
    const m = differenceInMinutes(new Date(iso), now)
    if (m <= 0) return "Happening now"
    if (m < 60) return `Starts in ${m} min`
    const h = Math.floor(m / 60)
    if (h < 24) return `Starts in ${h} h ${m % 60} min`
    const d = Math.round(h / 24)
    return d === 1 ? "Tomorrow" : `In ${d} days`
  }

  const saveEdit = async () => {
    if (!selected) return
    setBusy(true)
    try {
      const r = await fetch(`/api/reservations/${selected.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: editTitle, description: editDesc }) })
      if (!r.ok) throw new Error()
      setMine((p) => p.map((x) => (x.id === selected.id ? { ...x, title: editTitle, description: editDesc } : x)))
      successNotification({ description: "Booking updated" })
      setEditing(false); setSelected(null)
    } catch { errorNotification({ description: "The booking wasn't updated. Try again." }) } finally { setBusy(false) }
  }
  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true)
    try {
      const r = await fetch(`/api/reservations/${toDelete}`, { method: "DELETE" })
      if (!r.ok) throw new Error()
      setMine((p) => p.filter((x) => x.id !== toDelete))
      successNotification({ description: "Booking cancelled" })
      setToDelete(null); setSelected(null)
    } catch { errorNotification({ description: "The booking wasn't cancelled. Try again." }) } finally { setBusy(false) }
  }

  const c = clubColor(clubId)
  const roomKey = (name?: string): RoomKey | null => {
    const n = (name || "").toLowerCase()
    if (n.includes("amphi")) return "amphi"
    if (n.includes("hall")) return "hall"
    if (n.includes("lab")) return "lab"
    if (n.includes("studio") || n.includes("music")) return "studio"
    if (n.includes("seminar")) return "seminar"
    if (n.includes("court") || n.includes("terrain")) return "court"
    return null
  }
  const hourOf = (iso: string) => { const d = new Date(iso); return d.getHours() + d.getMinutes() / 60 }
  const sceneT = next ? Math.min(21.5, Math.max(8, hourOf(next.start_time) + 0.4)) : 19.5
  const sceneBookings: CampusBooking[] = next
    ? all
        .filter((r) => r.status === "approved" && isSameDay(new Date(r.start_time), new Date(next.start_time)))
        .concat(next.status === "approved" ? [] : [next])
        .map((r) => ({ room: roomKey(r.space_name || spaceName(r.space_id)), clubId: r.club_id, club: r.club_name || "", title: r.title, start: hourOf(r.start_time), end: hourOf(r.end_time) }))
        .filter((b): b is CampusBooking => !!b.room)
    : []
  const hello = now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening"

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-10 pt-6 sm:px-8 lg:px-10 lg:pt-9">
      {error && (
        <div className="mb-5 flex items-center justify-between rounded-2xl bg-no-soft px-4 py-3 text-[14px] text-[#B4282D]">
          {error}
          <Button size="sm" variant="outline" onClick={load}>Try again</Button>
        </div>
      )}

      {/* Hero: the club's own corner of campus, with its next room lit */}
      <section className="relative overflow-hidden rounded-[28px] bg-ink text-white">
        <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-[1180/430]">
          <CampusScene t={sceneT} bookings={sceneBookings} className="absolute inset-0 h-full w-full" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-ink/80 to-transparent" />
          <div className="absolute left-5 right-5 top-5 flex items-start justify-between gap-3 sm:left-7 sm:right-7 sm:top-7">
            <div className="flex items-center gap-3.5">
              <ClubEmblem id={clubId} name={clubName} size={58} />
              <div>
                <p className="text-[13px] font-medium text-white/70">{format(now, "EEEE d MMMM")}</p>
                <h1 className="font-display text-[26px] leading-[1.02] sm:text-[36px]">{hello}, {clubName || "your club"}</h1>
              </div>
            </div>
            <Select value={scope} onValueChange={(v) => setScope(v as any)}>
              <SelectTrigger aria-label="Period" className="hidden h-9 w-[160px] rounded-full border-white/15 bg-white/10 text-[13px] text-white backdrop-blur sm:flex"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="current">This mandate</SelectItem>
                <SelectItem value="previous">Last mandate</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>
          </div>

        </div>
          {/* Ticket */}
          <div className="relative p-3 sm:absolute sm:bottom-6 sm:left-7 sm:w-[420px] sm:p-0">
            {loading ? (
              <div className="h-[132px] animate-pulse rounded-[20px] bg-white/80" />
            ) : next ? (
              <button onClick={() => setSelected(next)} className="group flex w-full overflow-hidden rounded-[20px] bg-white text-left text-ink shadow-[0_24px_48px_-20px_rgba(10,8,40,.6)]">
                <div className="flex w-[92px] shrink-0 flex-col items-center justify-center gap-0.5 border-r border-dashed border-ink/15" style={{ background: c.soft }}>
                  <span className="text-[12px] font-semibold" style={{ color: c.bg }}>{format(new Date(next.start_time), "EEE")}</span>
                  <span className="font-display text-[34px] leading-none tabular" style={{ color: c.bg }}>{format(new Date(next.start_time), "d")}</span>
                  <span className="text-[12px] font-semibold" style={{ color: c.bg }}>{format(new Date(next.start_time), "MMM")}</span>
                </div>
                <div className="min-w-0 flex-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-signal">{countdown(next.start_time)}</span>
                    <StatusPill status={next.status} />
                  </div>
                  <h2 className="mt-1.5 truncate font-display text-[21px] leading-tight">{next.title}</h2>
                  <p className="mt-1 truncate text-[13px] text-muted-foreground">{t(next.start_time)} to {t(next.end_time)}, {next.space_name || spaceName(next.space_id)}</p>
                </div>
              </button>
            ) : (
              <div className="rounded-[20px] bg-white p-5 text-ink">
                <h2 className="font-display text-[21px]">Nothing booked yet</h2>
                <p className="mt-1 text-[13.5px] text-muted-foreground">Pick a room and a time, and the student office gets your request right away.</p>
                <button onClick={() => setShowForm(true)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-signal px-4 text-[13.5px] font-semibold text-white">
                  <Plus className="h-4 w-4" /> Book a room
                </button>
              </div>
            )}
          </div>
      </section>

      {/* This mandate, in one line of numbers */}
      <section className="mt-4 grid grid-cols-3 overflow-hidden rounded-[22px] bg-white ring-1 ring-ink/[0.07]">
        {[
          { n: approvedCount, l: "Approved", s: "bookings" },
          { n: waiting.length, l: "Waiting", s: "for the office" },
          { n: hours, l: "Hours", s: "of room time" },
        ].map((x, i) => (
          <div key={x.l} className={cn("px-4 py-4 sm:px-6 sm:py-5", i > 0 && "border-l border-ink/[0.07]")}>
            <div className="font-display text-[30px] leading-none tabular sm:text-[40px]">{loading ? "–" : x.n}</div>
            <div className="mt-1.5 text-[12.5px] leading-tight text-muted-foreground sm:text-[13.5px]"><span className="font-semibold text-ink">{x.l}</span> {x.s}</div>
          </div>
        ))}
      </section>

      {/* Week strip */}
      <section className="mt-5 rounded-[22px] border border-border bg-white p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[15px] font-bold">Your week</h3>
          <Link href="/club/reservations" className="flex items-center gap-1 text-[13px] font-semibold text-ink/70 hover:text-ink">All bookings <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {week.map((d) => {
            const items = mine.filter((r) => r.status !== "rejected" && isSameDay(new Date(r.start_time), d))
            const today = isSameDay(d, now)
            return (
              <div key={d.toISOString()} className={cn("min-h-[92px] rounded-2xl p-2 sm:min-h-[112px] sm:p-3", today ? "bg-ink text-white" : "bg-paper")}>
                <div className={cn("text-[10.5px] font-semibold", today ? "text-white/60" : "text-muted-foreground")}>{format(d, "EEE")}</div>
                <div className="font-display text-[18px] leading-tight tabular sm:text-[22px]">{format(d, "d")}</div>
                <div className="mt-1.5 flex flex-col gap-1">
                  {items.slice(0, 2).map((r) => (
                    <button key={r.id} aria-label={r.title} onClick={() => setSelected(r)} className={cn("h-1.5 truncate rounded-full text-left text-[0px] font-semibold leading-tight sm:h-auto sm:rounded-md sm:px-1.5 sm:py-1 sm:text-[11.5px]", r.status === "pending" ? "border border-dashed" : "")}
                      style={r.status === "pending" ? { borderColor: today ? "rgba(255,255,255,.45)" : c.bg, color: today ? "#fff" : "#1B1464" } : { background: c.bg, color: c.ink }}>
                      <span className="hidden sm:inline">{t(r.start_time)} </span>{r.title}
                    </button>
                  ))}
                  {items.length > 2 && <span className="text-[10.5px] font-semibold opacity-60">+{items.length - 2} more</span>}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Bookings list */}
        <section className="rounded-[22px] border border-border bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold">Bookings</h3>
            <div className="flex rounded-xl bg-paper p-1 text-[12.5px] font-semibold">
              {(["upcoming", "pending", "past"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={cn("rounded-lg px-3 py-1.5", filter === f ? "bg-white text-ink shadow-sm" : "text-muted-foreground")}>
                  {f === "upcoming" ? "Coming up" : f === "pending" ? "Waiting" : "Past"}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-paper" />)}</div>
          ) : list.length === 0 ? (
            <div className="rounded-2xl bg-paper px-5 py-8 text-center">
              <p className="text-[14px] font-semibold">{filter === "pending" ? "Nothing waiting for the office" : filter === "past" ? "No past bookings in this period" : "No bookings coming up"}</p>
              {filter !== "past" && <button onClick={() => setShowForm(true)} className="mt-3 text-[13px] font-semibold text-signal">Book a space</button>}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {list.slice(0, 6).map((r) => {
                const d = new Date(r.start_time)
                return (
                  <li key={r.id}>
                    <button onClick={() => setSelected(r)} className="flex w-full items-center gap-4 py-3 text-left">
                      <div className="w-12 shrink-0 text-center">
                        <div className="text-[10.5px] font-bold text-signal">{format(d, "MMM")}</div>
                        <div className="font-display text-[22px] leading-none tabular">{format(d, "d")}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14.5px] font-semibold">{r.title}</div>
                        <div className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{t(r.start_time)} to {t(r.end_time)} · {r.space_name || spaceName(r.space_id)}</div>
                      </div>
                      <StatusPill status={r.status} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Rooms right now */}
        <section className="rounded-[22px] border border-border bg-white p-4 sm:p-5">
          <h3 className="text-[15px] font-bold">Rooms right now</h3>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Who has each room at {format(now, "HH:mm")}</p>
          <ul className="mt-3 space-y-2">
            {spaces.map((s) => {
              const cur = all.find((r) => r.space_id === s.id && r.status === "approved" && new Date(r.start_time) <= now && new Date(r.end_time) > now)
              const nextR = all.filter((r) => r.space_id === s.id && r.status === "approved" && new Date(r.start_time) > now && isSameDay(new Date(r.start_time), now)).sort((a, b) => +new Date(a.start_time) - +new Date(b.start_time))[0]
              return (
                <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-paper px-3 py-2.5">
                  <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", cur ? "bg-signal" : "bg-ok")} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-semibold">{s.name}</div>
                    <div className="truncate text-[12px] text-muted-foreground">
                      {cur ? `${cur.club_name} until ${t(cur.end_time)}` : nextR ? `Free until ${t(nextR.start_time)}` : "Free for the rest of the day"}
                    </div>
                  </div>
                  <span className="flex items-center gap-1 text-[12px] font-semibold text-muted-foreground tabular"><Users className="h-3.5 w-3.5" />{s.capacity}</span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* Campus board */}
      <section className="mt-5 hidden rounded-[22px] border border-border bg-white p-5 md:block">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h3 className="text-[15px] font-bold">Campus board today</h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">Your bookings stay in colour. Striped blocks are still waiting for the office.</p>
          </div>
          <Link href="/club/all-reservations" className="flex items-center gap-1 text-[13px] font-semibold text-ink/70 hover:text-ink">Open the board <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
        <RoomsBoard spaces={spaces} bookings={all} day={now} now={now} highlightClub={clubId} />
      </section>

      {showForm && <ReservationForm selectedDate={new Date()} onClose={() => { setShowForm(false); load() }} />}

      {/* Details */}
      <Dialog open={!!selected && !editing} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          {selected && (
            <>
              <DialogHeader>
                <div className="mb-2 flex items-center gap-3"><ClubEmblem id={selected.club_id} name={selected.club_name || clubName} size={32} /><StatusPill status={selected.status} /></div>
                <DialogTitle className="font-display text-[22px] leading-tight">{selected.title}</DialogTitle>
                <DialogDescription>{format(new Date(selected.start_time), "EEEE d MMMM")} · {t(selected.start_time)} to {t(selected.end_time)} · {selected.space_name || spaceName(selected.space_id)}</DialogDescription>
              </DialogHeader>
              {selected.description && <p className="text-[14px] text-muted-foreground">{selected.description}</p>}
              {selected.admin_message && (
                <div className="rounded-2xl bg-paper p-4 text-[13.5px]"><div className="mb-1 text-[12px] font-bold text-muted-foreground">Note from the office</div>{selected.admin_message}</div>
              )}
              {selected.club_id === clubId && selected.status !== "rejected" && new Date(selected.end_time) > now && (
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" className="rounded-xl" onClick={() => setToDelete(selected.id)}>Cancel booking</Button>
                  <Button className="rounded-xl" onClick={() => { setEditTitle(selected.title); setEditDesc(selected.description || ""); setEditing(true) }}>Edit details</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editing} onOpenChange={(o) => { if (!o) { setEditing(false) } }}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader><DialogTitle>Edit booking</DialogTitle><DialogDescription>Change the name or the note the office sees.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="et">Name</Label><Input id="et" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="ed">Note</Label><Textarea id="ed" rows={3} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEditing(false)}>Back</Button><Button disabled={busy || !editTitle.trim()} onClick={saveEdit}>{busy ? "Saving…" : "Save changes"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel */}
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader><DialogTitle>Cancel this booking?</DialogTitle><DialogDescription>The room goes back on the board for other clubs. This can't be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setToDelete(null)}>Keep it</Button><Button variant="destructive" disabled={busy} onClick={confirmDelete}>{busy ? "Cancelling…" : "Cancel booking"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
