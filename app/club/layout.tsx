"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Home, Settings, Bell, MessageSquare, Users, Ticket, CalendarRange } from "lucide-react"
import { AppShell, type ShellItem } from "@/components/ade/app-shell"
import { ClubEmblem } from "@/components/ade/emblem"
import { ReservationForm } from "@/components/reservation-form"
import { toast } from "sonner"
import { clearStorage, getClubId } from "@/lib/storage"
import { NotificationBell } from "@/components/notification-bell"
import { NotificationsProvider } from "@/lib/notifications-context"
import { MessagingProvider } from "@/lib/messaging-context"
import { MessageIndicator } from "@/components/messaging/MessageIndicator"

interface Club {
  id: string
  name: string
  logo: string | null
}


export default function ClubLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [booking, setBooking] = useState(false)
  const [club, setClub] = useState<Club | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [clubId, setClubId] = useState<string | null>(null)

  useEffect(() => {
    const fetchClubData = async () => {
      const id = getClubId()
      if (!id) {
        router.push("/")
        return
      }
      setClubId(id)

      try {
        const response = await fetch(`/api/clubs?id=${id}`)
        if (!response.ok) throw new Error('Failed to fetch club data')
        const data = await response.json()
        setClub(data)
      } catch (error) {
        console.error("Error fetching club data:", error)
        toast.error("Failed to load club data")
      } finally {
        setIsLoading(false)
      }
    }

    fetchClubData()
  }, [router])

  const handleLogout = () => {
    clearStorage()
    toast.success("Logged out successfully")
    router.push("/")
  }

  const items: ShellItem[] = [
    { href: "/club/dashboard", label: "Home", icon: Home, tab: true },
    { href: "/club/reservations", label: "My bookings", short: "Bookings", icon: Ticket, tab: true },
    { href: "/club/all-reservations", label: "Campus board", short: "Board", icon: CalendarRange, tab: true },
    {
      href: "/club/messages", label: "Messages", icon: MessageSquare, tab: true,
      extra: clubId ? (
        <MessagingProvider userId={clubId} userType="club">
          <MessageIndicator userId={clubId} userType="club" />
        </MessagingProvider>
      ) : undefined,
    },
    { href: "/club/notifications", label: "Notifications", icon: Bell },
    { href: "/club/contact", label: "Contact the office", icon: Users },
    { href: "/club/settings", label: "Settings", icon: Settings },
  ]

  if (!clubId) {
    return null
  }

  const identity = (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-paper p-3">
      <ClubEmblem id={clubId} name={club?.name} size={34} />
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold text-ink">{club?.name || "Your club"}</div>
        <div className="text-[12px] text-muted-foreground">Signed in as the club</div>
      </div>
    </div>
  )

  return (
    <NotificationsProvider userId={clubId} userType="club">
      <AppShell
        tone="club"
        items={items}
        identity={identity}
        topRight={<NotificationBell userType="club" />}
        action={{ label: "Book a space", onClick: () => setBooking(true) }}
        onLogout={handleLogout}
      >
        {children}
      </AppShell>
      {booking && <ReservationForm selectedDate={new Date()} onClose={() => setBooking(false)} />}
    </NotificationsProvider>
  )
}
