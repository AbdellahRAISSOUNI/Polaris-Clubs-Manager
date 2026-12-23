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
import { ClubPatch, StatusPill, clubColor } from "@/components/ade/brand"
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
  const hello = now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening"

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-10 pt-6 sm:px-8 lg:px-10 lg:pt-9">
      {/* Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">{format(now, "EEEE d MMMM")}</p>
          <h1 className="mt-1 font-display text-[30px] leading-[1.02] sm:text-[42px]">
            {hello},<br className="sm:hidden" /> {clubName || "your club"}
          </h1>
        </div>
        <Select value={scope} onValueChange={(v) => setScope(v as any)}>
          <SelectTrigger className="h-10 w-full rounded-xl border-border bg-white sm:w-[220px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="current">This mandate</SelectItem>
            <SelectItem value="previous">Last mandate</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-no-soft px-4 py-3 text-[14px] text-[#B4282D]">
          {error}
          <Button size="sm" variant="outline" onClick={load}>Try again</Button>
        </div>
      )}

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Next up ticket */}
        <section className="relative overflow-hidden rounded-[22px] bg-ink p-6 text-white sm:p-7">
          <span className="ade-stripes pointer-events-none absolute -right-10 -top-10 h-48 w-72 rotate-6 text-white opacity-[0.06]" />
          {loading ? (
            <div className="h-[178px] animate-pulse rounded-xl bg-white/5" />
          ) : next ? (
            <button className="relative block w-full text-left" onClick={() => setSelected(next)}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-white/60">Next up</span>
                <span className="rounded-full bg-signal px-3 py-1 text-[12px] font-bold">{countdown(next.start_time)}</span>
              </div>
              <h2 className="mt-5 font-display text-[26px] leading-[1.05] sm:text-[32px]">{next.title}</h2>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/80">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-signal" />{format(new Date(next.start_time), "EEE d MMM")} · {t(next.start_time)} to {t(next.end_time)}</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-signal" />{next.space_name || spaceName(next.space_id)}</span>
              </div>
              <div className="mt-6 border-t border-dashed border-white/15 pt-4">
                <StatusPill status={next.status} className="bg-white/10 text-white" />
              </div>
            </button>
          ) : (
            <div className="relative">
              <span className="text-[13px] font-semibold text-white/60">Next up</span>
              <h2 className="mt-5 font-display text-[26px] leading-tight">Nothing booked yet</h2>
              <p className="mt-2 max-w-sm text-[14px] text-white/70">Pick a room and a time, and the student office gets your request right away.</p>
              <button onClick={() => setShowForm(true)} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-signal px-5 text-[14px] font-semibold">
                <Plus className="h-4 w-4" /> Book a space
              </button>
            </div>
          )}
        </section>

        {/* Numbers */}
        <section className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-border lg:rounded-[22px] lg:border lg:border-border lg:bg-white">
          {[
            { n: approvedCount, l: "Approved", s: "bookings in this period" },
            { n: waiting.length, l: "Waiting", s: waiting.length ? "for the student office to answer" : "nothing waiting for the office" },
            { n: hours, l: "Hours booked", s: "of approved room time" },
          ].map((x) => (
            <div key={x.l} className="rounded-2xl border border-border bg-white p-4 lg:flex lg:items-center lg:gap-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-6 lg:py-5">
              <div className="font-display text-[30px] leading-none tabular lg:w-16 lg:text-[38px]">{loading ? "–" : x.n}</div>
              <div className="mt-2 lg:mt-0">
                <div className="text-[13px] font-semibold leading-tight text-ink">{x.l}</div>
                <div className="mt-0.5 hidden text-[12.5px] text-muted-foreground lg:block">{x.s}</div>
              </div>
            </div>
          ))}
        </section>
      </div>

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
                <div className="mb-2 flex items-center gap-3"><ClubPatch id={selected.club_id} name={selected.club_name || clubName} size={28} /><StatusPill status={selected.status} /></div>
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
