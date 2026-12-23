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
 * One frame for both sides of ADE Clubs: a quiet sidebar on grey, the page on a white sheet.
 * On phones the sidebar becomes a bottom tab bar.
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
  const tabs = items.filter((i) => i.tab).slice(0, 4)
  const rest = items.filter((i) => !tabs.includes(i))

  return (
    <div className="min-h-screen bg-paper text-graphite lg:flex">
      {/* Desktop sidebar */}
      <div className="hidden w-[240px] shrink-0 lg:block">
        <aside className="sticky top-0 flex h-screen flex-col px-3 pb-3 pt-4">
          <Link href={items[0]?.href || "/"} className="mb-4 flex h-9 items-center gap-2 px-2">
            <AdeLogo className="h-6" />
            <span className="text-[13px] font-medium text-graphite-2">{tone === "office" ? "Student office" : "Clubs"}</span>
          </Link>
          <div className="mb-3">{identity}</div>
          {action && (
            <button
              onClick={action.onClick}
              className="mb-4 flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#1B1464] text-[13px] font-medium text-white shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_1px_2px_rgba(14,15,27,.2)] transition-colors hover:bg-[#241b7a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1464]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
              {action.label}
            </button>
          )}
          <nav className="flex flex-1 flex-col gap-px overflow-y-auto">
            {items.map((it) => {
              const on = pathname === it.href
              const Icon = it.icon
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className={cn(
                    "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13.5px] transition-colors",
                    on ? "bg-white font-medium text-graphite shadow-[0_0_0_1px_#E7E8ED,0_1px_2px_rgba(14,15,27,.04)]" : "text-graphite-2 hover:bg-[#0E0F1B]/[0.04] hover:text-graphite",
                  )}
                >
                  <Icon className={cn("h-4 w-4", on ? "text-graphite" : "text-graphite-3")} strokeWidth={1.8} />
                  <span className="flex-1 truncate">{it.label}</span>
                  {it.extra}
                </Link>
              )
            })}
          </nav>
          <div className="mt-3 flex items-center gap-1 border-t border-line px-1 pt-3">
            {topRight}
            <button onClick={onLogout} className="ml-auto flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] text-graphite-2 hover:bg-[#0E0F1B]/[0.04] hover:text-graphite">
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </aside>
      </div>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <AdeLogo className="h-5" />
          <span className="text-[12.5px] font-medium text-graphite-2">{tone === "office" ? "Student office" : "Clubs"}</span>
        </div>
        <div className="flex items-center gap-1">{topRight}</div>
      </header>

      <main className="min-w-0 flex-1 pb-24 lg:p-2 lg:pb-2 lg:pl-0">
        <div className="min-h-[calc(100vh-16px)] bg-white lg:rounded-[10px] lg:shadow-[0_0_0_1px_#E7E8ED,0_1px_3px_rgba(14,15,27,.04)]">{children}</div>
      </main>

      {/* Phone tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[max(env(safe-area-inset-bottom),6px)] pt-1 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around px-2">
          {tabs.slice(0, 2).map((t) => <Tab key={t.href} it={t} on={pathname === t.href} />)}
          {action ? (
            <button onClick={action.onClick} aria-label={action.label} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1B1464] text-white">
              <Plus className="h-5 w-5" strokeWidth={2.2} />
            </button>
          ) : null}
          {tabs.slice(2, 4).map((t) => <Tab key={t.href} it={t} on={pathname === t.href} />)}
          <button onClick={() => setMore(true)} className="flex w-16 flex-col items-center gap-0.5 py-1 text-[10.5px] font-medium text-graphite-3">
            <MoreHorizontal className="h-5 w-5" strokeWidth={1.8} />
            More
          </button>
        </div>
      </nav>
      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="rounded-t-2xl px-4 pb-8 pt-6">
          <div className="mb-3">{identity}</div>
          <nav className="flex flex-col gap-px">
            {rest.map((it) => {
              const Icon = it.icon
              return (
                <Link key={it.href} href={it.href} onClick={() => setMore(false)} className="flex h-11 items-center gap-3 rounded-md px-2 text-[15px] text-graphite hover:bg-paper">
                  <Icon className="h-[18px] w-[18px] text-graphite-3" strokeWidth={1.8} /> <span className="flex-1">{it.label}</span>{it.extra}
                </Link>
              )
            })}
            <button onClick={onLogout} className="flex h-11 items-center gap-3 rounded-md px-2 text-[15px] text-[#B4282D] hover:bg-paper">
              <LogOut className="h-[18px] w-[18px]" strokeWidth={1.8} /> Sign out
            </button>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Tab({ it, on }: { it: ShellItem; on: boolean }) {
  const Icon = it.icon
  return (
    <Link href={it.href} className={cn("flex w-16 flex-col items-center gap-0.5 py-1 text-[10.5px] font-medium", on ? "text-graphite" : "text-graphite-3")}>
      <Icon className="h-5 w-5" strokeWidth={on ? 2.1 : 1.8} />
      {it.short || it.label}
    </Link>
  )
}

/** Page header: a plain title, one line under it, actions on the right. */
export function PageHead({ title, sub, children, className }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div>
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-graphite sm:text-[24px]">{title}</h1>
        {sub && <p className="mt-1 max-w-xl text-[14px] text-graphite-2">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}
