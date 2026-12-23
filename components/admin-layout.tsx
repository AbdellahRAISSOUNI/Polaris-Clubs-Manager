"use client"

import type React from "react"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Home, Inbox, Users, MapPin, PieChart, MessageSquare, Bell, Contact, Settings } from "lucide-react"
import { AppShell, type ShellItem } from "@/components/ade/app-shell"
import { MessagingProvider } from "@/lib/messaging-context"
import { MessageIndicator } from "@/components/messaging/MessageIndicator"
import { useRouter, usePathname } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { getAdminId } from "@/lib/storage"
import { NotificationBell } from "@/components/notification-bell"
import { NotificationsProvider } from "@/lib/notifications-context"

interface AdminLayoutProps {
  children: React.ReactNode
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [isMobile, setIsMobile] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)
  const [adminId, setAdminId] = useState<string | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  const { toast } = useToast()

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])

  useEffect(() => {
    const fetchAdminUser = async () => {
      try {
        const id = getAdminId()
        if (!id) {
          console.error("No admin ID found")
          return
        }
        setAdminId(id)

        const response = await fetch(`/api/users?id=${id}`)
        
        if (!response.ok) {
          console.error("Error fetching admin user:", response.statusText)
          return
        }

        const data = await response.json()
        setAdminUser(data)
      } catch (error) {
        console.error("Error in fetchAdminUser:", error)
      }
    }

    fetchAdminUser()
  }, [])

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true)
      localStorage.removeItem('adminId')
      localStorage.removeItem('isAdmin')
      router.push('/login')
    } catch (error) {
      console.error('Logout error:', error)
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoggingOut(false)
    }
  }

  const items: ShellItem[] = [
    { href: "/admin/dashboard", label: "Today", icon: Home, tab: true },
    { href: "/admin/all-reservations", label: "Requests", icon: Inbox, tab: true },
    { href: "/admin/clubs", label: "Clubs", icon: Users, tab: true },
    { href: "/admin/spaces", label: "Spaces", icon: MapPin, tab: true },
    { href: "/admin/analytics", label: "Analytics", icon: PieChart },
    {
      href: "/admin/messages", label: "Messages", icon: MessageSquare,
      extra: adminId ? (
        <MessagingProvider userId={adminId} userType="admin">
          <MessageIndicator userId={adminId} userType="admin" />
        </MessagingProvider>
      ) : undefined,
    },
    { href: "/admin/notifications", label: "Notifications", icon: Bell },
    { href: "/admin/contact", label: "Club contacts", icon: Contact },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ]

  if (!adminId) {
    return null
  }

  const identity = (
    <div className="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3 lg:bg-white/[0.06] max-lg:bg-paper max-lg:text-ink">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal font-display text-[13px] text-white">
        {(adminUser?.name || "Office").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
      </span>
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold">{adminUser?.name || "Student office"}</div>
        <div className="text-[12px] opacity-60">Approves room bookings</div>
      </div>
    </div>
  )

  return (
    <NotificationsProvider userId={adminId} userType="admin">
      <AppShell
        tone="office"
        items={items}
        identity={identity}
        topRight={<><NotificationBell userType="admin" /><ThemeToggle /></>}
        onLogout={handleLogout}
      >
        <div className="px-4 py-6 sm:px-8 lg:px-10 lg:py-9">{children}</div>
      </AppShell>
    </NotificationsProvider>
  )
}
