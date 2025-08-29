"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/components/auth-provider"
import { getRestaurant } from "@/lib/data"
import type { Restaurant } from "@/lib/types"

export default function AccountPage() {
  const { user, userProfile } = useAuth()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRestaurant = async () => {
      if (!user) return

      try {
        const restaurantData = await getRestaurant(user.uid)
        setRestaurant(restaurantData)
      } catch (error) {
        console.error("Error fetching restaurant:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchRestaurant()
  }, [user])

  if (loading) {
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
          <h1 className="text-2xl font-bold">Account Settings</h1>

          <div className="grid gap-6 md:grid-cols-2">
            {/* User Profile */}
            <Card>
              <CardHeader>
                <CardTitle>User Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={userProfile?.photo_url || "/placeholder.svg"} alt={userProfile?.display_name} />
                    <AvatarFallback>{userProfile?.display_name?.charAt(0) || "U"}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-medium">{userProfile?.display_name}</h3>
                    <p className="text-sm text-muted-foreground">{userProfile?.email}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="display_name">Display Name</Label>
                  <Input id="display_name" value={userProfile?.display_name || ""} readOnly />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={userProfile?.email || ""} readOnly />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" value={userProfile?.phone_number || ""} readOnly />
                </div>
              </CardContent>
            </Card>

            {/* Restaurant Information */}
            <Card>
              <CardHeader>
                <CardTitle>Restaurant Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {restaurant ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="restaurant_name">Restaurant Name</Label>
                      <Input id="restaurant_name" value={restaurant.name} readOnly />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <Textarea id="address" value={restaurant.address} readOnly />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact">Contact</Label>
                      <Input id="contact" value={restaurant.contact} readOnly />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="opens">Opens</Label>
                        <Input id="opens" value={restaurant.opens} readOnly />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="closes">Closes</Label>
                        <Input id="closes" value={restaurant.closes} readOnly />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="categories">Categories</Label>
                      <Input id="categories" value={restaurant.categories.join(", ")} readOnly />
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground">No restaurant information found.</p>
                )}
              </CardContent>
            </Card>

            {/* Payout Information */}
            {restaurant?.payout && (
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Payout Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="account_name">Account Name</Label>
                      <Input id="account_name" value={restaurant.payout.account_name} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="account_number">Account Number</Label>
                      <Input id="account_number" value={restaurant.payout.account_number} readOnly />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="bank_name">Bank Name</Label>
                      <Input id="bank_name" value={restaurant.payout.bank_name} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="business_name">Business Name</Label>
                      <Input id="business_name" value={restaurant.payout.business_name} readOnly />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm">Status:</span>
                    <span
                      className={`text-sm font-medium ${restaurant.payout.active ? "text-green-600" : "text-red-600"}`}
                    >
                      {restaurant.payout.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
