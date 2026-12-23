"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { LogOut, MoreHorizontal, Plus } from "lucide-react"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { AdeLogo } from "./brand"

export type ShellItem = { href: string; label: string; short?: string; icon: React.ElementType; extra?: React.ReactNode; tab?: boolean }

/**
 * One frame for both sides of ADE Clubs.
 * Clubs get a light rail, the student office a navy one, so you always know which seat you're in.
 * On phones the rail becomes a bottom tab bar, like an app.
 */
export function AppShell({
  tone,
  items,
  identity,
  topRight,
  action,
  onLogout,
  children,
}: {
  tone: "club" | "office"
  items: ShellItem[]
  identity: React.ReactNode
  topRight?: React.ReactNode
  action?: { label: string; onClick: () => void }
  onLogout: () => void
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [more, setMore] = useState(false)
  const dark = tone === "office"
  const tabs = items.filter((i) => i.tab).slice(0, 4)
  const rest = items.filter((i) => !tabs.includes(i))

  const NavList = ({ onPick }: { onPick?: () => void }) => (
    <nav className="flex flex-col gap-0.5">
      {items.map((it) => {
        const on = pathname === it.href
        const Icon = it.icon
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={onPick}
            className={cn(
              "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium transition-colors",
              dark
                ? on ? "bg-white/[0.09] text-white" : "text-white/60 hover:bg-white/[0.05] hover:text-white"
                : on ? "bg-ink-soft text-ink" : "text-muted-foreground hover:bg-secondary hover:text-ink",
            )}
          >
            {on && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r bg-signal" />}
            <Icon className="h-[17px] w-[17px]" strokeWidth={on ? 2.4 : 2} />
            <span className="flex-1">{it.label}</span>
            {it.extra}
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-paper text-ink lg:flex">
      {/* Desktop rail */}
      <div className={cn("hidden w-[264px] shrink-0 lg:block", dark ? "bg-ink text-white" : "border-r border-border bg-white")}>
      <aside className="sticky top-0 z-30 flex h-screen flex-col px-6 pb-6 pt-7">
        <Link href={items[0]?.href || "/"} className="mb-7 flex items-center gap-2.5">
          <AdeLogo light={dark} className="h-8" />
          <span className={cn("mt-1 text-[11px] font-semibold", dark ? "text-white/50" : "text-muted-foreground")}>
            {dark ? "Student office" : "Clubs"}
          </span>
        </Link>
        <div className="mb-5">{identity}</div>
        {action && (
          <button
            onClick={action.onClick}
            className="mb-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-signal text-[14px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(255,107,0,.6)] transition-transform hover:-translate-y-px active:translate-y-0"
          >
            <Plus className="h-4 w-4" strokeWidth={2.6} />
            {action.label}
          </button>
        )}
        <div className="-mx-3 flex-1 overflow-y-auto px-3">
          <NavList />
        </div>
        {topRight && <div className={cn("mt-4 flex items-center gap-1 border-t pt-4", dark ? "border-white/10" : "border-border")}>{topRight}</div>}
        <button
          onClick={onLogout}
          className={cn(
            "mt-2 flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium",
            dark ? "text-white/50 hover:bg-white/[0.05] hover:text-white" : "text-muted-foreground hover:bg-secondary hover:text-ink",
          )}
        >
          <LogOut className="h-[17px] w-[17px]" />
          Sign out
        </button>
      </aside>
      </div>

      {/* Phone top bar */}
      <header className={cn("sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden", dark ? "bg-ink text-white" : "border-b border-border bg-white/90 backdrop-blur")}>
        <AdeLogo light={dark} className="h-6" />
        <div className="flex items-center gap-1">{topRight}</div>
      </header>


      <main className="min-w-0 flex-1 pb-28 lg:pb-0">{children}</main>

      {/* Phone tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
          {tabs.slice(0, 2).map((t) => <Tab key={t.href} it={t} on={pathname === t.href} />)}
          {action ? (
            <button onClick={action.onClick} aria-label={action.label} className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-signal text-white shadow-[0_10px_22px_-8px_rgba(255,107,0,.75)]">
              <Plus className="h-6 w-6" strokeWidth={2.6} />
            </button>
          ) : null}
          {tabs.slice(2, 4).map((t) => <Tab key={t.href} it={t} on={pathname === t.href} />)}
          <button onClick={() => setMore(true)} className="flex w-16 flex-col items-center gap-1 py-1 text-[10.5px] font-semibold text-muted-foreground">
            <MoreHorizontal className="h-[22px] w-[22px]" />
            More
          </button>
        </div>
      </nav>
      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="rounded-t-3xl px-5 pb-8 pt-6">
          <div className="mb-4">{identity}</div>
          <div className="-mx-3 px-3">
            <nav className="flex flex-col gap-0.5">
              {rest.map((it) => {
                const Icon = it.icon
                return (
                  <Link key={it.href} href={it.href} onClick={() => setMore(false)} className="flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-ink hover:bg-secondary">
                    <Icon className="h-[18px] w-[18px]" /> <span className="flex-1">{it.label}</span>{it.extra}
                  </Link>
                )
              })}
              <button onClick={onLogout} className="flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-[#B4282D] hover:bg-no-soft">
                <LogOut className="h-[18px] w-[18px]" /> Sign out
              </button>
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Tab({ it, on }: { it: ShellItem; on: boolean }) {
  const Icon = it.icon
  return (
    <Link href={it.href} className={cn("relative flex w-16 flex-col items-center gap-1 py-1 text-[10.5px] font-semibold", on ? "text-ink" : "text-muted-foreground")}>
      <Icon className="h-[22px] w-[22px]" strokeWidth={on ? 2.4 : 1.9} />
      {it.short || it.label}
      {on && <span className="absolute -top-1.5 h-[3px] w-6 rounded-full bg-signal" />}
    </Link>
  )
}

/** Page header used on every screen: wide display title, one line under it, actions on the right. */
export function PageHead({ title, sub, children, className }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div>
        <h1 className="font-display text-[28px] leading-[1.05] text-ink sm:text-[38px]">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-[14.5px] text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}
