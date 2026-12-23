"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { clubColor } from "./brand"
import { EMBLEM_OUTLINE, emblemIcon, ClubEmblem } from "./emblem"

export type RoomKey = "amphi" | "hall" | "lab" | "studio" | "seminar" | "court"
export type CampusBooking = { room: RoomKey; clubId: string; club: string; title: string; start: number; end: number }

export const ROOM_NAMES: Record<RoomKey, string> = {
  amphi: "Amphitheatre A",
  hall: "Multipurpose Hall",
  lab: "Lab 3",
  studio: "Music Studio",
  seminar: "Seminar Room 2",
  court: "Outdoor Court",
}

const W = 1440
const H = 620
const START = 8
const END = 22

/* ---------- colour helpers ---------- */
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")
const mix = (a: string, b: string, k: number) => {
  const A = hex(a), B = hex(b)
  return toHex(A.map((v, i) => v + (B[i] - v) * Math.min(1, Math.max(0, k))))
}
const ramp = (stops: [number, string][], t: number) => {
  if (t <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i]
      return mix(c0, c1, (t - t0) / (t1 - t0))
    }
  }
  return stops[stops.length - 1][1]
}
const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
export const fmtHour = (t: number) => {
  const h = Math.floor(t), m = Math.round((t - h) * 60)
  return `${String(m === 60 ? h + 1 : h).padStart(2, "0")}:${String(m === 60 ? 0 : m).padStart(2, "0")}`
}

const SKY_TOP: [number, string][] = [[8, "#9DBCFA"], [13, "#86AEFA"], [17, "#9C9FEA"], [18.6, "#4A3B9C"], [20, "#1B1464"], [22, "#0D0933"]]
const SKY_LOW: [number, string][] = [[8, "#E8EFFF"], [13, "#DDE8FF"], [17, "#FFD9BC"], [18.4, "#FF9F61"], [19.6, "#47358F"], [22, "#1B1464"]]
const FAR: [number, string][] = [[8, "#B8C8EE"], [17, "#B9B3E2"], [18.6, "#7A5FA8"], [20, "#2B2178"], [22, "#1A1257"]]
const NEAR: [number, string][] = [[8, "#94A9DD"], [17, "#9C92CF"], [18.6, "#5C4791"], [20, "#231A68"], [22, "#150F49"]]

/* ---------- fixed scenery ---------- */
function seeded(n: number) {
  let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: n }, () => [r() * W, r() * 250, 0.6 + r() * 1.4, r()])
}
const STARS = seeded(70)
const MEDINA = (() => {
  const out: [number, number, number, number][] = []
  let s = 3
  const r = () => ((s = (s * 48271) % 2147483647) / 2147483647)
  // three terraces of white houses stepping down the hill, like the medina above town
  for (let row = 0; row < 3; row++) {
    let x = 1030 + row * 9
    while (x < 1440) {
      const w = 20 + r() * 14
      const h = 15 + r() * 7
      const ridge = x < 1120 ? 236 + (x - 1060) * 0.13 : 244 + (x - 1120) * 0.08
      if (r() > 0.18) out.push([x, ridge + 16 + row * 17 - h + r() * 4, w, h])
      x += w + 1 + r() * 4
    }
  }
  return out.sort((a, b) => a[1] - b[1])
})()

// main block geometry
const COLS = Array.from({ length: 9 }, (_, i) => 400 + i * 68)
const WIN_W = 46
const FLOORS = { f3: 252, f2: 326, f1: 400 }
const OFFICE_LIGHTS = new Set(["f3-1", "f3-7", "f2-8", "f1-6"])

const PIN: Record<RoomKey, [number, number]> = {
  amphi: [215, 300],
  hall: [525, 512],
  studio: [491, 423],
  seminar: [695, 349],
  lab: [1140, 462],
  court: [1360, 580],
}

/* ---------- one emblem pin drawn in SVG ---------- */
function Pin({ b, x, y }: { b: CampusBooking; x: number; y: number }) {
  const c = clubColor(b.clubId)
  const Icon = emblemIcon(b.club)
  const s = 44
  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.4 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      style={{ originX: `${x}px`, originY: `${y}px` }}
    >
      <circle cx={x} cy={y} r={30} fill={c.bg} opacity={0.22}>
        <animate attributeName="r" values="24;36;24" dur="2.4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.35;0;0.35" dur="2.4s" repeatCount="indefinite" />
      </circle>
      <g transform={`translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})`}>
        <path d={EMBLEM_OUTLINE} fill={c.bg} stroke="#fff" strokeWidth="6" />
        <circle cx="50" cy="50" r="34" fill="none" stroke={c.ink} strokeOpacity=".5" strokeWidth="2.5" strokeDasharray="5 5" />
      </g>
      <Icon x={x - 10} y={y - 10} width={20} height={20} color={c.ink} strokeWidth={2.4} />
    </motion.g>
  )
}

/* ---------- the scene ---------- */
export function CampusScene({ t, bookings, className }: { t: number; bookings: CampusBooking[]; className?: string }) {
  const n = smooth(17.4, 20.2, t) // how dark it is
  const dusk = Math.max(0, 1 - Math.abs(t - 18.3) / 1.3)
  const active = bookings.filter((b) => t >= b.start && t < b.end)
  const lit = (room: RoomKey) => active.find((b) => b.room === room)

  const wall = mix("#FBFBFE", "#4C4598", n * 0.85)
  const wallSide = mix("#E6E9F5", "#39327F", n * 0.85)
  const trim = mix("#1B1464", "#110C45", n)
  const glass = mix("#D3DDF5", "#2A2275", n)
  const glassHi = mix("#EEF3FF", "#3A3190", n)
  const ground = mix("#E9ECF6", "#2A2370", n * 0.9)
  const plaza = mix("#DCE1F0", "#231C62", n * 0.9)

  const sunA = Math.PI * (1 - (t - 7) / 12.5)
  const sun = { x: 720 + Math.cos(sunA) * 620, y: 640 - Math.sin(sunA) * 520 }
  const sunOp = 1 - smooth(18.4, 19.3, t)
  const moonOp = smooth(19.4, 20.4, t)

  const win = (x: number, y: number, w: number, h: number, b: CampusBooking | undefined, key: string, warm = false) => {
    if (b) {
      const c = clubColor(b.clubId)
      return (
        <g key={key}>
          <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={8} fill={c.bg} opacity={0.35 + 0.45 * n} filter="url(#ade-glow)" />
          <rect x={x} y={y} width={w} height={h} rx={3} fill={c.bg} />
          <rect x={x} y={y} width={w} height={h * 0.42} rx={3} fill="#fff" opacity={0.22} />
        </g>
      )
    }
    if (warm) {
      return (
        <g key={key}>
          <rect x={x} y={y} width={w} height={h} rx={3} fill={mix("#FFE2A8", "#F2B865", n)} opacity={0.85} />
          <rect x={x} y={y + h * 0.62} width={w} height={h * 0.38} rx={3} fill="#C98A3A" opacity={0.25} />
        </g>
      )
    }
    return (
      <g key={key}>
        <rect x={x} y={y} width={w} height={h} rx={3} fill={glass} />
        <path d={`M${x + w * 0.15} ${y + h} L${x + w * 0.55} ${y} L${x + w * 0.8} ${y} L${x + w * 0.4} ${y + h}Z`} fill={glassHi} opacity={0.7 - n * 0.4} />
      </g>
    )
  }

  const hallB = lit("hall"), studioB = lit("studio"), semB = lit("seminar"), labB = lit("lab"), amphiB = lit("amphi"), courtB = lit("court")
  const officeOn = n > 0.55

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={cn("block h-full w-full", className)} role="img" aria-label={`The campus at ${fmtHour(t)}, with each booked room lit in its club's colour`}>
      <defs>
        <linearGradient id="ade-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ramp(SKY_TOP, t)} />
          <stop offset="0.85" stopColor={ramp(SKY_LOW, t)} />
        </linearGradient>
        <radialGradient id="ade-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={mix("#FFF4D6", "#FFB36B", dusk)} />
          <stop offset="0.55" stopColor={mix("#FFE09A", "#FF8A3D", dusk)} stopOpacity="0.9" />
          <stop offset="1" stopColor={mix("#FFE09A", "#FF8A3D", dusk)} stopOpacity="0" />
        </radialGradient>
        <filter id="ade-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="ade-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0" />
        </filter>
        <linearGradient id="ade-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE3A8" stopOpacity=".55" />
          <stop offset="1" stopColor="#FFE3A8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* sky */}
      <rect width={W} height={H} fill="url(#ade-sky)" />
      <g opacity={n}>
        {STARS.map(([x, y, r, k], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.35 + k * 0.6}>
            {k > 0.8 && <animate attributeName="opacity" values="1;.3;1" dur={`${2 + k * 3}s`} repeatCount="indefinite" />}
          </circle>
        ))}
      </g>
      <g opacity={sunOp}>
        <circle cx={sun.x} cy={sun.y} r={120} fill="url(#ade-sun)" />
        <circle cx={sun.x} cy={sun.y} r={34} fill={mix("#FFF1C9", "#FFA25A", dusk)} />
      </g>
      <g opacity={moonOp} transform="translate(1210 96)">
        <circle r="60" fill="#FFF6E0" opacity=".08" />
        <circle r="26" fill="#FFF3D6" />
        <circle r="26" cx="11" cy="-7" fill={ramp(SKY_TOP, t)} />
      </g>

      {/* the Rif behind Tétouan */}
      <path d="M0 250 C120 200 210 170 300 196 C390 222 450 150 560 140 C660 132 720 196 820 188 C930 178 990 120 1100 128 C1210 136 1290 190 1440 168 L1440 420 L0 420Z" fill={ramp(FAR, t)} />
      <path d="M0 330 C140 300 260 286 380 300 C520 316 600 262 760 270 C900 278 980 236 1120 244 C1260 252 1350 288 1440 270 L1440 460 L0 460Z" fill={ramp(NEAR, t)} />
      {/* white houses on the hill */}
      <g>
        {MEDINA.map(([x, y, w, h], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill={mix("#FFFFFF", "#9C97D6", n * 0.75)} />
            <rect x={x + w - 3} y={y} width={3} height={h} fill={mix("#DCE1F2", "#6D66B5", n * 0.8)} />
            <rect x={x + w * 0.3} y={y + h * 0.4} width={2.5} height={3} fill={n > 0.45 && i % 3 === 0 ? "#FFD27A" : mix("#9AA6CC", "#4A4396", n)} />
          </g>
        ))}
      </g>

      {/* plaza */}
      <rect y={560} width={W} height={H - 560} fill={ground} />
      <path d={`M0 560 H${W} V574 H0Z`} fill={plaza} />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d={`M${i * 64} 574 L${i * 64 - 60} ${H}`} stroke={plaza} strokeWidth="2" />
      ))}

      {/* amphitheatre */}
      <g>
        <path d="M70 560 V330 Q215 250 360 330 V560Z" fill={wall} />
        <path d="M70 330 Q215 250 360 330" fill="none" stroke={trim} strokeWidth="10" strokeLinecap="round" />
        <path d="M300 560 V318 Q336 324 360 330 V560Z" fill={wallSide} />
        {[0, 1, 2, 3, 4].map((i) => win(98 + i * 46, 372, 26, 150, amphiB, `a${i}`))}
        <rect x="70" y="540" width="290" height="20" fill={wallSide} />
      </g>

      {/* main block */}
      <g>
        <rect x="380" y="230" width="630" height="330" fill={wall} />
        <rect x="380" y="230" width="630" height="12" fill={trim} />
        <rect x="380" y="462" width="630" height="6" fill={wallSide} />
        <rect x="990" y="230" width="20" height="330" fill={wallSide} />
        {/* tower and clock */}
        <rect x="660" y="132" width="70" height="100" fill={wall} />
        <rect x="660" y="132" width="70" height="8" fill={trim} />
        <rect x="716" y="140" width="14" height="92" fill={wallSide} />
        <circle cx="695" cy="182" r="22" fill={mix("#FFFFFF", "#FFE6B0", n)} stroke={trim} strokeWidth="4" />
        <line x1="695" y1="182" x2={695 + Math.sin((t % 12) / 12 * Math.PI * 2) * 11} y2={182 - Math.cos((t % 12) / 12 * Math.PI * 2) * 11} stroke={trim} strokeWidth="4" strokeLinecap="round" />
        <line x1="695" y1="182" x2={695 + Math.sin((t % 1) * Math.PI * 2) * 16} y2={182 - Math.cos((t % 1) * Math.PI * 2) * 16} stroke="#FF6B00" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="695" y1="132" x2="695" y2="78" stroke={trim} strokeWidth="3" />
        <path d="M697 80 Q716 76 734 84 Q718 90 697 100Z" fill="#FF6B00" className="ade-flag" />

        {/* floors */}
        {(["f3", "f2", "f1"] as const).map((f) =>
          COLS.map((x, i) => {
            const room = f === "f1" && i <= 2 ? studioB : f === "f2" && i >= 3 && i <= 5 ? semB : undefined
            const warm = !room && officeOn && OFFICE_LIGHTS.has(`${f}-${i}`)
            return win(x, FLOORS[f], WIN_W, 46, room, `${f}${i}`, warm)
          }),
        )}
        {/* arcade */}
        {COLS.map((x, i) => {
          const entrance = i === 4
          const w = entrance ? 56 : WIN_W
          const ax = entrance ? x - 5 : x
          const top = entrance ? 480 : 492
          const d = `M${ax} 560 V${top + w / 2} A${w / 2} ${w / 2} 0 0 1 ${ax + w} ${top + w / 2} V560Z`
          const b = i <= 3 ? hallB : undefined
          const cafe = i >= 5 && t >= 17.5
          if (b) {
            const c = clubColor(b.clubId)
            return (
              <g key={`g${i}`}>
                <path d={d} fill={c.bg} opacity={0.4 + 0.4 * n} filter="url(#ade-glow)" />
                <path d={d} fill={c.bg} />
              </g>
            )
          }
          return <path key={`g${i}`} d={d} fill={entrance ? trim : cafe ? mix("#FFE7B8", "#FFC970", n) : glass} />
        })}
      </g>

      {/* lab block with a sawtooth roof */}
      <g>
        <path d="M1010 560 V340 L1010 290 L1096 340 L1096 290 L1182 340 L1182 290 L1268 340 V560Z" fill={wall} />
        <path d="M1010 290 L1096 340 M1096 290 L1182 340 M1182 290 L1268 340" stroke={trim} strokeWidth="6" />
        {[0, 1, 2].map((i) => <rect key={i} x={1012 + i * 86} y={293} width={6} height={47} fill={labB ? clubColor(labB.clubId).bg : glass} />)}
        <rect x="1010" y="340" width="258" height="8" fill={trim} />
        {[0, 1, 2].map((i) => win(1030 + i * 80, 420, 66, 96, labB, `l${i}`))}
        <rect x="1248" y="340" width="20" height="220" fill={wallSide} />
      </g>

      {/* court, floodlights, palms, lamps */}
      <g>
        <path d={`M1282 ${H} L1306 576 L1426 576 L1446 ${H}Z`} fill={courtB ? mix(clubColor(courtB.clubId).soft, clubColor(courtB.clubId).bg, 0.35 + n * 0.3) : mix("#C9D3EC", "#2C2577", n)} />
        <path d={`M1366 576 V${H}`} stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
        {[1300, 1430].map((x) => (
          <g key={x}>
            {courtB && <path d={`M${x - 10} 430 L${x - 60} ${H} L${x + 50} ${H}Z`} fill="url(#ade-cone)" opacity={0.4 + 0.6 * n} />}
            <line x1={x} y1={430} x2={x} y2={580} stroke={trim} strokeWidth="4" />
            <rect x={x - 12} y={424} width={24} height={9} rx={2} fill={courtB ? "#FFF2CC" : trim} />
          </g>
        ))}
        {[40, 1250].map((x) => (
          <g key={x} transform={`translate(${x} 560)`}>
            <path d="M0 0 C2 -60 -4 -120 6 -170" stroke={mix("#7C6A55", "#2A2160", n)} strokeWidth="9" fill="none" strokeLinecap="round" />
            {[-60, -20, 20, 60, 100, 140].map((a) => (
              <path key={a} d="M6 -170 q30 -18 66 6 q-34 -4 -66 -6Z" fill={mix("#2F8F5B", "#1B3E4A", n)} transform={`rotate(${a} 6 -170)`} />
            ))}
          </g>
        ))}
        {[380, 600, 820, 1000].map((x) => (
          <g key={x}>
            <path d={`M${x - 4} 500 L${x - 46} ${H} L${x + 38} ${H}Z`} fill="url(#ade-cone)" opacity={smooth(17.6, 19, t) * 0.9} />
            <line x1={x} y1={500} x2={x} y2={600} stroke={trim} strokeWidth="3" />
            <circle cx={x} cy={498} r={5} fill={t > 17.6 ? "#FFE3A8" : trim} />
          </g>
        ))}
      </g>

      {/* club pins */}
      <AnimatePresence>
        {active.map((b) => (
          <Pin key={`${b.room}-${b.title}`} b={b} x={PIN[b.room][0]} y={PIN[b.room][1]} />
        ))}
      </AnimatePresence>

      <rect width={W} height={H} filter="url(#ade-grain)" opacity="0.07" style={{ mixBlendMode: "multiply" }} />
    </svg>
  )
}

/* ---------- the scene with its clock, as the landing shows it ---------- */
export function CampusDay({
  bookings, from = 16, loopSeconds = 18, frozenAt, className,
}: { bookings: CampusBooking[]; from?: number; loopSeconds?: number; frozenAt?: number; className?: string }) {
  const [t, setT] = useState(frozenAt ?? from)
  const [playing, setPlaying] = useState(frozenAt === undefined)
  const raf = useRef<number>()
  const last = useRef<number>()
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const forced = typeof window !== "undefined" ? (window as unknown as { __ADE_HERO_AT?: number }).__ADE_HERO_AT : undefined
    if (forced !== undefined) { setT(forced); setPlaying(false); return }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setT(20); setPlaying(false) }
  }, [])

  useEffect(() => {
    if (!playing) { last.current = undefined; return }
    const step = (now: number) => {
      if (last.current !== undefined) {
        const dt = (now - last.current) / 1000
        setT((v) => { const nv = v + (dt * (END - START)) / loopSeconds; return nv >= END + 0.6 ? START : nv })
      }
      last.current = now
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => { if (raf.current) cancelAnimationFrame(raf.current) }
  }, [playing, loopSeconds])

  const shown = Math.min(t, END)
  const active = useMemo(() => bookings.filter((b) => shown >= b.start && shown < b.end), [bookings, shown])

  const seek = (clientX: number) => {
    const el = track.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const k = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    setT(START + k * (END - START))
  }

  return (
    <div className={cn("overflow-hidden rounded-[28px] bg-ink ring-1 ring-ink/10", className)}>
      <div className="relative aspect-[4/3] sm:aspect-[16/8] lg:aspect-[1440/620]">
        <CampusScene t={shown} bookings={bookings} className="absolute inset-0" />
        <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-semibold text-ink shadow-sm backdrop-blur sm:left-6 sm:top-6">
          <span className="tabular">{fmtHour(shown)}</span>
          <span className="h-3 w-px bg-ink/15" />
          <span className="text-ink/60">{active.length === 0 ? "No rooms booked" : `${active.length} ${active.length === 1 ? "room" : "rooms"} in use`}</span>
        </div>
      </div>

      <div className="bg-white px-4 pb-4 pt-3 sm:px-6 sm:pb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2"
            aria-label={playing ? "Pause the day" : "Play the day"}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>
          <div
            ref={track}
            role="slider"
            tabIndex={0}
            aria-label="Time of day"
            aria-valuemin={START}
            aria-valuemax={END}
            aria-valuenow={Math.round(shown * 10) / 10}
            aria-valuetext={fmtHour(shown)}
            onPointerDown={(e) => { setPlaying(false); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); seek(e.clientX) }}
            onPointerMove={(e) => { if (e.buttons) seek(e.clientX) }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { setPlaying(false); setT((v) => Math.min(END, v + 0.25)) }
              if (e.key === "ArrowLeft") { setPlaying(false); setT((v) => Math.max(START, v - 0.25)) }
            }}
            className="relative h-9 flex-1 cursor-pointer touch-none select-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-ink/[0.08]">
              <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${((shown - START) / (END - START)) * 100}%` }} />
            </div>
            {[10, 12, 14, 16, 18, 20].map((h) => (
              <span key={h} className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-white/70" style={{ left: `${((h - START) / (END - START)) * 100}%` }} />
            ))}
            <div className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-signal shadow-[0_2px_8px_rgba(255,107,0,.45)]" style={{ left: `${((shown - START) / (END - START)) * 100}%` }} />
          </div>
          <span className="hidden w-12 text-right text-[13px] font-semibold tabular text-ink sm:block">{fmtHour(shown)}</span>
        </div>

        <div className="mt-3 flex min-h-[52px] gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          <AnimatePresence initial={false} mode="popLayout">
            {active.length === 0 ? (
              <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="self-center text-[13px] text-ink/50">
                Every room is free right now.
              </motion.p>
            ) : (
              active.map((b) => (
                <motion.div
                  layout
                  key={`${b.room}-${b.title}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="flex shrink-0 items-center gap-2.5 rounded-2xl bg-fog py-2 pl-2 pr-3.5"
                >
                  <ClubEmblem id={b.clubId} name={b.club} size={32} />
                  <div className="leading-tight">
                    <p className="text-[13px] font-semibold text-ink">{b.title}</p>
                    <p className="text-[12px] text-ink/55">{ROOM_NAMES[b.room]}, {fmtHour(b.start)} to {fmtHour(b.end)}</p>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
