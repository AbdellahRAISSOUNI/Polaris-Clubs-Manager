"use client"

import React, { useEffect, useState } from 'react'
import { useMessaging } from '@/lib/messaging-context'
import { Badge } from '@/components/ui/badge'

interface MessageIndicatorProps {
  userId: string
  userType: 'admin' | 'club'
}

export function MessageIndicator({ userId, userType }: MessageIndicatorProps) {
  const { messages } = useMessaging()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    // Count unread messages
    const count = messages.filter(msg => 
      msg.recipient_id === userId && 
      msg.recipient_type === userType && 
      !msg.is_read
    ).length
    
    setUnreadCount(count)
  }, [messages, userId, userType])

  if (unreadCount === 0) {
    return null
  }

  return (
    <span className="ml-auto min-w-[18px] rounded-[5px] bg-[#1B1464]/[0.08] px-1 text-center text-[11px] font-semibold leading-[18px] text-[#1B1464] tabular-nums">
      {unreadCount > 99 ? "99+" : unreadCount}
    </span>
  )
} 