"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { addDays, format, isSameDay, startOfWeek } from "date-fns"
import { ArrowDown, Bell, CalendarRange, Check, Clock, Home, Inbox, MapPin, MessageSquare, Settings, Users, X } from "lucide-react"
import { AdeLogo, ClubMark, StatusPill } from "@/components/ade/brand"
import { RoomsBoard, type BoardBooking } from "@/components/ade/rooms-board"
import { cn } from "@/lib/utils"

/* Every club, room and booking on this page is a made-up example. */

const CLUBS = [
  ["c1", "Robotics Club"], ["c2", "Code Lab"], ["c3", "Photo Club"], ["c4", "Music Society"], ["c5", "Debate Union"],
  ["c6", "Theatre Troupe"], ["c7", "Chess Circle"], ["c8", "Astronomy Club"], ["c9", "Green Campus"], ["c10", "Startup Hub"],
] as const

const ROOMS = [
  { id: "s1", name: "Amphitheatre A", capacity: 220 },
  { id: "s2", name: "Multipurpose Hall", capacity: 150 },
  { id: "s3", name: "Lab 3", capacity: 36 },
  { id: "s4", name: "Music Studio", capacity: 18 },
  { id: "s5", name: "Seminar Room 2", capacity: 40 },
  { id: "s6", name: "Outdoor Court", capacity: 300 },
]
type Row = [string, string, string, string, "a" | "p", number, number]
const WEEK: Row[][] = [
  [["s1", "c10", "Startup Hub", "Founder talk", "a", 10, 12], ["s2", "c1", "Robotics Club", "Robot sumo heats", "a", 17, 20], ["s3", "c2", "Code Lab", "Intro to Git", "a", 15, 17], ["s4", "c4", "Music Society", "Drum clinic", "a", 9, 11], ["s5", "c5", "Debate Union", "Weekly motion", "a", 16, 18], ["s6", "c8", "Astronomy Club", "Telescope night", "p", 20, 22]],
  [["s1", "c6", "Theatre Troupe", "Blocking rehearsal", "a", 14, 17], ["s3", "c1", "Robotics Club", "Rover build night", "a", 18, 22], ["s4", "c4", "Music Society", "House band", "a", 19, 21], ["s5", "c3", "Photo Club", "Portfolio review", "p", 12, 14], ["s2", "c7", "Chess Circle", "Rated ladder", "a", 16, 19]],
  [["s1", "c2", "Code Lab", "Hack night", "a", 18, 22], ["s2", "c9", "Green Campus", "Swap market", "a", 11, 15], ["s5", "c10", "Startup Hub", "Office hours", "a", 14, 16], ["s6", "c1", "Robotics Club", "Field test", "p", 16, 18]],
  [["s1", "c5", "Debate Union", "Inter-school round", "a", 15, 19], ["s2", "c4", "Music Society", "Open mic", "p", 19, 21], ["s3", "c2", "Code Lab", "Mentoring", "a", 10, 12], ["s4", "c4", "Music Society", "Open jam", "a", 20, 22], ["s5", "c3", "Photo Club", "Darkroom talk", "a", 17, 18.5]],
  [["s1", "c10", "Startup Hub", "Demo day", "a", 9, 13], ["s2", "c6", "Theatre Troupe", "Dress rehearsal", "a", 16, 21], ["s6", "c8", "Astronomy Club", "Meteor watch", "a", 21, 22]],
]
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]

function weekBookings(dayIndex: number, base: Date): BoardBooking[] {
  const at = (h: number) => { const x = new Date(base); x.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return x.toISOString() }
  return WEEK[dayIndex].map(([space, club, name, title, st, a, z], i) => ({
    id: `${dayIndex}-${i}`, space_id: space, club_id: club, club_name: name, title, start_time: at(a), end_time: at(z), status: st === "p" ? "pending" : "approved",
  }))
}


const hm = (iso: string) => format(new Date(iso), "HH:mm")

/* ---------- the product, live: the student office's board ---------- */
function BoardDemo() {
  const [base, setBase] = useState<Date | null>(null)
  const [dayIndex, setDayIndex] = useState(0)
  const [status, setStatus] = useState<Record<string, string>>({})
  const [selectedId, setSelectedId] = useState<string | null>("0-5")

  useEffect(() => {
    const mon = startOfWeek(new Date(), { weekStartsOn: 1 })
    setBase(mon)
    const today = (new Date().getDay() + 6) % 7
    if (today < 5) setDayIndex(today)
  }, [])

  const day = base ? addDays(base, dayIndex) : null
  const bookings = useMemo(
    () => (day ? weekBookings(dayIndex, day).map((b) => ({ ...b, status: status[b.id] || b.status })) : []),
    [day, dayIndex, status], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const waiting = WEEK.reduce((n, d, i) => n + d.filter((r, j) => r[4] === "p" && !status[`${i}-${j}`]).length, 0)
  const sel = bookings.find((b) => b.id === selectedId) || null
  const room = (id: string) => ROOMS.find((r) => r.id === id)
  const pickDay = (i: number) => {
    setDayIndex(i)
    const firstWaiting = WEEK[i].findIndex((r, j) => r[4] === "p" && !status[`${i}-${j}`])
    setSelectedId(`${i}-${firstWaiting >= 0 ? firstWaiting : 0}`)
  }
  const free = sel ? ROOMS.filter((r) => r.id !== sel.space_id && !bookings.some((b) => b.space_id === r.id && b.status !== "rejected" && new Date(b.start_time) < new Date(sel.end_time) && new Date(b.end_time) > new Date(sel.start_time))) : []
  const now = new Date()

  const nav: [typeof Home, string, number | null, boolean][] = [
    [Home, "Home", null, false],
    [Inbox, "Requests", waiting, false],
    [CalendarRange, "Campus board", null, true],
    [Users, "Clubs", null, false],
    [MapPin, "Rooms", null, false],
    [MessageSquare, "Messages", null, false],
    [Bell, "Notifications", null, false],
    [Settings, "Settings", null, false],
  ]

  return (
    <div className="overflow-hidden rounded-[12px] bg-paper shadow-[0_0_0_1px_#E1E2E8,0_2px_4px_rgba(14,15,27,.04),0_32px_64px_-24px_rgba(27,20,100,.22)]">
      {/* window bar */}
      <div className="flex h-9 items-center gap-1.5 border-b border-line bg-paper px-3.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#E0E1E7]" /><span className="h-2.5 w-2.5 rounded-full bg-[#E0E1E7]" /><span className="h-2.5 w-2.5 rounded-full bg-[#E0E1E7]" />
        <span className="mx-auto text-[11.5px] font-medium text-graphite-3">ADE Clubs</span>
      </div>
      <div className="flex">
        {/* sidebar, the same one the student office signs in to */}
        <div className="hidden w-[200px] shrink-0 flex-col px-2.5 py-2 lg:flex">
          <div className="flex h-9 items-center gap-2 pl-1.5">
            <AdeLogo className="h-[18px]" /><span className="h-3.5 w-px bg-line" /><span className="text-[12px] font-medium text-graphite">Student office</span>
          </div>
          <nav className="mt-3 flex flex-col gap-0.5" aria-label="Demo navigation">
            {nav.map(([Icon, label, n, on], k) => (
              <div key={label}>
                {k === 6 && <div className="mx-2 my-2.5 h-px bg-line" />}
                <div className={cn("flex h-7 items-center gap-2 rounded-md px-2 text-[12.5px]", on ? "bg-white font-medium text-graphite shadow-[0_0_0_1px_#E4E5EB,0_1px_2px_rgba(14,15,27,.05)]" : "text-graphite-2")}>
                  <Icon className={cn("h-3.5 w-3.5", on ? "text-[#1B1464]" : "text-graphite-3")} strokeWidth={on ? 2 : 1.8} />
                  <span className="flex-1">{label}</span>
                  {n ? <span className="min-w-[16px] rounded-[4px] bg-[#FF6B00] px-1 text-center text-[10.5px] font-semibold leading-[16px] text-white tabular">{n}</span> : null}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-auto flex items-center gap-2 rounded-lg bg-white p-1.5 shadow-[0_0_0_1px_#E7E8ED]">
            <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#1B1464] text-[9.5px] font-semibold text-white">SO</span>
            <div className="min-w-0 leading-tight"><div className="truncate text-[12px] font-medium">Student Office</div><div className="text-[11px] text-graphite-3">ADE, ENSA Tétouan</div></div>
          </div>
        </div>
        {/* main sheet */}
        <div className="min-w-0 flex-1 bg-white lg:my-2 lg:mr-2 lg:rounded-[8px] lg:shadow-[0_0_0_1px_#E7E8ED]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div>
              <div className="text-[14px] font-semibold tracking-[-0.01em] text-graphite">Campus board</div>
              <div className="text-[12px] text-graphite-3">{day ? `Week of ${format(base!, "d MMMM")}` : "This week"}</div>
            </div>
            <div className="flex rounded-md border border-line bg-paper p-0.5" role="tablist" aria-label="Day">
              {WEEKDAYS.map((d, i) => (
                <button key={d} role="tab" aria-selected={i === dayIndex} onClick={() => pickDay(i)}
                  className={cn("h-7 rounded-[4px] px-2.5 text-[12.5px] tabular sm:px-3", i === dayIndex ? "bg-white font-medium text-graphite shadow-[0_0_0_1px_#E7E8ED]" : "text-graphite-2 hover:text-graphite")}>
                  {d}{base ? <span className="ml-1 hidden text-graphite-3 sm:inline">{format(addDays(base, i), "d")}</span> : null}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col xl:flex-row">
            <div className="min-w-0 flex-1 overflow-x-auto px-3 pb-2 pt-3 sm:px-5">
              <div className="min-w-[640px]">
                {day && <RoomsBoard spaces={ROOMS} bookings={bookings} day={day} now={isSameDay(now, day) ? now : undefined} selectedId={selectedId} labelWidth={156} onSelect={(b) => setSelectedId(b.id)} />}
              </div>
              <div className="flex items-center gap-4 pb-1 pt-3 text-[11.5px] text-graphite-3">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-[3px] border border-[#3B49DF]/20 bg-[#3B49DF]/10" />Approved</span>
                <span className="flex items-center gap-1.5"><span className="ade-hatch h-2.5 w-4 rounded-[3px] border border-[#3B49DF]/40 text-[#3B49DF]/30" />Waiting for the office</span>
              </div>
            </div>
            {/* detail panel */}
            <div className="border-t border-line p-4 sm:p-5 xl:w-[260px] xl:shrink-0 xl:border-l xl:border-t-0">
              {sel ? (
                <motion.div key={sel.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                  <div className="flex items-center gap-2">
                    <ClubMark id={sel.club_id} name={sel.club_name} size={20} />
                    <span className="truncate text-[12.5px] text-graphite-2">{sel.club_name}</span>
                    <StatusPill status={sel.status} className="ml-auto" />
                  </div>
                  <h3 className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-graphite">{sel.title}</h3>
                  <dl className="mt-3 space-y-1.5 text-[12.5px]">
                    <div className="flex items-center gap-2 text-graphite-2"><Clock className="h-3.5 w-3.5 text-graphite-3" /><span className="tabular">{format(new Date(sel.start_time), "EEE d MMM")}, {hm(sel.start_time)} to {hm(sel.end_time)}</span></div>
                    <div className="flex items-center gap-2 text-graphite-2"><MapPin className="h-3.5 w-3.5 text-graphite-3" />{room(sel.space_id)?.name}, {room(sel.space_id)?.capacity} seats</div>
                  </dl>
                  {sel.status === "pending" ? (
                    <>
                      <p className="mt-4 rounded-md bg-paper px-3 py-2 text-[12px] leading-relaxed text-graphite-2">
                        {room(sel.space_id)?.name} is free at that time.{free.length ? ` ${free[0].name} is free too.` : ""}
                      </p>
                      <div className="mt-4 flex gap-2">
                        <button onClick={() => setStatus((p) => ({ ...p, [sel.id]: "rejected" }))} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-line text-[12.5px] font-medium text-graphite hover:bg-paper"><X className="h-3.5 w-3.5 text-graphite-3" />Decline</button>
                        <button onClick={() => setStatus((p) => ({ ...p, [sel.id]: "approved" }))} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#1B1464] text-[12.5px] font-medium text-white hover:bg-[#241b7a]"><Check className="h-3.5 w-3.5" />Approve</button>
                      </div>
                    </>
                  ) : (
                    <p className="mt-4 text-[12px] leading-relaxed text-graphite-3">
                      {sel.status === "approved" ? `On the board for every club. ${sel.club_name} got a notification.` : `Declined. ${sel.club_name} sees your note with the answer.`}
                    </p>
                  )}
                </motion.div>
              ) : (
                <p className="text-[12.5px] text-graphite-3">Select a booking to see it.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const FOR_CLUBS: [string, string][] = [
  ["Ask for a room in a minute", "Pick the room, the day and the hours. The office has your request straight away."],
  ["Know where every request stands", "Each one reads Waiting, Approved or Declined, with the office's note when the answer is no."],
  ["See what's free before you ask", "The board shows every room and every club, so you never ask for a slot that's taken."],
]
const FOR_OFFICE: [string, string][] = [
  ["Answer from one list", "Approve or decline each request, and add a note the club reads with your answer."],
  ["Clashes are caught for you", "A request for a room that's already booked is flagged, and it can't be approved by mistake."],
  ["See the whole mandate", "Which clubs used which rooms, and for how many hours, without a spreadsheet."],
]

export default function Landing() {
  const reduce = useReducedMotion()
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] } })

  return (
    <div className="min-h-screen bg-white text-graphite">
      <header className="sticky top-0 z-40 border-b border-transparent bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="ADE Clubs home">
            <AdeLogo className="h-7" />
            <span className="text-[14px] font-semibold tracking-[-0.01em]">Clubs</span>
          </Link>
          <nav className="flex items-center gap-1">
            <a href="#board" className="hidden h-8 items-center rounded-md px-3 text-[13.5px] text-graphite-2 hover:text-graphite sm:flex">Board</a>
            <a href="#how" className="hidden h-8 items-center rounded-md px-3 text-[13.5px] text-graphite-2 hover:text-graphite sm:flex">How it works</a>
            <Link href="/login" className="ml-2 flex h-8 items-center rounded-md bg-[#1B1464] px-3.5 text-[13.5px] font-medium text-white hover:bg-[#241b7a]">Sign in</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-[1160px] px-5 pt-14 sm:px-8 sm:pt-24">
          <motion.h1 {...rise(0.02)} className="max-w-[860px] text-[40px] font-semibold leading-[1.04] tracking-[-0.04em] sm:text-[64px]">
            Every club room on campus, booked from one board.
          </motion.h1>
          <motion.p {...rise(0.12)} className="mt-5 max-w-[560px] text-[16.5px] leading-relaxed text-graphite-2 sm:text-[18px]">
            For the clubs of ENSA Tétouan. A club asks for a room and a time, the student office answers in one click, and the booking shows up for everyone. No more two clubs at the same amphitheatre door.
          </motion.p>
          <motion.div {...rise(0.18)} className="mt-8 flex flex-wrap items-center gap-2.5">
            <Link href="/login" className="flex h-10 items-center rounded-md bg-[#1B1464] px-4 text-[14px] font-medium text-white shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_1px_2px_rgba(14,15,27,.2)] hover:bg-[#241b7a]">Sign in with your club</Link>
            <a href="#board" className="flex h-10 items-center gap-1.5 rounded-md px-3.5 text-[14px] font-medium text-graphite shadow-[0_0_0_1px_#E1E2E8] hover:bg-paper">Try the board <ArrowDown className="h-3.5 w-3.5 text-graphite-3" /></a>
          </motion.div>

        </section>
        <section className="mx-auto max-w-[1320px] px-3 sm:px-6">
          <motion.div id="board" {...(reduce ? {} : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: 0.28, ease: [0.22, 1, 0.36, 1] } })} className="mt-14 scroll-mt-20 sm:mt-16">
            <BoardDemo />
            <p className="mt-3 text-center text-[12.5px] text-graphite-3">This is the real board, with made-up clubs. Pick a day, select a waiting request and answer it.</p>
          </motion.div>
        </section>

        <section id="how" className="mx-auto mt-24 max-w-[1160px] scroll-mt-20 px-5 sm:mt-36 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
            <div>
              <h2 className="max-w-[380px] text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[38px]">Two sides of the same booking.</h2>
              <p className="mt-4 max-w-[380px] text-[15.5px] leading-relaxed text-graphite-2">Clubs and the student office sign in to their own view, and both look at the same board, so nobody works from an old message.</p>
            </div>
            <div className="grid gap-10 sm:grid-cols-2 sm:gap-8">
              {([["For clubs", FOR_CLUBS], ["For the student office", FOR_OFFICE]] as const).map(([title, rows]) => (
                <div key={title}>
                  <h3 className="border-b border-graphite pb-3 text-[14px] font-semibold">{title}</h3>
                  <ul>
                    {rows.map(([lead, body]) => (
                      <li key={lead} className="border-b border-line py-4">
                        <div className="text-[14.5px] font-medium">{lead}</div>
                        <p className="mt-1 text-[14px] leading-relaxed text-graphite-2">{body}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto mt-24 max-w-[1160px] px-5 sm:mt-36 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-6 border-t border-line pt-10 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-[24px] font-semibold tracking-[-0.025em] sm:text-[28px]">Your club already has an account.</h2>
              <p className="mt-1.5 text-[15px] text-graphite-2">Sign in with your club's account to book your next room.</p>
            </div>
            <Link href="/login" className="flex h-10 shrink-0 items-center rounded-md bg-[#1B1464] px-4 text-[14px] font-medium text-white hover:bg-[#241b7a]">Sign in</Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto mt-24 max-w-[1160px] px-5 pb-10 sm:px-8">
        <div className="flex flex-col gap-3 border-t border-line pt-6 text-[12.5px] text-graphite-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><AdeLogo className="h-5 opacity-80" /><span>ADE Clubs, for the student association of ENSA Tétouan</span></div>
          <a href="https://ma.linkedin.com/in/abdellah-raissouni-1419432a8" className="hover:text-graphite">Designed and built by Abdellah Raissouni</a>
        </div>
      </footer>
    </div>
  )
}
