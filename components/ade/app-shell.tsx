"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { LogOut, MoreHorizontal, PanelLeft, Plus } from "lucide-react"
import { useNotifications } from "@/lib/notifications-context"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { AdeLogo } from "./brand"

export type ShellItem = { href: string; label: string; short?: string; icon: React.ElementType; extra?: React.ReactNode; tab?: boolean; secondary?: boolean }

/** Unread notifications as a quiet count, for the sidebar. */
export function UnreadNotifications() {
  const { unreadCount } = useNotifications()
  if (!unreadCount) return null
  return <NavCount n={unreadCount} tone="signal" />
}

export function NavCount({ n, tone = "ink" }: { n: number; tone?: "ink" | "signal" }) {
  return (
    <span className={cn(
      "ml-auto min-w-[18px] rounded-[5px] px-1 text-center text-[11px] font-semibold leading-[18px] tabular",
      tone === "signal" ? "bg-[#FF6B00] text-white" : "bg-[#1B1464]/[0.08] text-[#1B1464]",
    )}>{n > 99 ? "99+" : n}</span>
  )
}

/**
 * One frame for both sides of ADE Clubs: a quiet sidebar on grey, the page on a white sheet.
 * The sidebar folds to an icon rail on desktop, and becomes a bottom tab bar on phones.
 */
export function AppShell({
  tone,
  items,
  identity,
  account,
  topRight,
  action,
  onLogout,
  children,
}: {
  tone: "club" | "office"
  items: ShellItem[]
  identity: React.ReactNode
  account: { name: string; role: string; mark: React.ReactNode }
  topRight?: React.ReactNode
  action?: { label: string; onClick: () => void }
  onLogout: () => void
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [more, setMore] = useState(false)
  const [folded, setFolded] = useState(false)
  useEffect(() => { setFolded(localStorage.getItem("ade-sidebar") === "folded") }, [])
  const fold = () => setFolded((f) => { localStorage.setItem("ade-sidebar", f ? "open" : "folded"); return !f })

  const tabs = items.filter((i) => i.tab).slice(0, 4)
  const rest = items.filter((i) => !tabs.includes(i))
  const primary = items.filter((i) => !i.secondary)
  const secondary = items.filter((i) => i.secondary)
  const isOn = (href: string) => pathname === href || (href !== items[0]?.href && pathname?.startsWith(href + "/"))

  const NavLink = ({ it }: { it: ShellItem }) => {
    const on = isOn(it.href)
    const Icon = it.icon
    return (
      <Link
        href={it.href}
        title={folded ? it.label : undefined}
        aria-current={on ? "page" : undefined}
        className={cn(
          "group relative flex h-8 items-center rounded-md text-[13.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#1B1464]/40",
          folded ? "w-8 justify-center" : "gap-2.5 px-2",
          on ? "bg-white font-medium text-graphite shadow-[0_0_0_1px_#E4E5EB,0_1px_2px_rgba(14,15,27,.05)]" : "text-graphite-2 hover:bg-[#0E0F1B]/[0.045] hover:text-graphite",
        )}
      >
        <Icon className={cn("h-4 w-4 shrink-0", on ? "text-[#1B1464]" : "text-graphite-3 group-hover:text-graphite-2")} strokeWidth={on ? 2 : 1.8} />
        {!folded && <span className="flex-1 truncate">{it.label}</span>}
        {!folded && it.extra}
      </Link>
    )
  }

  return (
    <div className="min-h-screen bg-paper text-graphite lg:flex">
      {/* Desktop sidebar */}
      <div className={cn("hidden shrink-0 transition-[width] duration-200 ease-out lg:block", folded ? "w-[60px]" : "w-[248px]")}>
        <aside className={cn("sticky top-0 flex h-screen flex-col py-2", folded ? "items-center px-2" : "px-3")}>
          {/* product row, level with the top of the page sheet */}
          <div className={cn("flex h-11 shrink-0 items-center", folded ? "justify-center" : "justify-between pl-2")}>
            {!folded && (
              <Link href={items[0]?.href || "/"} className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#1B1464]/40">
                <AdeLogo className="h-[22px]" />
                <span className="h-4 w-px bg-line" />
                <span className="text-[13px] font-medium text-graphite">{tone === "office" ? "Student office" : "Clubs"}</span>
              </Link>
            )}
            <button onClick={fold} aria-label={folded ? "Open the sidebar" : "Fold the sidebar"} title={folded ? "Open the sidebar" : "Fold the sidebar"}
              className="flex h-8 w-8 items-center justify-center rounded-md text-graphite-3 hover:bg-[#0E0F1B]/[0.045] hover:text-graphite">
              <PanelLeft className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>

          {action && (
            <button
              onClick={action.onClick}
              aria-label={action.label}
              title={folded ? action.label : undefined}
              className={cn(
                "mt-3 flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1B1464] text-[13.5px] font-medium text-white shadow-[0_1px_0_rgba(255,255,255,.14)_inset,0_1px_2px_rgba(14,15,27,.24),0_4px_10px_-4px_rgba(27,20,100,.5)] transition-colors hover:bg-[#241b7a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1464]",
                folded ? "w-9" : "w-full",
              )}
            >
              <Plus className="h-4 w-4" strokeWidth={2.3} />
              {!folded && action.label}
            </button>
          )}

          <nav className={cn("mt-4 flex flex-1 flex-col gap-0.5 overflow-y-auto", folded && "items-center")} aria-label="Main">
            {primary.map((it) => <NavLink key={it.href} it={it} />)}
            {secondary.length > 0 && <div className={cn("my-3 h-px shrink-0 bg-line", folded ? "w-6" : "mx-2")} />}
            {secondary.map((it) => <NavLink key={it.href} it={it} />)}
          </nav>

          {/* who is signed in */}
          <div className={cn("mt-3 flex shrink-0 items-center rounded-lg", folded ? "flex-col gap-1" : "gap-2.5 bg-white p-2 shadow-[0_0_0_1px_#E7E8ED,0_1px_2px_rgba(14,15,27,.04)]")}>
            <span className="shrink-0" title={folded ? account.name : undefined}>{account.mark}</span>
            {!folded && (
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[13px] font-medium text-graphite">{account.name}</div>
                <div className="truncate text-[12px] text-graphite-3">{account.role}</div>
              </div>
            )}
            <button onClick={onLogout} aria-label="Sign out" title="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-graphite-3 hover:bg-[#0E0F1B]/[0.045] hover:text-graphite">
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </aside>
      </div>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <AdeLogo className="h-5" />
          <span className="h-3.5 w-px bg-line" />
          <span className="text-[12.5px] font-medium text-graphite">{tone === "office" ? "Student office" : "Clubs"}</span>
        </div>
        <div className="flex items-center gap-1">{topRight}</div>
      </header>

      <main className="min-w-0 flex-1 pb-24 lg:p-2 lg:pb-2 lg:pl-0">
        <div className="min-h-[calc(100vh-16px)] bg-white lg:rounded-[10px] lg:shadow-[0_0_0_1px_#E7E8ED,0_1px_3px_rgba(14,15,27,.04)]">{children}</div>
      </main>

      {/* Phone tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[max(env(safe-area-inset-bottom),6px)] pt-1 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around px-2">
          {tabs.slice(0, 2).map((t) => <Tab key={t.href} it={t} on={isOn(t.href)} />)}
          {action ? (
            <button onClick={action.onClick} aria-label={action.label} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1B1464] text-white">
              <Plus className="h-5 w-5" strokeWidth={2.2} />
            </button>
          ) : null}
          {tabs.slice(2, 4).map((t) => <Tab key={t.href} it={t} on={isOn(t.href)} />)}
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
