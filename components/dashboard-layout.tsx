"use client"

import type React from "react"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown, Home, Menu, Package, Settings, ShoppingBag, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { getNotifications } from "@/lib/data"
import { ModeToggle } from "@/components/mode-toggle"
import { NotificationsPopover } from "@/components/notifications-popover"
import { useAuth } from "./auth-provider"
import { logout } from "@/lib/auth"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const { user, userProfile } = useAuth()
  const [unreadNotifications, setUnreadNotifications] = useState(0)

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error("Error logging out:", error)
    }
  }

  useEffect(() => {
    // Count unread notifications
    const notifications = getNotifications()
    const unreadCount = notifications.filter((n) => !n.read).length
    setUnreadNotifications(unreadCount)
  }, [])

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Orders", href: "/dashboard/orders", icon: Package },
    { name: "Menu", href: "/dashboard/menu", icon: ShoppingBag },
    { name: "Account", href: "/dashboard/account", icon: User },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ]

  return (
    <div className="flex min-h-screen flex-col">
      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-background px-4 md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shrink-0 bg-transparent">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <nav className="grid gap-2 text-lg font-medium">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-muted-foreground hover:text-foreground",
                    pathname === item.href && "bg-accent text-accent-foreground",
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
              <span className="font-bold text-white">RR</span>
            </div>
            <span className="font-bold">Ready Ride</span>
          </Link>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <NotificationsPopover count={unreadNotifications} />
          <ModeToggle />
          <Avatar>
            <AvatarImage src={userProfile?.photo_url || "/placeholder.svg"} alt={userProfile?.display_name || "User"} />
            <AvatarFallback>{userProfile?.display_name?.charAt(0) || "U"}</AvatarFallback>
          </Avatar>
        </div>
      </header>
      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r bg-background md:block">
          <div className="flex h-16 items-center gap-2 border-b px-4">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
                <span className="font-bold text-white">RR</span>
              </div>
              <span className="font-bold">Ready Ride</span>
            </Link>
          </div>
          <nav className="grid gap-1 p-4">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-muted-foreground hover:text-foreground transition-colors",
                  pathname === item.href && "bg-accent text-accent-foreground",
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="flex flex-1 flex-col">
          {/* Desktop header */}
          <header className="sticky top-0 z-30 hidden h-16 items-center gap-4 border-b bg-background px-6 md:flex">
            <h1 className="text-lg font-semibold">
              {navigation.find((item) => item.href === pathname)?.name || "Dashboard"}
            </h1>
            <div className="ml-auto flex items-center gap-4">
              <NotificationsPopover count={unreadNotifications} />
              <ModeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <div className="flex items-center gap-2 cursor-pointer">
                    <Avatar>
                      <AvatarImage
                        src={userProfile?.photo_url || "/placeholder.svg"}
                        alt={userProfile?.display_name || "User"}
                      />
                      <AvatarFallback>{userProfile?.display_name?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="hidden md:block">
                      <div className="text-sm font-medium">{userProfile?.display_name || "User"}</div>
                      <div className="text-xs text-muted-foreground">{userProfile?.email || user?.email}</div>
                    </div>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          {/* Main content */}
          <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  )
}
