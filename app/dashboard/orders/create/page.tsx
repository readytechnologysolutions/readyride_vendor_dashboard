"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { ArrowLeft, Plus, Trash2, User, MapPin, Calculator } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/components/ui/use-toast"
import {
  createManualOrder,
  getMenuItems,
  getFoodItems,
  findOrCreateUser,
  getAppSettings,
  calculateDeliveryFee,
} from "@/lib/data"
import { GooglePlacesAutocomplete } from "@/components/google-places-autocomplete"
import type { MenuItem, FoodItem } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"

interface OrderItem {
  menuItemId: string
  menuItemName: string
  foodItemId: string
  foodItemName: string
  quantity: number
  price: number
}

interface CustomerInfo {
  email: string
  display_name: string
  phone_number: string
}

interface DeliveryAddress {
  address: string
  lat: number
  lng: number
}

export default function CreateOrderPage() {
  const { user, userProfile } = useAuth() // Get userProfile here
  const router = useRouter()
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [menuItems, setMenuItems] = useState<(MenuItem & { id: string })[]>([])
  const [foodItemsMap, setFoodItemsMap] = useState<Map<string, (FoodItem & { id: string })[]>>(new Map())
  const [menuItemsLoaded, setMenuItemsLoaded] = useState(false)
  const [calculatingDelivery, setCalculatingDelivery] = useState(false)

  // App settings
  const [baseFare, setBaseFare] = useState(15)
  const [maxDistance, setMaxDistance] = useState(50000)
  const [distanceRate] = useState(3.5) // Fixed rate per km after 3km

  // Customer information
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    email: "",
    display_name: "",
    phone_number: "",
  })

  // Order details
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress>({
    address: "",
    lat: 0,
    lng: 0,
  })
  const [specialInstructions, setSpecialInstructions] = useState("")
  const [deliveryFee, setDeliveryFee] = useState(0)
  const [deliveryDistance, setDeliveryDistance] = useState(0)
  const [exceedsMaxDistance, setExceedsMaxDistance] = useState(false)

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      if (!user || !userProfile || menuItemsLoaded) return // Ensure userProfile is loaded

      try {
        // Load app settings
        const settings = await getAppSettings()
        if (settings) {
          setBaseFare(settings.base_fare || 15)
          setMaxDistance(settings.max_distance || 50000)
        }

        // Load menu items
        const items = await getMenuItems(user.uid) // Use user.uid to get restaurant ID
        setMenuItems(items)

        // Load food items for each menu item
        const foodItemsData = new Map()
        for (const menuItem of items) {
          const foodItems = await getFoodItems(user.uid, menuItem.id) // Use user.uid to get restaurant ID
          foodItemsData.set(menuItem.id, foodItems)
        }
        setFoodItemsMap(foodItemsData)
        setMenuItemsLoaded(true)
      } catch (error) {
        console.error("Error loading initial data:", error)
        toast({
          title: "Error",
          description: "Failed to load menu data.",
          variant: "destructive",
        })
      }
    }

    loadInitialData()
  }, [user, userProfile]) // Add userProfile to dependencies

  // Calculate delivery fee when address changes
  useEffect(() => {
    if (deliveryAddress.lat && deliveryAddress.lng && user) {
      calculateDeliveryFeeForAddress()
    }
  }, [deliveryAddress, user])

  const calculateDeliveryFeeForAddress = async () => {
    if (!user || !deliveryAddress.lat || !deliveryAddress.lng) return

    setCalculatingDelivery(true)
    try {
      const result = await calculateDeliveryFee(
        user.uid, // Pass user.uid to get the restaurant ID
        { lat: deliveryAddress.lat, lon: deliveryAddress.lng },
        baseFare,
        distanceRate,
        maxDistance,
      )

      setDeliveryFee(result.deliveryFee)
      setDeliveryDistance(result.totalDistance)
      setExceedsMaxDistance(result.exceedsMaxDistance)

      if (result.exceedsMaxDistance) {
        toast({
          title: "Distance Warning",
          description: `Delivery address exceeds maximum distance of ${(maxDistance / 1000).toFixed(1)}km`,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error calculating delivery fee:", error)
      // Display a user-friendly error if delivery fee calculation fails
      toast({
        title: "Delivery Fee Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to calculate delivery fee. Please check restaurant location.",
        variant: "destructive",
      })
      setDeliveryFee(baseFare) // Fallback to base fare
      setDeliveryDistance(0)
      setExceedsMaxDistance(true) // Assume it's not deliverable if calculation failed
    } finally {
      setCalculatingDelivery(false)
    }
  }

  const handleCustomerInfoChange = (field: keyof CustomerInfo, value: string) => {
    setCustomerInfo((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleAddressSelect = (address: string, lat: number, lng: number) => {
    setDeliveryAddress({ address, lat, lng })
  }

  const addOrderItem = () => {
    setOrderItems((prev) => [
      ...prev,
      {
        menuItemId: "",
        menuItemName: "",
        foodItemId: "",
        foodItemName: "",
        quantity: 1,
        price: 0,
      },
    ])
  }

  const updateOrderItem = (index: number, field: keyof OrderItem, value: string | number) => {
    setOrderItems((prev) =>
      prev.map((item, i) => {
        if (i === index) {
          if (field === "menuItemId") {
            const selectedMenuItem = menuItems.find((mi) => mi.id === value)
            return {
              ...item,
              menuItemId: value as string,
              menuItemName: selectedMenuItem?.name || "",
              foodItemId: "",
              foodItemName: "",
              price: 0,
            }
          }
          if (field === "foodItemId") {
            const foodItems = foodItemsMap.get(item.menuItemId) || []
            const selectedFoodItem = foodItems.find((fi) => fi.id === value)
            return {
              ...item,
              foodItemId: value as string,
              foodItemName: selectedFoodItem?.name || "",
              price: selectedFoodItem?.price || 0,
            }
          }
          return { ...item, [field]: value }
        }
        return item
      }),
    )
  }

  const removeOrderItem = (index: number) => {
    setOrderItems((prev) => prev.filter((_, i) => i !== index))
  }

  const calculateSubtotal = () => {
    return orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }

  const calculateTotal = () => {
    return calculateSubtotal() + deliveryFee
  }

  const validateForm = () => {
    if (!customerInfo.display_name) {
      toast({
        title: "Validation Error",
        description: "Please fill in the customer's full name.",
        variant: "destructive",
      })
      return false
    }

    // Require either phone number OR email
    if (!customerInfo.phone_number && !customerInfo.email) {
      toast({
        title: "Validation Error",
        description: "Please provide either a phone number or an email address for the customer.",
        variant: "destructive",
      })
      return false
    }

    if (!deliveryAddress.address.trim() || !deliveryAddress.lat || !deliveryAddress.lng) {
      toast({
        title: "Validation Error",
        description: "Please select a valid delivery address from the suggestions.",
        variant: "destructive",
      })
      return false
    }

    if (orderItems.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one item to the order.",
        variant: "destructive",
      })
      return false
    }

    const hasInvalidItems = orderItems.some((item) => !item.menuItemId || !item.foodItemId || item.quantity <= 0)
    if (hasInvalidItems) {
      toast({
        title: "Validation Error",
        description: "Please ensure all order items have valid menu items, food items, and quantities.",
        variant: "destructive",
      })
      return false
    }

    if (exceedsMaxDistance) {
      toast({
        title: "Distance Error",
        description: "Delivery address exceeds maximum delivery distance.",
        variant: "destructive",
      })
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm() || !user || !userProfile) return // Ensure userProfile is available

    setLoading(true)

    try {
      // Find or create user
      const customerUid = await findOrCreateUser({
        display_name: customerInfo.display_name,
        phone_number: customerInfo.phone_number,
        email: customerInfo.email || undefined, // Pass as undefined if empty string
      })

      // Create the order
      await createManualOrder(user.uid, {
        // Pass user.uid to get the restaurant ID
        customerUid,
        customerInfo,
        orderItems,
        deliveryAddress,
        specialInstructions,
        deliveryFee,
        deliveryDistance,
        subtotal: calculateSubtotal(),
        total: calculateTotal(),
      })

      toast({
        title: "Order Created",
        description: "Manual order has been created successfully.",
      })

      router.push("/dashboard/orders")
    } catch (error) {
      console.error("Error creating order:", error)
      toast({
        title: "Error",
        description: "Failed to create order. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/orders">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Orders
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Create Manual Order</h1>
              <p className="text-muted-foreground">Create a new order manually for walk-in customers</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Customer Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="display_name">Full Name *</Label>
                    <Input
                      id="display_name"
                      value={customerInfo.display_name}
                      onChange={(e) => handleCustomerInfoChange("display_name", e.target.value)}
                      placeholder="Enter customer's full name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone_number">Phone Number *</Label>
                    <Input
                      id="phone_number"
                      value={customerInfo.phone_number}
                      onChange={(e) => handleCustomerInfoChange("phone_number", e.target.value)}
                      placeholder="0242748105"
                      required // Phone number is now required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address (Optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={customerInfo.email}
                    onChange={(e) => handleCustomerInfoChange("email", e.target.value)}
                    placeholder="customer@example.com"
                    required={false} // Email is now optional
                  />
                </div>
              </CardContent>
            </Card>

            {/* Delivery Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Delivery Address
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Search Address *</Label>
                  <GooglePlacesAutocomplete onAddressSelect={handleAddressSelect} />
                </div>
                {deliveryAddress.address && (
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-sm font-medium">Selected Address:</div>
                    <div className="text-sm text-muted-foreground">{deliveryAddress.address}</div>
                    {deliveryDistance > 0 && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Distance: {(deliveryDistance / 1000).toFixed(1)}km
                      </div>
                    )}
                  </div>
                )}
                {exceedsMaxDistance && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="text-sm font-medium text-red-800">Distance Warning</div>
                    <div className="text-sm text-red-700">
                      This address exceeds the maximum delivery distance of {(maxDistance / 1000).toFixed(1)}km
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Order Items</CardTitle>
                  <Button type="button" onClick={addOrderItem} size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Item
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {orderItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No items added yet. Click "Add Item" to start building the order.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orderItems.map((item, index) => (
                      <div key={index} className="flex items-end gap-4 p-4 border rounded-lg">
                        <div className="flex-1 space-y-2">
                          <Label>Menu Category</Label>
                          <Select
                            value={item.menuItemId}
                            onValueChange={(value) => updateOrderItem(index, "menuItemId", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select menu category" />
                            </SelectTrigger>
                            <SelectContent>
                              {menuItems.map((menuItem) => (
                                <SelectItem key={menuItem.id} value={menuItem.id}>
                                  {menuItem.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex-1 space-y-2">
                          <Label>Food Item</Label>
                          <Select
                            value={item.foodItemId}
                            onValueChange={(value) => updateOrderItem(index, "foodItemId", value)}
                            disabled={!item.menuItemId}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select food item" />
                            </SelectTrigger>
                            <SelectContent>
                              {(foodItemsMap.get(item.menuItemId) || []).map((foodItem) => (
                                <SelectItem key={foodItem.id} value={foodItem.id}>
                                  {foodItem.name} - {formatCurrency(foodItem.price)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="w-24 space-y-2">
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateOrderItem(index, "quantity", Number.parseInt(e.target.value) || 1)}
                          />
                        </div>
                        <div className="w-32 space-y-2">
                          <Label>Price</Label>
                          <div className="text-lg font-medium">{formatCurrency(item.price * item.quantity)}</div>
                        </div>
                        <Button type="button" variant="destructive" size="sm" onClick={() => removeOrderItem(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Special Instructions */}
            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="special_instructions">Special Instructions</Label>
                  <Textarea
                    id="special_instructions"
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Any special instructions for the order"
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(calculateSubtotal())}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Delivery Fee:</span>
                    <div className="flex items-center gap-2">
                      {calculatingDelivery && (
                        <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                      )}
                      <span>{formatCurrency(deliveryFee)}</span>
                    </div>
                  </div>
                  {deliveryDistance > 3000 && (
                    <div className="text-xs text-muted-foreground">
                      Base fare: {formatCurrency(baseFare)} + {((deliveryDistance - 3000) / 1000).toFixed(1)}km ×{" "}
                      {formatCurrency(distanceRate)}/km
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(calculateTotal())}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Submit Button */}
            <div className="flex justify-end gap-4">
              <Link href="/dashboard/orders">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={loading || calculatingDelivery || exceedsMaxDistance}>
                {loading ? "Creating Order..." : "Create Order"}
              </Button>
            </div>
          </form>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
