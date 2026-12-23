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
import { ClubMark, StatusPill, clubColor } from "@/components/ade/brand"
import { RoomsBoard, tint } from "@/components/ade/rooms-board"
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
  const hello = now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening"
  const roomOf = (r: Reservation) => r.space_name || spaceName(r.space_id)
  const capOf = (r: Reservation) => spaces.find((s) => s.id === r.space_id)?.capacity

  return (
    <div className="mx-auto max-w-[1120px] px-4 pb-12 pt-5 sm:px-8 lg:px-10 lg:pt-8">
      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-[#F3C9CB] bg-[#FDF3F3] px-4 py-2.5 text-[13.5px] text-[#B4282D]">
          {error}
          <Button size="sm" variant="outline" onClick={load}>Try again</Button>
        </div>
      )}

      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-graphite-3">{format(now, "EEEE d MMMM")}</p>
          <h1 className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.025em] text-graphite">{hello}, {clubName || "your club"}</h1>
          <p className="mt-1.5 text-[14px] text-graphite-2">
            {loading ? "Loading your bookings" : `${approvedCount} approved this mandate, ${waiting.length} waiting for the office, ${hours} hours of room time.`}
          </p>
        </div>
        <Select value={scope} onValueChange={(v) => setScope(v as any)}>
          <SelectTrigger aria-label="Period" className="h-8 w-[148px] rounded-md border-line bg-white text-[13px] shadow-none"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="current">This mandate</SelectItem>
            <SelectItem value="previous">Last mandate</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      </header>

      {/* Next booking */}
      <section className="mt-6">
        {loading ? (
          <div className="h-[84px] animate-pulse rounded-[10px] bg-paper" />
        ) : next ? (
          <button onClick={() => setSelected(next)} className="group flex w-full items-stretch overflow-hidden rounded-[10px] border border-line bg-white text-left transition-colors hover:border-[#D5D7DF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1464]">
            <div className="flex w-[68px] shrink-0 flex-col items-center justify-center border-r border-line sm:w-[76px]" style={{ background: tint(c.bg, 0.07) }}>
              <span className="text-[11.5px] font-medium" style={{ color: c.bg }}>{format(new Date(next.start_time), "EEE")}</span>
              <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] tabular text-graphite">{format(new Date(next.start_time), "d")}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[12.5px] text-graphite-3">
                  <span className="font-medium text-[#C25400]">{countdown(next.start_time)}</span>
                  <span aria-hidden>/</span>
                  <span>Your next booking</span>
                </div>
                <h2 className="mt-0.5 truncate text-[16px] font-semibold tracking-[-0.01em] text-graphite">{next.title}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-graphite-2 tabular">
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-graphite-3" />{t(next.start_time)} to {t(next.end_time)}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-graphite-3" />{roomOf(next)}</span>
                {capOf(next) ? <span className="hidden items-center gap-1.5 md:flex"><Users className="h-3.5 w-3.5 text-graphite-3" />{capOf(next)} seats</span> : null}
                <StatusPill status={next.status} />
              </div>
            </div>
          </button>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-[10px] border border-dashed border-[#D5D7DF] px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-graphite">Nothing booked yet</h2>
              <p className="mt-0.5 text-[13.5px] text-graphite-2">Pick a room and a time, and the student office gets your request right away.</p>
            </div>
            <Button size="sm" className="rounded-md bg-[#1B1464] hover:bg-[#241b7a]" onClick={() => setShowForm(true)}><Plus className="mr-1 h-3.5 w-3.5" />Book a room</Button>
          </div>
        )}
      </section>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
        {/* Bookings */}
        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-[14px] font-semibold text-graphite">Your bookings</h3>
            <div className="flex rounded-md border border-line bg-paper p-0.5 text-[12.5px]">
              {(["upcoming", "pending", "past"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={cn("h-6 rounded-[4px] px-2.5", filter === f ? "bg-white font-medium text-graphite shadow-[0_0_0_1px_#E7E8ED]" : "text-graphite-2 hover:text-graphite")}>
                  {f === "upcoming" ? "Coming up" : f === "pending" ? "Waiting" : "Past"}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="space-y-px">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[52px] animate-pulse bg-paper" />)}</div>
          ) : list.length === 0 ? (
            <div className="border-t border-line py-8 text-[13.5px] text-graphite-2">
              {filter === "pending" ? "Nothing is waiting for the office." : filter === "past" ? "No past bookings in this period." : "No bookings coming up."}
              {filter !== "past" && <button onClick={() => setShowForm(true)} className="ml-2 font-medium text-[#1B1464] underline-offset-4 hover:underline">Book a room</button>}
            </div>
          ) : (
            <ul className="border-t border-line">
              {list.slice(0, 7).map((r) => {
                const d = new Date(r.start_time)
                return (
                  <li key={r.id} className="border-b border-line">
                    <button onClick={() => setSelected(r)} className="grid w-full grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-left hover:bg-paper/70 sm:grid-cols-[72px_minmax(0,1fr)_120px_150px_auto] sm:px-1">
                      <span className="text-[13px] tabular text-graphite-2">{format(d, "EEE d")}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-graphite">{r.title}</span>
                        <span className="block truncate text-[12.5px] text-graphite-3 sm:hidden">{t(r.start_time)} to {t(r.end_time)}, {roomOf(r)}</span>
                      </span>
                      <span className="hidden text-[13px] tabular text-graphite-2 sm:block">{t(r.start_time)} to {t(r.end_time)}</span>
                      <span className="hidden truncate text-[13px] text-graphite-2 sm:block">{roomOf(r)}</span>
                      <StatusPill status={r.status} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {list.length > 7 && <Link href="/club/reservations" className="mt-3 inline-block text-[13px] font-medium text-graphite-2 hover:text-graphite">See all {list.length} bookings</Link>}
        </section>

        {/* Rooms right now */}
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="text-[14px] font-semibold text-graphite">Rooms right now</h3>
            <span className="text-[12.5px] tabular text-graphite-3">{format(now, "HH:mm")}</span>
          </div>
          <ul className="border-t border-line">
            {spaces.map((s) => {
              const cur = all.find((r) => r.space_id === s.id && r.status === "approved" && new Date(r.start_time) <= now && new Date(r.end_time) > now)
              const nextR = all.filter((r) => r.space_id === s.id && r.status === "approved" && new Date(r.start_time) > now && isSameDay(new Date(r.start_time), now)).sort((a, b) => +new Date(a.start_time) - +new Date(b.start_time))[0]
              return (
                <li key={s.id} className="flex items-center gap-3 border-b border-line py-2.5">
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cur ? "bg-[#FF6B00]" : "bg-[#1F9D63]")} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium text-graphite">{s.name}</div>
                    <div className="truncate text-[12.5px] text-graphite-3">
                      {cur ? `${cur.club_name} until ${t(cur.end_time)}` : nextR ? `Free until ${t(nextR.start_time)}` : "Free for the rest of the day"}
                    </div>
                  </div>
                  <span className="text-[12px] tabular text-graphite-3">{s.capacity}</span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* Campus board */}
      <section className="mt-10 hidden md:block">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-graphite">Campus today</h3>
            <p className="mt-0.5 text-[13px] text-graphite-2">Your club stays in full colour. Hatched blocks are still waiting for the office.</p>
          </div>
          <Link href="/club/all-reservations" className="flex items-center gap-1 text-[13px] font-medium text-graphite-2 hover:text-graphite">Open the board <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="rounded-[10px] border border-line px-4 pb-1 pt-3">
          <RoomsBoard spaces={spaces} bookings={all} day={now} now={now} highlightClub={clubId} onSelect={(b) => setSelected(b as Reservation)} />
        </div>
      </section>

      {showForm && <ReservationForm selectedDate={new Date()} onClose={() => { setShowForm(false); load() }} />}

      {/* Details */}
      <Dialog open={!!selected && !editing} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-md rounded-xl">
          {selected && (
            <>
              <DialogHeader>
                <div className="mb-2 flex items-center gap-3"><ClubMark id={selected.club_id} name={selected.club_name || clubName} size={22} /><StatusPill status={selected.status} /></div>
                <DialogTitle className="text-[18px] font-semibold leading-tight tracking-[-0.015em]">{selected.title}</DialogTitle>
                <DialogDescription>{format(new Date(selected.start_time), "EEEE d MMMM")} · {t(selected.start_time)} to {t(selected.end_time)} · {selected.space_name || spaceName(selected.space_id)}</DialogDescription>
              </DialogHeader>
              {selected.description && <p className="text-[14px] text-muted-foreground">{selected.description}</p>}
              {selected.admin_message && (
                <div className="rounded-lg border border-line bg-paper p-3.5 text-[13.5px]"><div className="mb-1 text-[12px] font-medium text-graphite-3">Note from the office</div>{selected.admin_message}</div>
              )}
              {selected.club_id === clubId && selected.status !== "rejected" && new Date(selected.end_time) > now && (
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" className="rounded-md" onClick={() => setToDelete(selected.id)}>Cancel booking</Button>
                  <Button className="rounded-md bg-[#1B1464] hover:bg-[#241b7a]" onClick={() => { setEditTitle(selected.title); setEditDesc(selected.description || ""); setEditing(true) }}>Edit details</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editing} onOpenChange={(o) => { if (!o) { setEditing(false) } }}>
        <DialogContent className="max-w-md rounded-xl">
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
        <DialogContent className="max-w-sm rounded-xl">
          <DialogHeader><DialogTitle>Cancel this booking?</DialogTitle><DialogDescription>The room goes back on the board for other clubs. This can't be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setToDelete(null)}>Keep it</Button><Button variant="destructive" disabled={busy} onClick={confirmDelete}>{busy ? "Cancelling…" : "Cancel booking"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
