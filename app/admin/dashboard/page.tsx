"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format, isSameDay, addDays, differenceInMinutes, startOfDay } from "date-fns"
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Clock, MapPin, X } from "lucide-react"
import { AdminLayout } from "@/components/admin-layout"
import { useAdminUser } from "@/hooks/useAdminUser"
import { successNotification, errorNotification } from "@/lib/notifications"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getCurrentPeriod, getPreviousPeriod, type TimePeriod } from "@/lib/time-periods-client"
import { StatusPill, clubColor } from "@/components/ade/brand"
import { ClubEmblem } from "@/components/ade/emblem"
import { CampusScene, type CampusBooking, type RoomKey } from "@/components/ade/campus"
import { RoomsBoard } from "@/components/ade/rooms-board"
import { cn } from "@/lib/utils"

type Reservation = {
  id: string; title: string; description?: string; start_time: string; end_time: string
  status: "pending" | "approved" | "rejected"; space_id: string; space_name?: string
  club_id: string; club_name?: string; admin_message?: string; created_at?: string
}
type Space = { id: string; name: string; capacity: number }
type Club = { id: string; name: string; status?: string; members?: number }

const t = (iso: string) => format(new Date(iso), "HH:mm")

export default function AdminDashboard() {
  const { adminUser } = useAdminUser()
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [spaces, setSpaces] = useState<Space[]>([])
  const [clubs, setClubs] = useState<Club[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [day, setDay] = useState(() => startOfDay(new Date()))
  const [mandates, setMandates] = useState<TimePeriod[]>([])
  const [scope, setScope] = useState<"current" | "previous" | "all">("current")
  const [decline, setDecline] = useState<Reservation | null>(null)
  const [note, setNote] = useState("")
  const [acting, setActing] = useState<string | null>(null)
  const [peek, setPeek] = useState<Reservation | null>(null)

  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(i) }, [])
  useEffect(() => {
    fetch("/api/time-periods?type=mandate").then((r) => (r.ok ? r.json() : [])).then((d) => setMandates(d || [])).catch(() => {})
    Promise.all([fetch("/api/spaces"), fetch("/api/clubs")]).then(async ([a, b]) => {
      if (a.ok) setSpaces(await a.json())
      if (b.ok) setClubs(await b.json())
    }).catch(() => {})
  }, [])

  const periodId = scope === "all" ? null : scope === "current" ? getCurrentPeriod(mandates)?.id : getPreviousPeriod(mandates, getCurrentPeriod(mandates))?.id
  const load = async () => {
    setLoading(true)
    try {
      const q = new URLSearchParams()
      if (periodId) { q.set("periodType", "mandate"); q.set("periodId", periodId) }
      const r = await fetch(q.toString() ? `/api/reservations?${q}` : "/api/reservations")
      if (!r.ok) throw new Error()
      setReservations(await r.json())
      setError(null)
    } catch { setError("The requests didn't load. Check your connection and try again.") } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [periodId]) // eslint-disable-line react-hooks/exhaustive-deps

  const queue = useMemo(() => reservations.filter((r) => r.status === "pending" && new Date(r.end_time) > now).sort((a, b) => +new Date(a.start_time) - +new Date(b.start_time)), [reservations, now])
  const todays = reservations.filter((r) => r.status === "approved" && isSameDay(new Date(r.start_time), now))
  const liveNow = todays.filter((r) => new Date(r.start_time) <= now && new Date(r.end_time) > now)
  const approved = reservations.filter((r) => r.status === "approved")
  const decided = reservations.filter((r) => r.status !== "pending").length
  const approvalRate = decided ? Math.round((approved.length / decided) * 100) : 0
  const activeClubs = clubs.filter((c) => c.status !== "inactive").length
  const spaceName = (id: string) => spaces.find((s) => s.id === id)?.name || "Room"
  const clash = (r: Reservation) => reservations.find((o) => o.id !== r.id && o.status === "approved" && o.space_id === r.space_id && new Date(o.start_time) < new Date(r.end_time) && new Date(o.end_time) > new Date(r.start_time))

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
  const sceneT = Math.min(22, Math.max(8, now.getHours() + now.getMinutes() / 60))
  const sceneBookings: CampusBooking[] = todays
    .map((r) => ({ room: roomKey(r.space_name || spaceName(r.space_id)), clubId: r.club_id, club: r.club_name || "", title: r.title, start: hourOf(r.start_time), end: hourOf(r.end_time) }))
    .filter((b): b is CampusBooking => !!b.room)

  const ranking = useMemo(() => {
    const m = new Map<string, { id: string; name: string; n: number; h: number }>()
    approved.forEach((r) => {
      const e = m.get(r.club_id) || { id: r.club_id, name: r.club_name || "Club", n: 0, h: 0 }
      e.n += 1; e.h += differenceInMinutes(new Date(r.end_time), new Date(r.start_time)) / 60
      m.set(r.club_id, e)
    })
    return [...m.values()].sort((a, b) => b.h - a.h).slice(0, 5)
  }, [approved])
  const maxH = Math.max(1, ...ranking.map((r) => r.h))

  const setStatus = async (r: Reservation, status: "approved" | "rejected", message = "") => {
    setActing(r.id)
    try {
      const res = await fetch(`/api/reservations/${r.id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, message }) })
      if (!res.ok) throw new Error()
      setReservations((p) => p.map((x) => (x.id === r.id ? { ...x, status, admin_message: message } : x)))
      successNotification({ description: status === "approved" ? `Approved for ${r.club_name}` : `Declined, ${r.club_name} has your note` })
      setDecline(null); setNote("")
    } catch { errorNotification({ description: "That didn't save. Try again." }) } finally { setActing(null) }
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-[1220px]">
        {/* Hero: the campus as it is right now */}
        <section className="relative overflow-hidden rounded-[28px] bg-ink text-white">
          <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-[1220/420]">
            <CampusScene t={sceneT} bookings={sceneBookings} className="absolute inset-0 h-full w-full" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/40 to-transparent max-sm:bg-gradient-to-b max-sm:from-ink/90 max-sm:via-ink/30" />
            <div className="absolute right-5 top-5 sm:right-8 sm:top-8">
                <Select value={scope} onValueChange={(v) => setScope(v as any)}>
                <SelectTrigger aria-label="Period" className="hidden h-9 w-[160px] rounded-full border-white/15 bg-white/10 text-[13px] text-white backdrop-blur sm:flex"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="current">This mandate</SelectItem>
                  <SelectItem value="previous">Last mandate</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="absolute left-5 right-5 top-5 sm:left-8 sm:top-8 sm:max-w-[520px]">
              <p className="text-[13px] font-medium text-white/70">{format(now, "EEEE d MMMM")}, {format(now, "HH:mm")}</p>
              <h1 className="mt-2 font-display text-[30px] leading-[0.98] sm:text-[52px]">
                {queue.length ? `${queue.length} request${queue.length > 1 ? "s" : ""} to review` : "All caught up"}
              </h1>
              <p className="mt-3 max-w-sm text-[14.5px] text-white/75">
                {liveNow.length ? `${liveNow.length} room${liveNow.length > 1 ? "s" : ""} in use right now, ${todays.length} bookings today.` : `${todays.length} approved bookings today.`}
              </p>
            </div>
          </div>
            <div className="relative flex gap-3 p-3 sm:absolute sm:bottom-7 sm:left-8 sm:p-0">
              <div className="grid flex-1 grid-cols-3 gap-2 sm:flex">
                {[
                  { n: approved.length, l: "approved" },
                  { n: `${approvalRate}%`, l: "approval rate" },
                  { n: activeClubs, l: "active clubs" },
                ].map((x) => (
                  <div key={x.l} className="rounded-2xl bg-white/[0.12] px-3.5 py-2.5 backdrop-blur-md sm:px-4">
                    <div className="font-display text-[22px] leading-none tabular sm:text-[26px]">{loading ? "–" : x.n}</div>
                    <div className="mt-1 text-[11.5px] font-medium text-white/70">{x.l}</div>
                  </div>
                ))}
              </div>
            </div>
        </section>

        {error && (
          <div className="mt-5 flex items-center justify-between rounded-2xl bg-no-soft px-4 py-3 text-[14px] text-[#B4282D]">{error}<Button size="sm" variant="outline" onClick={load}>Try again</Button></div>
        )}

        <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1.25fr_1fr]">
          {/* Queue */}
          <section className="rounded-[22px] border border-border bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-[22px]">Waiting for you</h3>
              <Link href="/admin/all-reservations" className="flex items-center gap-1 text-[13px] font-semibold text-ink/70 hover:text-ink">All requests <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            </div>
            {loading ? (
              <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-paper" />)}</div>
            ) : queue.length === 0 ? (
              <div className="rounded-2xl bg-paper px-5 py-10 text-center">
                <p className="font-display text-[20px]">Nothing to review</p>
                <p className="mt-1 text-[13.5px] text-muted-foreground">New requests from clubs land here first.</p>
              </div>
            ) : (
              <ul className="divide-y divide-ink/[0.07]">
                {queue.slice(0, 5).map((r) => {
                  const c = clubColor(r.club_id)
                  const hit = clash(r)
                  return (
                    <li key={r.id} className="relative">
                      <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
                        <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setPeek(r)}>
                          <ClubEmblem id={r.club_id} name={r.club_name} size={42} />
                          <div className="min-w-0">
                            <div className="truncate text-[14.5px] font-semibold">{r.title}</div>
                            <div className="mt-0.5 flex flex-wrap gap-x-3 text-[12.5px] text-muted-foreground">
                              <span>{r.club_name}</span>
                              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{format(new Date(r.start_time), "EEE d")}, {t(r.start_time)} to {t(r.end_time)}</span>
                              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{r.space_name || spaceName(r.space_id)}</span>
                            </div>
                            {hit && <div className="mt-1.5 inline-flex rounded-full bg-no-soft px-2.5 py-0.5 text-[12px] font-semibold text-[#B4282D]">{r.space_name || spaceName(r.space_id)} is booked by {hit.club_name}, {t(hit.start_time)} to {t(hit.end_time)}</div>}
                          </div>
                        </button>
                        <div className="flex gap-2 sm:shrink-0">
                          <button disabled={acting === r.id} onClick={() => { setDecline(r); setNote("") }} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-3 text-[13px] font-semibold text-ink hover:border-no hover:text-[#B4282D] sm:flex-none">
                            <X className="h-4 w-4" />Decline
                          </button>
                          <button disabled={acting === r.id || !!hit} onClick={() => setStatus(r, "approved")} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3.5 text-[13px] font-semibold text-white hover:bg-ink-2 disabled:opacity-40 sm:flex-none">
                            <Check className="h-4 w-4" />Approve
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
                {queue.length > 5 && <li className="pt-1 text-center text-[13px] font-semibold text-muted-foreground">{queue.length - 5} more in All requests</li>}
              </ul>
            )}
          </section>

          {/* Numbers + most active */}
          <div className="grid content-start gap-5">
            <section className="rounded-[22px] border border-border bg-white p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-[22px]">Most room time</h3>
                <span className="text-[12px] font-semibold text-muted-foreground">approved hours</span>
              </div>
              <ul className="space-y-3">
                {ranking.map((r) => {
                  const c = clubColor(r.id)
                  return (
                    <li key={r.id} className="flex items-center gap-3">
                      <ClubEmblem id={r.id} name={r.name} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex justify-between text-[13px] font-semibold"><span className="truncate">{r.name}</span><span className="tabular text-muted-foreground">{Math.round(r.h)} h</span></div>
                        <div className="h-2 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full" style={{ width: `${(r.h / maxH) * 100}%`, background: c.bg }} /></div>
                      </div>
                    </li>
                  )
                })}
                {!ranking.length && !loading && <li className="text-[13px] text-muted-foreground">No approved bookings in this period yet.</li>}
              </ul>
            </section>
          </div>
        </div>

        {/* Board */}
        <section className="mt-5 rounded-[22px] border border-border bg-white p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-[22px]">Rooms on {isSameDay(day, now) ? "today" : format(day, "EEEE d MMM")}</h3>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">Striped blocks are waiting for your answer. Tap one to see it.</p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-paper p-1">
              <button aria-label="Previous day" onClick={() => setDay((d) => addDays(d, -1))} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white"><ChevronLeft className="h-4 w-4" /></button>
              <button onClick={() => setDay(startOfDay(now))} className={cn("h-8 rounded-lg px-3 text-[12.5px] font-semibold", isSameDay(day, now) ? "bg-white shadow-sm" : "hover:bg-white")}>Today</button>
              <button aria-label="Next day" onClick={() => setDay((d) => addDays(d, 1))} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="-mx-1 overflow-x-auto px-1">
            <div className="min-w-[760px]">
              <RoomsBoard spaces={spaces} bookings={reservations} day={day} now={now} onSelect={(b) => setPeek(b as Reservation)} />
            </div>
          </div>
        </section>
      </div>

      {/* Peek */}
      <Dialog open={!!peek} onOpenChange={(o) => !o && setPeek(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          {peek && (
            <>
              <DialogHeader>
                <div className="mb-2 flex items-center gap-3"><ClubEmblem id={peek.club_id} name={peek.club_name} size={28} /><StatusPill status={peek.status} /></div>
                <DialogTitle className="font-display text-[22px] leading-tight">{peek.title}</DialogTitle>
                <DialogDescription>{peek.club_name} · {format(new Date(peek.start_time), "EEEE d MMMM")} · {t(peek.start_time)} to {t(peek.end_time)} · {peek.space_name || spaceName(peek.space_id)}</DialogDescription>
              </DialogHeader>
              {peek.description && <p className="text-[14px] text-muted-foreground">{peek.description}</p>}
              {peek.status === "pending" && (
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" className="rounded-xl" onClick={() => { setDecline(peek); setPeek(null) }}>Decline</Button>
                  <Button className="rounded-xl" disabled={!!clash(peek)} onClick={() => { setStatus(peek, "approved"); setPeek(null) }}>Approve</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Decline with a note */}
      <Dialog open={!!decline} onOpenChange={(o) => !o && setDecline(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Decline {decline?.title}?</DialogTitle>
            <DialogDescription>{decline?.club_name} sees your note with the answer, so say what would work instead.</DialogDescription>
          </DialogHeader>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="The hall is taken that evening. Thursday at the same time is free." />
          <DialogFooter><Button variant="outline" onClick={() => setDecline(null)}>Back</Button><Button variant="destructive" disabled={!note.trim() || acting === decline?.id} onClick={() => decline && setStatus(decline, "rejected", note.trim())}>Decline request</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}
