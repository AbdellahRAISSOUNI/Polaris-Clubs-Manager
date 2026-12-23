"use client"

import {
  Bot, Telescope, Music2, Mic2, Camera, Code2, Drama, Rocket, Trophy, Palette, BookOpen, HeartHandshake, Leaf, Gamepad2, Star, Crown,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { clubColor } from "./brand"

/** A scalloped edge, like an embroidered club patch. Built once. */
function scallopPath(cx: number, cy: number, r: number, waves: number, depth: number) {
  const pts: string[] = []
  const steps = waves * 12
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const rr = r - depth / 2 + (depth / 2) * Math.cos(waves * t)
    pts.push(`${(cx + rr * Math.cos(t)).toFixed(2)},${(cy + rr * Math.sin(t)).toFixed(2)}`)
  }
  return `M${pts.join("L")}Z`
}
export const EMBLEM_OUTLINE = scallopPath(50, 50, 49, 14, 5)
const OUTER = EMBLEM_OUTLINE

const RULES: [RegExp, LucideIcon][] = [
  [/robot|engineer|mechatron/i, Bot],
  [/astro|space|star/i, Telescope],
  [/music|band|choir/i, Music2],
  [/debate|speak|model un|mun/i, Mic2],
  [/photo|film|cine|media/i, Camera],
  [/code|dev|program|hack|it\b|info/i, Code2],
  [/theat|drama|stage/i, Drama],
  [/startup|entrepren|business|enactus/i, Rocket],
  [/sport|foot|basket|run/i, Trophy],
  [/art|design|draw/i, Palette],
  [/read|book|lit/i, BookOpen],
  [/volunt|social|charity|aid/i, HeartHandshake],
  [/green|eco|environ/i, Leaf],
  [/game|esport/i, Gamepad2],
  [/chess/i, Crown],
]

export function emblemIcon(name?: string | null): LucideIcon {
  if (name) for (const [re, I] of RULES) if (re.test(name)) return I
  return Star
}

/**
 * A club's emblem: a scalloped patch in the club colour with a stitched ring
 * and an icon for what the club does. Every club gets one, so lists read at a glance.
 */
export function ClubEmblem({
  id, name, size = 40, className, ring = true,
}: { id?: string | null; name?: string | null; size?: number; className?: string; ring?: boolean }) {
  const c = clubColor(id)
  const Icon = emblemIcon(name)
  return (
    <span aria-hidden className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-[0_1px_0_rgba(20,17,46,0.12)]">
        <path d={OUTER} fill={c.bg} />
        {ring && <circle cx="50" cy="50" r="35" fill="none" stroke={c.ink} strokeOpacity="0.55" strokeWidth="2.2" strokeDasharray="4 4" />}
      </svg>
      <Icon className="relative" style={{ width: size * 0.42, height: size * 0.42, color: c.ink }} strokeWidth={2.2} />
    </span>
  )
}
