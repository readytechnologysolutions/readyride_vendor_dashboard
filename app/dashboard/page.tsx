"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { StatsCard } from "@/components/stats-card"
import { DollarSign, Package, TrendingUp, Clock } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { getOrders } from "@/lib/data"
import type { Order } from "@/lib/types"
import { Button } from "@/components/ui/button" // Updated import line

export default function DashboardPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return

      try {
        const ordersData = await getOrders(user.uid)
        setOrders(ordersData)
      } catch (error) {
        console.error("Error fetching orders:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [user])

  // Calculate revenue from order_details (restaurant-specific items only)
  const totalRevenue = orders.reduce((sum, order) => {
    const orderRevenue = order.order_details.reduce((itemSum, item) => itemSum + item.price * item.quantity, 0)
    return sum + orderRevenue
  }, 0)

  const totalOrders = orders.length
  const todayOrders = orders.filter((order) => {
    const today = new Date().toDateString()
    const orderDate = new Date(order.createTime).toDateString()
    return today === orderDate
  }).length

  const incomingOrders = orders.filter((order) => order.status === "Pending").length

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
          <div>
            <h1 className="text-2xl font-bold">Dashboard Overview</h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening with your restaurant.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatsCard
              title="Total Revenue"
              value={`GH₵${totalRevenue.toFixed(2)}`}
              description="All time revenue"
              icon={<DollarSign />}
            />
            <StatsCard
              title="Total Orders"
              value={totalOrders.toString()}
              description="All time orders"
              icon={<Package />}
            />
            <StatsCard
              title="Today's Orders"
              value={todayOrders.toString()}
              description="Orders received today"
              icon={<TrendingUp />}
            />
            <StatsCard
              title="Incoming Orders"
              value={incomingOrders.toString()}
              description="Awaiting your response"
              icon={<Clock />}
              className={incomingOrders > 0 ? "border-red-500 bg-red-50" : ""}
            />
          </div>

          {incomingOrders > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-blue-900">
                    You have {incomingOrders} incoming order{incomingOrders > 1 ? "s" : ""}
                  </h3>
                  <p className="text-sm text-blue-700">Please review and respond to new orders promptly.</p>
                </div>
                <Button asChild>
                  <a href="/dashboard/orders">View Orders</a>
                </Button>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
