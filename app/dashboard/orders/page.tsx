"use client"

import { useState, useEffect } from "react"
import { RefreshCw, Plus } from "lucide-react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { OrderCardFirebase } from "@/components/order-card-firebase"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/components/auth-provider"
import { getOrders } from "@/lib/data"
import type { Order } from "@/lib/types"
import Link from "next/link"

export default function OrdersPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState("incoming")

  const fetchOrders = async () => {
    if (!user) return

    try {
      const ordersData = await getOrders(user.uid)
      setOrders(Array.isArray(ordersData) ? ordersData : [])
    } catch (error) {
      console.error("Error fetching orders:", error)
      setOrders([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [user])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchOrders()
  }

  // Filter orders by status - Updated to match actual Firebase statuses
  const incomingOrders = orders.filter((order) => {
    if (!order) return false
    const status = order.status || ""
    return status === "new" || status === "Pending"
  })

  const activeOrders = orders.filter((order) => {
    if (!order) return false
    const status = order.status || ""
    return ["accepted", "Accepted", "prepared", "Prepared", "Preparing"].includes(status)
  })

  const completedOrders = orders.filter((order) => {
    if (!order) return false
    const status = order.status || ""
    return ["handed_over", "Pickup", "Completed", "Delivered"].includes(status)
  })

  const rejectedOrders = orders.filter((order) => {
    if (!order) return false
    const status = order.status || ""
    return status === "rejected" || status === "Rejected"
  })

  const getOrdersByTab = (tab) => {
    switch (tab) {
      case "incoming":
        return incomingOrders
      case "active":
        return activeOrders
      case "completed":
        return completedOrders
      case "rejected":
        return rejectedOrders
      default:
        return orders
    }
  }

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
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Orders Management</h1>
            <div className="flex items-center gap-4">
              <div className="text-sm text-muted-foreground">
                {orders.length} {orders.length === 1 ? "order" : "orders"} total
              </div>
              <Link href="/dashboard/orders/create">
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Order
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
                <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="incoming" className="relative">
                Incoming
                {incomingOrders.length > 0 && (
                  <Badge className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-red-500 text-white">
                    {incomingOrders.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="active" className="relative">
                Active
                {activeOrders.length > 0 && (
                  <Badge className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-yellow-500 text-white">
                    {activeOrders.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="completed" className="relative">
                Completed
                {completedOrders.length > 0 && (
                  <Badge className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-green-500 text-white">
                    {completedOrders.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="rejected" className="relative">
                Rejected
                {rejectedOrders.length > 0 && (
                  <Badge className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-gray-500 text-white">
                    {rejectedOrders.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="incoming" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Incoming Orders</h2>
                <p className="text-sm text-muted-foreground">
                  {incomingOrders.length} new {incomingOrders.length === 1 ? "order" : "orders"} waiting for response
                </p>
              </div>
              {incomingOrders.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No incoming orders at the moment.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {incomingOrders.map((order) =>
                    order && order.tracking_id ? (
                      <OrderCardFirebase key={order.tracking_id} order={order} onRefresh={fetchOrders} />
                    ) : null,
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="active" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Active Orders</h2>
                <p className="text-sm text-muted-foreground">
                  {activeOrders.length} {activeOrders.length === 1 ? "order" : "orders"} in progress
                </p>
              </div>
              {activeOrders.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No active orders.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {activeOrders.map((order) =>
                    order && order.tracking_id ? (
                      <OrderCardFirebase key={order.tracking_id} order={order} onRefresh={fetchOrders} />
                    ) : null,
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Completed Orders</h2>
                <p className="text-sm text-muted-foreground">
                  {completedOrders.length} {completedOrders.length === 1 ? "order" : "orders"} completed
                </p>
              </div>
              {completedOrders.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No completed orders yet.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {completedOrders.map((order) =>
                    order && order.tracking_id ? (
                      <OrderCardFirebase key={order.tracking_id} order={order} onRefresh={fetchOrders} />
                    ) : null,
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="rejected" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Rejected Orders</h2>
                <p className="text-sm text-muted-foreground">
                  {rejectedOrders.length} {rejectedOrders.length === 1 ? "order" : "orders"} rejected
                </p>
              </div>
              {rejectedOrders.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No rejected orders.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {rejectedOrders.map((order) =>
                    order && order.tracking_id ? (
                      <OrderCardFirebase key={order.tracking_id} order={order} onRefresh={fetchOrders} />
                    ) : null,
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
