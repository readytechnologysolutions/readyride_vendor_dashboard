"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { WorkingHoursSettings } from "@/components/working-hours-settings"
import { ChangePasswordDialog } from "@/components/change-password-dialog"
import { logout } from "@/lib/auth"
import {
  getRestaurant,
  updateRestaurantWorkingHours,
  getRestaurantAdminSettings,
  updateNotificationSettings,
  updateRestaurantStatusSettings,
} from "@/lib/data"
import type { Restaurant } from "@/lib/types"
import { useToast } from "@/components/ui/use-toast"

export default function SettingsPage() {
  const { user } = useAuth()
  const { toast } = useToast()

  // Working hours state
  const [restaurantWorkingHours, setRestaurantWorkingHours] = useState<Restaurant["working_hours"] | undefined>(
    undefined,
  )

  // Notification settings state
  const [notificationSettings, setNotificationSettings] = useState({
    order_notifications: true,
    email_notifications: true,
    sound_notifications: true,
  })

  // Restaurant status settings state
  const [restaurantStatusSettings, setRestaurantStatusSettings] = useState({
    restaurant_open: true,
    auto_accept: false,
  })

  const [loadingInitialData, setLoadingInitialData] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [changePasswordDialogOpen, setChangePasswordDialogOpen] = useState(false)

  useEffect(() => {
    const fetchInitialData = async () => {
      if (!user) return

      try {
        // Fetch restaurant working hours
        const restaurantData = await getRestaurant(user.uid)
        if (restaurantData?.working_hours) {
          setRestaurantWorkingHours(restaurantData.working_hours)
        }

        // Fetch admin settings (notification and restaurant status settings)
        const adminSettings = await getRestaurantAdminSettings(user.uid)
        if (adminSettings) {
          if (adminSettings.notification_settings) {
            setNotificationSettings({
              order_notifications: adminSettings.notification_settings.order_notifications ?? true,
              email_notifications: adminSettings.notification_settings.email_notifications ?? true,
              sound_notifications: adminSettings.notification_settings.sound_notifications ?? true,
            })
          }

          if (adminSettings.restaurant_status) {
            setRestaurantStatusSettings({
              restaurant_open: adminSettings.restaurant_status.restaurant_open ?? true,
              auto_accept: adminSettings.restaurant_status.auto_accept ?? false,
            })
          }
        }
      } catch (error) {
        console.error("Error fetching initial restaurant settings:", error)
        toast({
          title: "Error",
          description: "Failed to load restaurant settings.",
          variant: "destructive",
        })
      } finally {
        setLoadingInitialData(false)
      }
    }

    fetchInitialData()
  }, [user, toast])

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error("Error logging out:", error)
    }
  }

  const handleSaveWorkingHours = async (settings: NonNullable<Restaurant["working_hours"]>) => {
    if (!user) return

    setIsSaving(true)
    try {
      await updateRestaurantWorkingHours(user.uid, settings)
      setRestaurantWorkingHours(settings) // Update local state with saved settings
      toast({
        title: "Settings Saved",
        description: "Working hours updated successfully.",
      })
    } catch (error) {
      console.error("Error saving working hours:", error)
      toast({
        title: "Error",
        description: "Failed to save working hours. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleNotificationSettingChange = async (setting: keyof typeof notificationSettings, value: boolean) => {
    if (!user) return

    const newSettings = { ...notificationSettings, [setting]: value }
    setNotificationSettings(newSettings)

    try {
      await updateNotificationSettings(user.uid, newSettings)
      toast({
        title: "Settings Saved",
        description: "Notification preferences updated successfully.",
      })
    } catch (error) {
      console.error("Error saving notification settings:", error)
      // Revert the change on error
      setNotificationSettings(notificationSettings)
      toast({
        title: "Error",
        description: "Failed to save notification settings. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleRestaurantStatusChange = async (setting: keyof typeof restaurantStatusSettings, value: boolean) => {
    if (!user) return

    const newSettings = { ...restaurantStatusSettings, [setting]: value }
    setRestaurantStatusSettings(newSettings)

    try {
      await updateRestaurantStatusSettings(user.uid, newSettings)
      toast({
        title: "Settings Saved",
        description: "Restaurant status updated successfully.",
      })
    } catch (error) {
      console.error("Error saving restaurant status settings:", error)
      // Revert the change on error
      setRestaurantStatusSettings(restaurantStatusSettings)
      toast({
        title: "Error",
        description: "Failed to save restaurant status. Please try again.",
        variant: "destructive",
      })
    }
  }

  if (loadingInitialData) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <h1 className="text-2xl font-bold">Settings</h1>

          <div className="grid gap-6">
            {/* Working Hours */}
            <WorkingHoursSettings initialSettings={restaurantWorkingHours} onSave={handleSaveWorkingHours} />

            {/* Notifications */}
            <Card>
              <CardHeader>
                <CardTitle>Notifications</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="order-notifications">Order Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive notifications for new orders</p>
                  </div>
                  <Switch
                    id="order-notifications"
                    checked={notificationSettings.order_notifications}
                    onCheckedChange={(value) => handleNotificationSettingChange("order_notifications", value)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="email-notifications">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive email updates about your restaurant</p>
                  </div>
                  <Switch
                    id="email-notifications"
                    checked={notificationSettings.email_notifications}
                    onCheckedChange={(value) => handleNotificationSettingChange("email_notifications", value)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="sound-notifications">Sound Notifications</Label>
                    <p className="text-sm text-muted-foreground">Play sound for new order alerts</p>
                  </div>
                  <Switch
                    id="sound-notifications"
                    checked={notificationSettings.sound_notifications}
                    onCheckedChange={(value) => handleNotificationSettingChange("sound_notifications", value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Restaurant Status */}
            <Card>
              <CardHeader>
                <CardTitle>Restaurant Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="restaurant-open">Restaurant Open</Label>
                    <p className="text-sm text-muted-foreground">Toggle to open/close your restaurant for orders</p>
                  </div>
                  <Switch
                    id="restaurant-open"
                    checked={restaurantStatusSettings.restaurant_open}
                    onCheckedChange={(value) => handleRestaurantStatusChange("restaurant_open", value)}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="auto-accept">Auto Accept Orders</Label>
                    <p className="text-sm text-muted-foreground">Automatically accept incoming orders</p>
                  </div>
                  <Switch
                    id="auto-accept"
                    checked={restaurantStatusSettings.auto_accept}
                    onCheckedChange={(value) => handleRestaurantStatusChange("auto_accept", value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Account Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Account Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  variant="outline"
                  className="w-full bg-transparent"
                  onClick={() => setChangePasswordDialogOpen(true)}
                >
                  Change Password
                </Button>

                <Button variant="destructive" onClick={handleLogout} className="w-full">
                  Logout
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Change Password Dialog */}
        {user && (
          <ChangePasswordDialog
            open={changePasswordDialogOpen}
            onOpenChange={setChangePasswordDialogOpen}
            userUid={user.uid}
          />
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
