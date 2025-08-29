"use client"

import { useState, useEffect } from "react"
import { Plus, RefreshCw } from "lucide-react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/components/auth-provider"
import { getMenuItems, addMenuItem, updateMenuItem, deleteMenuItem, getRestaurant } from "@/lib/data"
import { MenuItemDialog } from "@/components/menu-item-dialog"
import { MenuItemCard } from "@/components/menu-item-card-firebase"
import type { MenuItem, Restaurant } from "@/lib/types"

export default function MenuPage() {
  const { user } = useAuth()
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | undefined>()

  const fetchData = async () => {
    if (!user) return

    try {
      const [restaurantData, menuData] = await Promise.all([getRestaurant(user.uid), getMenuItems(user.uid)])

      setRestaurant(restaurantData)
      setMenuItems(menuData)
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchData()
  }

  const handleSave = async (itemData: Partial<MenuItem>) => {
    if (!user) return

    try {
      if (editingItem) {
        await updateMenuItem(user.uid, editingItem.id, itemData)
      } else {
        await addMenuItem(user.uid, itemData as Omit<MenuItem, "createTime" | "updateTime">)
      }
      setDialogOpen(false)
      setEditingItem(undefined)
      await fetchData() // Refresh data after save
    } catch (error) {
      console.error("Error saving menu item:", error)
    }
  }

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item)
    setDialogOpen(true)
  }

  const handleDelete = async (itemId: string) => {
    if (!user) return

    try {
      await deleteMenuItem(user.uid, itemId)
      await fetchData() // Refresh data after delete
    } catch (error) {
      console.error("Error deleting menu item:", error)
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

  if (!restaurant) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="text-center py-12">
            <p className="text-muted-foreground">Restaurant not found. Please contact support.</p>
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
            <h1 className="text-2xl font-bold">Menu Management</h1>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
                <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Menu Item
              </Button>
            </div>
          </div>

          {menuItems.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Menu Items</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Start by adding your first menu item.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {menuItems.map((item) => (
                <MenuItemCard key={item.id} item={item} onEdit={handleEdit} onDelete={handleDelete} />
              ))}
            </div>
          )}

          <MenuItemDialog open={dialogOpen} onOpenChange={setDialogOpen} item={editingItem} onSave={handleSave} />
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
