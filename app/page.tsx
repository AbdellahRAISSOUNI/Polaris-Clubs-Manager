"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { AlertTriangle, ArrowUpRight, Bell, CalendarDays, Check, Clock3, MapPin, X } from "lucide-react"
import { AdeLogo, clubColor } from "@/components/ade/brand"
import { ClubEmblem } from "@/components/ade/emblem"
import { CampusDay, CampusScene, type CampusBooking } from "@/components/ade/campus"
import { RoomsBoard, type BoardBooking } from "@/components/ade/rooms-board"

/* Every club, room and booking on this page is a made-up example. */

const DAY: CampusBooking[] = [
  { room: "studio", clubId: "c4", club: "Music Society", title: "Drum clinic", start: 9, end: 11 },
  { room: "hall", clubId: "c7", club: "Chess Circle", title: "Blitz tournament", start: 10, end: 13 },
  { room: "seminar", clubId: "c3", club: "Photo Club", title: "Lightroom basics", start: 11, end: 12.5 },
  { room: "amphi", clubId: "c6", club: "Theatre Troupe", title: "Read-through", start: 14, end: 16 },
  { room: "lab", clubId: "c2", club: "Code Lab", title: "Intro to Git", start: 15, end: 17 },
  { room: "seminar", clubId: "c5", club: "Debate Union", title: "Weekly motion", start: 16, end: 18 },
  { room: "hall", clubId: "c1", club: "Robotics Club", title: "Robot sumo heats", start: 17, end: 20 },
  { room: "amphi", clubId: "c10", club: "Startup Hub", title: "Pitch night", start: 18, end: 21 },
  { room: "lab", clubId: "c1", club: "Robotics Club", title: "Rover build night", start: 19, end: 22 },
  { room: "studio", clubId: "c4", club: "Music Society", title: "Open jam", start: 20, end: 22 },
  { room: "court", clubId: "c8", club: "Astronomy Club", title: "Telescope night", start: 20, end: 22 },
]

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

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

const CARD = "rounded-[22px] bg-white p-4 shadow-[0_1px_0_rgba(27,20,100,.06),0_18px_40px_-24px_rgba(27,20,100,.35)] ring-1 ring-ink/[0.06]"

/* ---------- the three moments of a booking, drawn as the real screens ---------- */
function AskCard() {
  const rows: [typeof MapPin, string, string][] = [
    [MapPin, "Room", "Lab 3"],
    [CalendarDays, "Day", "Monday 11 January"],
    [Clock3, "Hours", "19:00 to 22:00"],
  ]
  return (
    <div className={CARD}>
      <div className="flex items-center gap-2.5">
        <ClubEmblem id="c1" name="Robotics Club" size={30} />
        <p className="text-[13px] font-semibold text-ink">New request</p>
      </div>
      <div className="mt-3 space-y-2">
        {rows.map(([Icon, k, v]) => (
          <div key={k} className="flex items-center gap-3 rounded-xl bg-fog px-3 py-2.5">
            <Icon className="h-4 w-4 text-ink/45" />
            <span className="w-12 text-[12px] text-ink/50">{k}</span>
            <span className="text-[13px] font-semibold text-ink">{v}</span>
          </div>
        ))}
        <div className="rounded-xl bg-fog px-3 py-2.5 text-[13px] leading-snug text-ink/70">We need the workbenches and the 3D printer for the rover chassis.</div>
      </div>
      <div className="mt-3 flex h-10 items-center justify-center rounded-xl bg-signal text-[13px] font-semibold text-white">Send request</div>
    </div>
  )
}

function AnswerCard() {
  return (
    <div className={CARD}>
      <p className="text-[13px] font-semibold text-ink">Waiting for the office</p>
      {[
        { id: "c1", name: "Robotics Club", title: "Rover build night", when: "Mon 19:00 to 22:00", room: "Lab 3", clash: false },
        { id: "c2", name: "Code Lab", title: "Hack night", when: "Mon 20:00 to 22:00", room: "Lab 3", clash: true },
      ].map((r) => (
        <div key={r.title} className="mt-3 rounded-2xl border border-ink/[0.07] p-3">
          <div className="flex items-start gap-3">
            <ClubEmblem id={r.id} name={r.name} size={34} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">{r.title}</p>
              <p className="text-[12px] text-ink/55">{r.name}, {r.room}, {r.when}</p>
            </div>
          </div>
          {r.clash && (
            <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-signal-soft px-2.5 py-1.5 text-[12px] font-medium text-[#9A3C00]">
              <AlertTriangle className="h-3.5 w-3.5" /> Lab 3 is already booked then
            </p>
          )}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <span className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-ink/10 text-[12px] font-semibold text-ink"><X className="h-3.5 w-3.5" /> Decline</span>
            <span className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-[12px] font-semibold ${r.clash ? "bg-ink/10 text-ink/40" : "bg-ink text-white"}`}><Check className="h-3.5 w-3.5" /> Approve</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function SeenCard() {
  const c = clubColor("c1")
  const rows: [string, string, string, number, number][] = [
    ["Amphitheatre A", "c10", "Founder talk", 10, 12],
    ["Lab 3", "c1", "Rover build night", 19, 22],
    ["Seminar Room 2", "c5", "Weekly motion", 16, 18],
  ]
  return (
    <div className="relative pb-6">
      <div className={CARD}>
        <p className="text-[13px] font-semibold text-ink">Monday on the board</p>
        <div className="mt-3 space-y-2">
          {rows.map(([room, id, title, a, z]) => {
            const cc = clubColor(id)
            return (
              <div key={room} className="flex items-center gap-3">
                <span className="w-[92px] shrink-0 truncate text-[11px] font-semibold text-ink/70">{room}</span>
                <div className="relative h-8 flex-1 rounded-lg bg-fog">
                  <span className="absolute inset-y-1 flex items-center rounded-md px-2 text-[11px] font-semibold" style={{ left: `${((a - 8) / 14) * 100}%`, width: `${((z - a) / 14) * 100}%`, background: cc.bg, color: cc.ink }}>
                    <span className="truncate">{title}</span>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="absolute bottom-0 left-4 right-4 flex items-center gap-3 rounded-2xl bg-ink px-3.5 py-3 text-white shadow-[0_20px_40px_-18px_rgba(27,20,100,.7)]">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: c.bg }}><Bell className="h-4 w-4" /></span>
        <div className="leading-tight">
          <p className="text-[13px] font-semibold">Rover build night is approved</p>
          <p className="text-[12px] text-white/60">Lab 3 is yours on Monday from 19:00.</p>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const [day, setDay] = useState(0)
  const [base, setBase] = useState<Date | null>(null)
  useEffect(() => {
    const d = new Date()
    const monday = new Date(d)
    monday.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    setBase(monday)
  }, [])
  const dayDate = useMemo(() => { if (!base) return null; const x = new Date(base); x.setDate(base.getDate() + day); return x }, [base, day])
  const board = useMemo(() => (dayDate ? weekBookings(day, dayDate) : []), [day, dayDate])

  return (
    <div className="min-h-screen bg-white text-ink">
      {/* top bar */}
      <header className="absolute inset-x-0 top-0 z-40">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="ADE Clubs home">
            <AdeLogo className="h-8" />
            <span className="hidden h-5 w-px bg-ink/15 sm:block" />
            <span className="hidden text-[14px] font-semibold text-ink/70 sm:block">Clubs</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#how" className="hidden rounded-full px-4 py-2 text-[14px] font-medium text-ink/70 hover:text-ink md:block">How it works</a>
            <a href="#board" className="hidden rounded-full px-4 py-2 text-[14px] font-medium text-ink/70 hover:text-ink md:block">The board</a>
            <Link href="/login" className="ml-1 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition hover:bg-ink-2">Sign in</Link>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative pt-[104px] sm:pt-[120px]">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[46px] leading-[0.95] text-ink sm:text-[72px] lg:text-[92px]"
            >
              Book a room for your club in a minute.
            </motion.h1>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} className="lg:pb-3">
              <p className="max-w-[46ch] text-[17px] leading-relaxed text-ink/65">
                Clubs at ENSA Tétouan ask for rooms here. The ADE student office answers from one list, and everyone can see which rooms are taken, and when.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/login" className="inline-flex h-12 items-center rounded-full bg-signal px-6 text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(255,107,0,.9)] transition hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2">
                  Sign in to your club
                </Link>
                <a href="#how" className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-ink ring-1 ring-ink/15 transition hover:ring-ink/30">See how it works</a>
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 30, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }} className="mt-10 sm:mt-14">
            <CampusDay bookings={DAY} from={16.2} />
            <p className="mt-3 text-[12px] text-ink/45">An example day on campus. Each lit room is a club booking, shown in that club&apos;s colour.</p>
          </motion.div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="relative mt-24 sm:mt-32">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <h2 className="max-w-[16ch] font-display text-[36px] leading-[1] sm:text-[56px]">One request, one answer, one board.</h2>
          </Reveal>
          <div className="mt-12 grid gap-14 md:grid-cols-3 md:gap-8">
            {[
              { n: "1", title: "The club asks", body: "Pick a room, the day and the hours. Add a note for the office if you need anything set up.", card: <AskCard /> },
              { n: "2", title: "The office answers", body: "Requests wait in one list. When two clubs want the same room at the same time, the office sees it before saying yes.", card: <AnswerCard /> },
              { n: "3", title: "Everyone sees it", body: "Approved rooms go on the campus board in the club's colour, and the club gets a notification.", card: <SeenCard /> },
            ].map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08} className="flex flex-col">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-[44px] leading-none text-signal">{s.n}</span>
                  <h3 className="text-[19px] font-semibold text-ink">{s.title}</h3>
                </div>
                <p className="mt-2 max-w-[38ch] text-[15px] leading-relaxed text-ink/60">{s.body}</p>
                <div className="mt-6 flex-1 rounded-[28px] bg-fog p-3 sm:p-4">{s.card}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* the board */}
      <section id="board" className="mt-28 bg-ink py-20 text-white sm:mt-36 sm:py-28">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <Reveal>
              <h2 className="max-w-[14ch] font-display text-[36px] leading-[1] sm:text-[56px]">The whole week on one board.</h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="max-w-[40ch] text-[15px] leading-relaxed text-white/65">Rooms down the side, hours across. Solid blocks are approved. Striped blocks are still waiting for the office. Pick a day to try it.</p>
            </Reveal>
          </div>
          <Reveal delay={0.12} className="mt-10">
            <div className="rounded-[28px] bg-white p-3 text-ink sm:p-5">
              <div className="flex gap-1.5 overflow-x-auto pb-3 [scrollbar-width:none]" role="tablist" aria-label="Day">
                {WEEKDAYS.map((d, i) => (
                  <button
                    key={d}
                    role="tab"
                    aria-selected={day === i}
                    onClick={() => setDay(i)}
                    className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${day === i ? "bg-ink text-white" : "bg-fog text-ink/70 hover:text-ink"}`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="hidden md:block">{dayDate && <RoomsBoard spaces={ROOMS} bookings={board} day={dayDate} />}</div>
              <div className="md:hidden">{dayDate && <RoomsBoard spaces={ROOMS} bookings={board} day={dayDate} compact />}</div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* club identity */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <Reveal>
              <h2 className="max-w-[14ch] font-display text-[36px] leading-[1] sm:text-[56px]">Every club gets its own patch.</h2>
              <p className="mt-5 max-w-[42ch] text-[15px] leading-relaxed text-ink/60">A colour and a badge follow each club everywhere: on the board, in the office&apos;s list and on the campus view. You can tell who has a room before you read a word. These are example clubs.</p>
            </Reveal>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {CLUBS.map(([id, name], i) => (
                <Reveal key={id} delay={(i % 5) * 0.05}>
                  <div className="flex flex-col items-center gap-3 rounded-[24px] px-2 py-5 text-center" style={{ background: clubColor(id).soft }}>
                    <ClubEmblem id={id} name={name} size={60} />
                    <span className="text-[13px] font-semibold leading-tight text-ink">{name}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* closing */}
      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="relative overflow-hidden rounded-[32px] bg-ink">
          <div className="absolute inset-0">
            <CampusScene t={20.6} bookings={DAY} className="h-full w-full" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/60 to-transparent" />
          <div className="relative mx-auto flex min-h-[540px] max-w-[1280px] flex-col items-start px-6 pb-56 pt-16 sm:min-h-[620px] sm:px-10 sm:pt-24">
            <h2 className="max-w-[15ch] font-display text-[40px] leading-[1] text-white sm:text-[64px]">Your club&apos;s account is ready.</h2>
            <p className="mt-5 max-w-[44ch] text-[16px] leading-relaxed text-white/70">The student office sets up an account for every club. Sign in with the email it sent you, and book your first room.</p>
            <Link href="/login" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-signal px-6 text-[15px] font-semibold text-white transition hover:-translate-y-px">
              Sign in to your club <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <footer className="mx-auto flex max-w-[1280px] flex-col gap-3 px-3 py-8 text-[13px] text-ink/55 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3"><AdeLogo className="h-6" /><span>ADE, ENSA Tétouan</span></div>
          <p>
            Designed and built by{" "}
            <a href="https://ma.linkedin.com/in/abdellah-raissouni-1419432a8" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:text-signal">Abdellah Raissouni</a>
          </p>
        </footer>
      </section>
    </div>
  )
}
