"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format, isSameDay, addDays, differenceInMinutes, startOfDay } from "date-fns"
import { AlertTriangle, ArrowUpRight, Check, ChevronLeft, ChevronRight, X } from "lucide-react"
import { AdminLayout } from "@/components/admin-layout"
import { useAdminUser } from "@/hooks/useAdminUser"
import { successNotification, errorNotification } from "@/lib/notifications"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getCurrentPeriod, getPreviousPeriod, type TimePeriod } from "@/lib/time-periods-client"
import { ClubMark, StatusPill, clubColor } from "@/components/ade/brand"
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
      <div className="mx-auto max-w-[1120px]">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[13px] tabular text-graphite-3">{format(now, "EEEE d MMMM, HH:mm")}</p>
            <h1 className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.025em] text-graphite">
              {loading ? "Requests" : queue.length ? `${queue.length} request${queue.length > 1 ? "s" : ""} to review` : "All caught up"}
            </h1>
            <p className="mt-1.5 text-[14px] text-graphite-2">
              {liveNow.length ? `${liveNow.length} room${liveNow.length > 1 ? "s are" : " is"} in use right now, and ${todays.length} bookings are approved for today.` : `${todays.length} bookings are approved for today.`}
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

        {error && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-[#F3C9CB] bg-[#FDF3F3] px-4 py-2.5 text-[13.5px] text-[#B4282D]">{error}<Button size="sm" variant="outline" onClick={load}>Try again</Button></div>
        )}

        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
          {/* Queue */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-graphite">Waiting for an answer</h3>
              <Link href="/admin/all-reservations" className="flex items-center gap-1 text-[13px] font-medium text-graphite-2 hover:text-graphite">All requests <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            </div>
            {loading ? (
              <div className="space-y-px">{[0, 1, 2].map((i) => <div key={i} className="h-[76px] animate-pulse bg-paper" />)}</div>
            ) : queue.length === 0 ? (
              <div className="border-t border-line py-8 text-[13.5px] text-graphite-2">Nothing to review. New requests from clubs land here first.</div>
            ) : (
              <ul className="border-t border-line">
                {queue.slice(0, 6).map((r) => {
                  const hit = clash(r)
                  return (
                    <li key={r.id} className="border-b border-line">
                      <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                        <button className="flex min-w-0 flex-1 items-start gap-3 text-left" onClick={() => setPeek(r)}>
                          <ClubMark id={r.club_id} name={r.club_name} size={28} className="mt-0.5" />
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="truncate text-[14px] font-medium text-graphite">{r.title}</span>
                              <span className="hidden truncate text-[13px] text-graphite-3 sm:inline">{r.club_name}</span>
                            </div>
                            <div className="mt-0.5 text-[13px] tabular text-graphite-2">
                              <span className="sm:hidden">{r.club_name}, </span>{format(new Date(r.start_time), "EEE d MMM")}, {t(r.start_time)} to {t(r.end_time)}, {r.space_name || spaceName(r.space_id)}
                            </div>
                            {hit && (
                              <div className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-[#B4282D]">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                <span>Clashes with {hit.club_name}, {t(hit.start_time)} to {t(hit.end_time)}</span>
                              </div>
                            )}
                          </div>
                        </button>
                        <div className="flex gap-2 pl-10 sm:shrink-0 sm:pl-0">
                          <button disabled={acting === r.id} onClick={() => { setDecline(r); setNote("") }} className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-[13px] font-medium text-graphite hover:border-[#D5D7DF] hover:bg-paper">
                            <X className="h-3.5 w-3.5 text-graphite-3" />Decline
                          </button>
                          <button disabled={acting === r.id || !!hit} title={hit ? "Room already booked at that time" : undefined} onClick={() => setStatus(r, "approved")} className="flex h-8 items-center gap-1.5 rounded-md bg-[#1B1464] px-3 text-[13px] font-medium text-white hover:bg-[#241b7a] disabled:cursor-not-allowed disabled:bg-[#C9CAD6]">
                            <Check className="h-3.5 w-3.5" />Approve
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            {queue.length > 6 && <Link href="/admin/all-reservations" className="mt-3 inline-block text-[13px] font-medium text-graphite-2 hover:text-graphite">{queue.length - 6} more in All requests</Link>}
          </section>

          <aside className="grid gap-8">
            <section>
              <h3 className="mb-2 text-[14px] font-semibold text-graphite">This mandate</h3>
              <dl className="border-t border-line text-[13.5px]">
                {[
                  ["Approved bookings", approved.length],
                  ["Approval rate", `${approvalRate}%`],
                  ["Active clubs", activeClubs],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex items-center justify-between border-b border-line py-2.5">
                    <dt className="text-graphite-2">{k}</dt>
                    <dd className="font-medium tabular text-graphite">{loading ? "…" : v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-[14px] font-semibold text-graphite">Most room time</h3>
                <span className="text-[12.5px] text-graphite-3">hours approved</span>
              </div>
              <ul className="border-t border-line">
                {ranking.map((r) => (
                  <li key={r.id} className="border-b border-line py-2.5">
                    <div className="flex items-center gap-2.5 text-[13.5px]">
                      <ClubMark id={r.id} name={r.name} size={18} />
                      <span className="flex-1 truncate text-graphite">{r.name}</span>
                      <span className="tabular text-graphite-2">{Math.round(r.h)}</span>
                    </div>
                    <div className="ml-[28px] mt-1.5 h-[3px] rounded-full bg-paper"><div className="h-full rounded-full" style={{ width: `${(r.h / maxH) * 100}%`, background: clubColor(r.id).bg }} /></div>
                  </li>
                ))}
                {!ranking.length && !loading && <li className="py-3 text-[13px] text-graphite-2">No approved bookings in this period yet.</li>}
              </ul>
            </section>
          </aside>
        </div>

        {/* Board */}
        <section className="mt-10">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-[14px] font-semibold text-graphite">Rooms {isSameDay(day, now) ? "today" : format(day, "EEEE d MMM")}</h3>
              <p className="mt-0.5 text-[13px] text-graphite-2">Hatched blocks are waiting for your answer. Select one to see it.</p>
            </div>
            <div className="flex items-center rounded-md border border-line bg-white">
              <button aria-label="Previous day" onClick={() => setDay((d) => addDays(d, -1))} className="flex h-8 w-8 items-center justify-center text-graphite-2 hover:text-graphite"><ChevronLeft className="h-4 w-4" /></button>
              <button onClick={() => setDay(startOfDay(now))} className={cn("h-8 border-x border-line px-3 text-[13px]", isSameDay(day, now) ? "font-medium text-graphite" : "text-graphite-2 hover:text-graphite")}>Today</button>
              <button aria-label="Next day" onClick={() => setDay((d) => addDays(d, 1))} className="flex h-8 w-8 items-center justify-center text-graphite-2 hover:text-graphite"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-[10px] border border-line">
            <div className="min-w-[760px] px-4 pb-1 pt-3">
              <RoomsBoard spaces={spaces} bookings={reservations} day={day} now={now} selectedId={peek?.id} onSelect={(b) => setPeek(b as Reservation)} />
            </div>
          </div>
        </section>
      </div>

      {/* Peek */}
      <Dialog open={!!peek} onOpenChange={(o) => !o && setPeek(null)}>
        <DialogContent className="max-w-md rounded-xl">
          {peek && (
            <>
              <DialogHeader>
                <div className="mb-2 flex items-center gap-3"><ClubMark id={peek.club_id} name={peek.club_name} size={22} /><StatusPill status={peek.status} /></div>
                <DialogTitle className="text-[18px] font-semibold leading-tight tracking-[-0.015em]">{peek.title}</DialogTitle>
                <DialogDescription>{peek.club_name} · {format(new Date(peek.start_time), "EEEE d MMMM")} · {t(peek.start_time)} to {t(peek.end_time)} · {peek.space_name || spaceName(peek.space_id)}</DialogDescription>
              </DialogHeader>
              {peek.description && <p className="text-[14px] text-muted-foreground">{peek.description}</p>}
              {peek.status === "pending" && (
                <DialogFooter className="gap-2 sm:gap-2">
                  <Button variant="outline" className="rounded-md" onClick={() => { setDecline(peek); setPeek(null) }}>Decline</Button>
                  <Button className="rounded-md bg-[#1B1464] hover:bg-[#241b7a]" disabled={!!clash(peek)} onClick={() => { setStatus(peek, "approved"); setPeek(null) }}>Approve</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Decline with a note */}
      <Dialog open={!!decline} onOpenChange={(o) => !o && setDecline(null)}>
        <DialogContent className="max-w-md rounded-xl">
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
