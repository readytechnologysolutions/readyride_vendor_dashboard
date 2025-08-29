"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Plus, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/components/auth-provider"
import { getFoodItems, addFoodItem, updateFoodItem, deleteFoodItem, getRestaurant } from "@/lib/data"
import { FoodItemDialog } from "@/components/food-item-dialog"
import { FoodItemCard } from "@/components/food-item-card"
import type { FoodItem, Restaurant } from "@/lib/types"

export default function FoodItemsPage() {
  const { menuItemId } = useParams<{ menuItemId: string }>()
  const { user } = useAuth()
  const [foodItems, setFoodItems] = useState<FoodItem[]>([])
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<FoodItem | undefined>()

  const fetchData = async () => {
    if (!user) return
    if (!menuItemId) return

    try {
      const [restaurantData, foodData] = await Promise.all([
        getRestaurant(user.uid),
        getFoodItems(user.uid, menuItemId),
      ])

      setRestaurant(restaurantData)
      setFoodItems(foodData)
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!menuItemId) return
    fetchData()
  }, [user, menuItemId])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchData()
  }

  const handleSave = async (itemData: Partial<FoodItem>) => {
    if (!user) return
    if (!menuItemId) return

    try {
      if (editingItem) {
        await updateFoodItem(user.uid, menuItemId, editingItem.id, itemData)
      } else {
        await addFoodItem(user.uid, menuItemId, itemData as Omit<FoodItem, "createTime" | "updateTime">)
      }
      setDialogOpen(false)
      setEditingItem(undefined)
      await fetchData() // Refresh data after save
    } catch (error) {
      console.error("Error saving food item:", error)
    }
  }

  const handleEdit = (item: FoodItem) => {
    setEditingItem(item)
    setDialogOpen(true)
  }

  const handleDelete = async (itemId: string) => {
    if (!user) return
    if (!menuItemId) return

    try {
      await deleteFoodItem(user.uid, menuItemId, itemId)
      await fetchData() // Refresh data after delete
    } catch (error) {
      console.error("Error deleting food item:", error)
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
          <div className="flex items-center gap-4">
            <Link href="/dashboard/menu">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Menu
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">Food Items</h1>
              <p className="text-muted-foreground">Menu Item ID: {menuItemId}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
                <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Food Item
              </Button>
            </div>
          </div>

          {foodItems.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Food Items</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Start by adding your first food item to this menu category.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {foodItems.map((item) => (
                <FoodItemCard key={item.id} item={item} onEdit={handleEdit} onDelete={handleDelete} />
              ))}
            </div>
          )}

          <FoodItemDialog open={dialogOpen} onOpenChange={setDialogOpen} item={editingItem} onSave={handleSave} />
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
