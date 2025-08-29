"use client"

import { useState } from "react"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { getNotifications } from "@/lib/data"
import { formatDate } from "@/lib/utils"

interface NotificationsPopoverProps {
  count: number
}

export function NotificationsPopover({ count }: NotificationsPopoverProps) {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState(getNotifications())

  const markAllAsRead = () => {
    setNotifications(
      notifications.map((notification) => ({
        ...notification,
        read: true,
      })),
    )
  }

  const getNotificationTypeColor = (type: string) => {
    switch (type) {
      case "order":
        return "bg-primary text-primary-foreground"
      case "announcement":
        return "bg-blue-500 text-white"
      case "offer":
        return "bg-green-500 text-white"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative bg-transparent">
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <Badge className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-primary text-primary-foreground">
              {count}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between border-b p-3">
          <h4 className="font-medium">Notifications</h4>
          <Button variant="ghost" size="sm" onClick={markAllAsRead}>
            Mark all as read
          </Button>
        </div>
        <ScrollArea className="h-80">
          <div className="grid gap-1 p-1">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex flex-col gap-1 rounded-md p-3 ${notification.read ? "" : "bg-muted"}`}
              >
                <div className="flex items-center justify-between">
                  <Badge className={`${getNotificationTypeColor(notification.type)}`}>
                    {notification.type.charAt(0).toUpperCase() + notification.type.slice(1)}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(notification.created_at)}</span>
                </div>
                <div className="font-medium">{notification.title}</div>
                <div className="text-sm text-muted-foreground">{notification.message}</div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
