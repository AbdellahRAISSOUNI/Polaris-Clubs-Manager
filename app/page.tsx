"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Bell, CalendarRange, Check, Inbox, MessageSquare, PieChart, Ticket } from "lucide-react"
import { AdeLogo, ClubPatch, StatusPill } from "@/components/ade/brand"
import { RoomsBoard, type BoardBooking } from "@/components/ade/rooms-board"

// Example board for the landing page. Every club and booking here is a made-up example.
const ROOMS = [
  { id: "a", name: "Amphitheatre A", capacity: 220 },
  { id: "b", name: "Multipurpose Hall", capacity: 150 },
  { id: "c", name: "Lab 3", capacity: 36 },
  { id: "d", name: "Music Studio", capacity: 18 },
  { id: "e", name: "Seminar Room 2", capacity: 40 },
]
function example(): BoardBooking[] {
  const d = new Date()
  const at = (h: number, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x.toISOString() }
  const B = (id: string, space: string, club: string, name: string, title: string, a: number, z: number, status = "approved") =>
    ({ id, space_id: space, club_id: club, club_name: name, title, start_time: at(a), end_time: at(z), status })
  return [
    B("1", "a", "c10", "Startup Hub", "Founder talk", 10, 12),
    B("2", "a", "c6", "Theatre Troupe", "Dress rehearsal", 17, 20),
    B("3", "b", "c1", "Robotics Club", "Robot sumo heats", 9, 13),
    B("4", "b", "c4", "Music Society", "Open mic", 19, 21, "pending"),
    B("5", "c", "c1", "Robotics Club", "Rover build night", 16, 19),
    B("6", "c", "c2", "Code Lab", "Git workshop", 11, 13),
    B("7", "d", "c4", "Music Society", "Band rehearsal", 14, 16),
    B("8", "e", "c5", "Debate Union", "Weekly motion", 15, 17, "pending"),
    B("9", "e", "c3", "Photo Club", "Portfolio review", 18, 20),
  ]
}

export default function Landing() {
  const [now, setNow] = useState<Date | null>(null)
  const [board, setBoard] = useState<BoardBooking[]>([])
  useEffect(() => { const n = new Date(); n.setHours(15, 40); setNow(n); setBoard(example()) }, [])

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5"><AdeLogo className="h-8" /><span className="mt-1 hidden text-[12px] font-semibold text-muted-foreground sm:inline">Clubs</span></Link>
          <nav className="hidden items-center gap-7 text-[14px] font-medium text-ink/70 md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#clubs" className="hover:text-ink">For clubs</a>
            <a href="#office" className="hover:text-ink">For the office</a>
          </nav>
          <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-white hover:bg-ink-2">Sign in</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="ade-grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative mx-auto max-w-[1200px] px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:pb-24">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-ink/60">
            <span className="h-2 w-2 rounded-full bg-signal" /> ADE ENSA Tétouan · student clubs
          </p>
          <h1 className="mt-5 max-w-[15ch] font-display text-[44px] leading-[0.95] sm:text-[72px] lg:text-[88px]">
            Every room on campus, on one board.
          </h1>
          <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-[46ch] text-[16.5px] leading-relaxed text-ink/70">
              Clubs ask for a room in a minute. The student office answers from one queue. Everyone sees who has which room, and when.
            </p>
            <div className="flex gap-3">
              <Link href="/login" className="inline-flex h-12 items-center gap-2 rounded-2xl bg-signal px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(255,107,0,.8)] hover:-translate-y-px">
                Sign in to your club <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Live board */}
          <div className="relative mt-12 sm:mt-14">
            <div className="absolute -right-3 -top-6 z-10 hidden w-[260px] rotate-[2deg] rounded-2xl border border-border bg-white p-4 shadow-[0_24px_48px_-24px_rgba(27,20,100,.45)] lg:block">
              <div className="flex items-center gap-2.5"><ClubPatch id="c5" name="Debate Union" size={26} /><div className="text-[13px] font-semibold">Weekly motion</div></div>
              <div className="mt-2 text-[12px] text-muted-foreground">Seminar Room 2 · 15:00 to 17:00</div>
              <div className="mt-3 flex items-center justify-between"><StatusPill status="pending" /><span className="flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[12px] font-semibold text-white"><Check className="h-3.5 w-3.5" />Approve</span></div>
            </div>
            <div className="rounded-[26px] border border-border bg-white p-3 shadow-[0_40px_80px_-40px_rgba(27,20,100,.35)] sm:p-5">
              <div className="mb-4 flex items-center justify-between px-1">
                <div>
                  <div className="text-[15px] font-bold">Rooms today</div>
                  <div className="text-[12.5px] text-muted-foreground">An example day. Striped blocks are waiting for the office.</div>
                </div>
                <div className="hidden items-center gap-4 text-[12px] font-semibold text-muted-foreground sm:flex">
                  <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-[#3B49DF]" />Approved</span>
                  <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded border border-dashed border-ink/40" />Waiting</span>
                </div>
              </div>
              {now && <RoomsBoard className="hidden md:block" spaces={ROOMS} bookings={board} day={now} now={now} />}
              {now && <RoomsBoard className="md:hidden" compact spaces={ROOMS} bookings={board} day={now} now={now} />}
            </div>
          </div>
        </div>
      </section>

      {/* How it works: a real sequence */}
      <section id="how" className="bg-ink text-white">
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 lg:py-24">
          <h2 className="max-w-[18ch] font-display text-[34px] leading-[1] sm:text-[52px]">From request to room in three steps.</h2>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { t: "The club asks", d: "Pick a room, a day and the hours. Add a note the office should read.", icon: Ticket },
              { t: "The office answers", d: "Requests wait in one queue. Clashes show before anyone says yes.", icon: Inbox },
              { t: "It's on the board", d: "The club gets a notification, and the booking appears for every club.", icon: CalendarRange },
            ].map((s, i) => (
              <li key={s.t} className="relative rounded-[22px] bg-white/[0.05] p-6 ring-1 ring-white/10">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[44px] leading-none text-signal tabular">{i + 1}</span>
                  <s.icon className="h-6 w-6 text-white/50" />
                </div>
                <h3 className="mt-6 text-[19px] font-bold">{s.t}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/65">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* For clubs / for the office */}
      <section className="mx-auto grid max-w-[1200px] gap-5 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-24">
        <div id="clubs" className="rounded-[26px] border border-border bg-white p-7 sm:p-9">
          <h2 className="font-display text-[28px] leading-tight sm:text-[34px]">For clubs</h2>
          <p className="mt-2 text-[15px] text-muted-foreground">Everything your board needs to plan the semester.</p>
          <ul className="mt-7 space-y-4">
            {[
              { i: Ticket, t: "Book a room", d: "Amphitheatres, halls, labs and studios, with seats and equipment listed." },
              { i: CalendarRange, t: "See the whole campus", d: "Check what's free before you ask, so fewer requests come back." },
              { i: Bell, t: "Know the answer", d: "Approved or declined, with the office's note when they say no." },
              { i: MessageSquare, t: "Message the office", d: "Ask about a booking without leaving the app." },
            ].map((f) => (
              <li key={f.t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-soft text-ink"><f.i className="h-[18px] w-[18px]" /></span>
                <div><div className="text-[15px] font-semibold">{f.t}</div><div className="text-[14px] text-muted-foreground">{f.d}</div></div>
              </li>
            ))}
          </ul>
        </div>
        <div id="office" className="relative overflow-hidden rounded-[26px] bg-signal p-7 text-white sm:p-9">
          <span className="ade-stripes pointer-events-none absolute -bottom-10 -right-16 h-64 w-80 text-white opacity-[0.12]" />
          <h2 className="relative font-display text-[28px] leading-tight sm:text-[34px]">For the student office</h2>
          <p className="relative mt-2 text-[15px] text-white/80">One place to run every room and every club.</p>
          <ul className="relative mt-7 space-y-4">
            {[
              { i: Inbox, t: "One queue", d: "Approve in a tap, or decline with a note that suggests another time." },
              { i: CalendarRange, t: "Rooms by the hour", d: "A board of every space, so double bookings get caught early." },
              { i: PieChart, t: "Mandate reports", d: "Hours per club, busy rooms and peak times, by mandate or school year." },
              { i: MessageSquare, t: "Talk to clubs", d: "Messages and notifications go straight to each club's account." },
            ].map((f) => (
              <li key={f.t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15"><f.i className="h-[18px] w-[18px]" /></span>
                <div><div className="text-[15px] font-semibold">{f.t}</div><div className="text-[14px] text-white/80">{f.d}</div></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1200px] px-5 pb-20 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[26px] border border-border bg-white p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-display text-[28px] leading-tight sm:text-[36px]">Your club's account is ready.</h2>
            <p className="mt-2 text-[15px] text-muted-foreground">Sign in with the email the student office gave your club.</p>
          </div>
          <Link href="/login" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-ink px-6 text-[15px] font-semibold text-white hover:bg-ink-2">Sign in <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-5 py-8 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3"><AdeLogo className="h-6" /><span>ADE ENSA Tétouan</span></div>
          <a href="https://ma.linkedin.com/in/abdellah-raissouni-1419432a8" target="_blank" rel="noopener noreferrer" className="hover:text-ink">Designed and built by Abdellah Raissouni</a>
        </div>
      </footer>
    </div>
  )
}
