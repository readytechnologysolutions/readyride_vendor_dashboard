"use client"

import { useState, useEffect } from "react"
import { Check, Clock, Package, AlertTriangle, X, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { OrderAvailabilityDialog } from "./order-availability-dialog"
import type { Order } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"
import { updateOrderStatus, updateOrderAvailability, addOrderNote } from "@/lib/data"
import { useAuth } from "@/components/auth-provider"
import { getRestaurant } from "@/lib/data"

interface OrderCardProps {
  order: Order
  onRefresh?: () => void
}

export function OrderCardFirebase({ order, onRefresh }: OrderCardProps) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [availabilityDialogOpen, setAvailabilityDialogOpen] = useState(false)
  const [showNoteField, setShowNoteField] = useState(false)
  const [note, setNote] = useState("")
  const [showQuickActions, setShowQuickActions] = useState(false)
  const [vendorData, setVendorData] = useState(null)
  const [restaurantId, setRestaurantId] = useState(null)

  useEffect(() => {
    const loadVendorData = async () => {
      if (!user?.uid || !order) return

      try {
        const restaurant = await getRestaurant(user.uid)
        if (!restaurant?.id) return

        setRestaurantId(restaurant.id)

        // Get vendor-specific data from order
        const vendorSpecificData = order.vendor_data?.[restaurant.id]
        if (vendorSpecificData) {
          setVendorData(vendorSpecificData)
        } else {
          // Fallback to global data for backward compatibility
          setVendorData({
            status: order.status || "Pending",
            notes: order.vendor_notes || "",
            unavailable_items: order.unavailable_items || [],
            rejection_reason: order.rejection_reason || "",
            status_history: order.vendor_status_history || [],
          })
        }
      } catch (error) {
        console.error("Error loading vendor data:", error)
        // Set default vendor data on error
        setVendorData({
          status: order?.status || "Pending",
          notes: "",
          unavailable_items: [],
          rejection_reason: "",
          status_history: [],
        })
      }
    }

    loadVendorData()
  }, [user?.uid, order])

  // Early return with loading state if data is not ready
  if (!order || !vendorData) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Get vendor-specific status (fallback to global status)
  const getVendorStatus = () => {
    return vendorData?.status || order.status || "Pending"
  }

  // Get vendor-specific notes
  const getVendorNotes = () => {
    return vendorData?.notes || ""
  }

  // Get vendor-specific unavailable items
  const getVendorUnavailableItems = () => {
    return vendorData?.unavailable_items || []
  }

  // Get vendor-specific rejection reason
  const getVendorRejectionReason = () => {
    return vendorData?.rejection_reason || ""
  }

  // Get vendor-specific status history
  const getVendorStatusHistory = () => {
    return vendorData?.status_history || []
  }

  const handleStatusChange = async (status) => {
    if (!user?.uid || !order?.id) return

    setIsLoading(true)

    try {
      await updateOrderStatus(order.id, status, user.uid)

      toast({
        title: `Order ${order.tracking_id} ${getStatusActionText(status)}`,
        description: `The order has been ${getStatusActionText(status).toLowerCase()}.`,
      })

      // Refresh the orders list
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error("Error updating order status:", error)
      toast({
        title: "Error",
        description: "Failed to update order status. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
      setShowNoteField(false)
      setNote("")
      setShowQuickActions(false)
    }
  }

  const handleQuickAccept = () => {
    handleStatusChange("Accepted")
  }

  const handleQuickReject = () => {
    setShowQuickActions(true)
  }

  const handleRejectWithNote = async () => {
    if (!user?.uid || !order?.id) return

    setIsLoading(true)
    try {
      await updateOrderStatus(order.id, "Rejected", user.uid)

      if (note.trim()) {
        await addOrderNote(order.id, note, user.uid)
      }

      toast({
        title: "Order Rejected",
        description: "The order has been rejected.",
        variant: "destructive",
      })

      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error("Error rejecting order:", error)
      toast({
        title: "Error",
        description: "Failed to reject order. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
      setShowQuickActions(false)
      setNote("")
    }
  }

  const handleAvailabilityConfirm = async (orderId, unavailableItems, rejectionReason) => {
    if (!user?.uid || !orderId) return

    setIsLoading(true)

    try {
      const orderDetails = order.order_details || []

      if (unavailableItems.length === orderDetails.length || rejectionReason) {
        // Reject entire order
        await updateOrderStatus(orderId, "Rejected", user.uid)
        await updateOrderAvailability(orderId, unavailableItems, rejectionReason, user.uid)

        toast({
          title: "Order Rejected",
          description: rejectionReason || "Order has been rejected due to unavailability.",
          variant: "destructive",
        })
      } else {
        // Accept order (with or without some unavailable items)
        await updateOrderStatus(orderId, "Accepted", user.uid)
        if (unavailableItems.length > 0) {
          await updateOrderAvailability(orderId, unavailableItems, undefined, user.uid)
          toast({
            title: "Order Accepted with Modifications",
            description: `Order accepted. ${unavailableItems.length} item(s) marked as unavailable.`,
          })
        } else {
          toast({
            title: "Order Accepted",
            description: "All items are available and the order has been accepted.",
          })
        }
      }

      // Refresh the orders list
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error("Error processing availability:", error)
      toast({
        title: "Error",
        description: "Failed to process order availability. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusActionText = (status) => {
    switch (status) {
      case "Accepted":
        return "Accepted"
      case "Rejected":
        return "Rejected"
      case "Prepared":
        return "Marked as Prepared"
      case "Pickup":
        return "Ready for Pickup"
      case "handed_over":
        return "Handed Over"
      default:
        return "Updated"
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case "Pending":
        return <Badge className="bg-blue-500">New</Badge>
      case "Accepted":
        return <Badge className="bg-yellow-500">Accepted</Badge>
      case "Rejected":
        return <Badge variant="destructive">Rejected</Badge>
      case "Prepared":
        return <Badge className="bg-green-500">Prepared</Badge>
      case "Pickup":
        return <Badge className="bg-purple-500">Ready for Pickup</Badge>
      case "handed_over":
        return <Badge className="bg-purple-500">Handed Over</Badge>
      case "Delivered":
      case "Completed":
        return <Badge className="bg-green-700">Completed</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const calculateOrderTotal = () => {
    if (!Array.isArray(order.order_details)) {
      return 0
    }
    return order.order_details.reduce((sum, item) => {
      const price = item?.price || 0
      const quantity = item?.quantity || 0
      return sum + price * quantity
    }, 0)
  }

  // Use vendor-specific data throughout the component
  const vendorStatus = getVendorStatus()
  const vendorNotes = getVendorNotes()
  const vendorUnavailableItems = getVendorUnavailableItems()
  const vendorRejectionReason = getVendorRejectionReason()
  const vendorStatusHistory = getVendorStatusHistory()

  // Safe access to order properties
  const trackingId = order.tracking_id || "N/A"
  const createdDate = order.created_date || "N/A"
  const receiverName = order.receiver?.name || "N/A"
  const receiverContact = order.receiver?.contact || "N/A"
  const receiverLocation = order.receiver?.location || "N/A"
  const orderDetails = order.order_details || []

  return (
    <>
      <Card className={`${vendorStatus === "Pending" ? "border-blue-500 shadow-md" : ""}`}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Order #{trackingId}</CardTitle>
            {getStatusBadge(vendorStatus)}
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {createdDate}
            </div>
            <div className="font-medium">{receiverName}</div>
          </div>
        </CardHeader>
        <CardContent className="pb-2">
          <div className="space-y-3">
            <div className="text-sm font-medium">Items:</div>
            <ul className="space-y-2">
              {orderDetails.map((item, index) => (
                <li key={item?.id || index} className="flex justify-between text-sm p-2 bg-muted/50 rounded">
                  <span className="flex items-center gap-2">
                    {item?.quantity || 0}x {item?.food_name || item?.name || "Unknown Item"}
                    {vendorUnavailableItems.includes(item?.id) && (
                      <Badge variant="destructive" className="text-xs">
                        Unavailable
                      </Badge>
                    )}
                  </span>
                  <span className="font-medium">{formatCurrency((item?.price || 0) * (item?.quantity || 0))}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between pt-2 font-medium border-t">
              <span>Order Total:</span>
              <span className="text-lg">{formatCurrency(calculateOrderTotal())}</span>
            </div>

            <div className="text-sm space-y-1">
              <div className="font-medium">Customer:</div>
              <div className="text-muted-foreground">{receiverContact}</div>
            </div>

            <div className="text-sm space-y-1">
              <div className="font-medium">Delivery Address:</div>
              <div className="text-muted-foreground">{receiverLocation}</div>
            </div>

            {/* Show order item notes instead of special instructions */}
            {orderDetails.some((item) => item?.notes) && (
              <div className="text-sm space-y-1">
                <div className="font-medium">Special Instructions from Customer:</div>
                <div className="space-y-1">
                  {orderDetails.map((item, index) =>
                    item?.notes ? (
                      <div
                        key={item?.id || index}
                        className="text-muted-foreground bg-blue-50 p-2 rounded border-l-4 border-blue-500"
                      >
                        <span className="font-medium">{item?.food_name || item?.name}:</span> {item.notes}
                      </div>
                    ) : null,
                  )}
                </div>
              </div>
            )}

            {vendorRejectionReason && (
              <div className="text-sm p-2 bg-red-50 border border-red-200 rounded">
                <div className="font-medium text-red-800">Rejection Reason:</div>
                <div className="text-red-700">{vendorRejectionReason}</div>
              </div>
            )}

            {vendorNotes && (
              <div className="text-sm p-2 bg-green-50 border border-green-200 rounded">
                <div className="font-medium text-green-800">Vendor Notes:</div>
                <div className="text-green-700">{vendorNotes}</div>
              </div>
            )}

            {/* Show vendor status history if available */}
            {Array.isArray(vendorStatusHistory) && vendorStatusHistory.length > 1 && (
              <div className="text-sm space-y-1">
                <div className="font-medium">Status History:</div>
                <div className="space-y-1 max-h-20 overflow-y-auto">
                  {vendorStatusHistory.slice(-3).map((history, index) => (
                    <div key={index} className="text-xs text-muted-foreground bg-muted/30 p-1 rounded">
                      <span className="font-medium">{history?.status || "Unknown"}</span> -{" "}
                      {history?.timestamp ? new Date(history.timestamp).toLocaleString() : "Unknown time"}
                      {history?.note && <div className="text-xs">{history.note}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          {/* Replace with vendor-specific status display */}
          {!["Completed", "Rejected", "Delivered", "rejected"].includes(vendorStatus) && (
            <div className="w-full p-2 bg-blue-50 rounded-lg text-center">
              <p className="text-sm text-blue-700">
                Current Status: <span className="font-medium">{vendorStatus}</span>
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Use the action buttons below to update your restaurant's status
              </p>
            </div>
          )}

          {/* Show status info for completed/rejected orders */}
          {["Completed", "Rejected", "Delivered", "rejected"].includes(vendorStatus) && (
            <div className="w-full p-3 bg-muted rounded-lg text-center">
              <p className="text-sm text-muted-foreground">
                This order is {vendorStatus.toLowerCase()} and cannot be modified.
              </p>
            </div>
          )}

          {/* Quick Action Buttons for New Orders */}
          {vendorStatus === "Pending" && (
            <>
              <div className="flex gap-2 w-full">
                <Button className="flex-1" onClick={handleQuickAccept} disabled={isLoading}>
                  <Check className="mr-1 h-4 w-4" /> Quick Accept
                </Button>
                <Button variant="destructive" className="flex-1" onClick={handleQuickReject} disabled={isLoading}>
                  <X className="mr-1 h-4 w-4" /> Quick Reject
                </Button>
              </div>

              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => setAvailabilityDialogOpen(true)}
                disabled={isLoading}
              >
                <AlertTriangle className="mr-1 h-4 w-4" />
                Check Item Availability
              </Button>
            </>
          )}

          {/* Action Buttons for Other Statuses */}
          {vendorStatus === "Accepted" && (
            <Button className="w-full" onClick={() => handleStatusChange("Prepared")} disabled={isLoading}>
              <Package className="mr-1 h-4 w-4" /> Mark as Prepared
            </Button>
          )}

          {vendorStatus === "Prepared" && (
            <Button className="w-full" onClick={() => handleStatusChange("Pickup")} disabled={isLoading}>
              <Check className="mr-1 h-4 w-4" /> Ready for Pickup
            </Button>
          )}

          {/* Notes Section - Hide for completed/rejected orders */}
          {!["Completed", "Rejected", "Delivered", "rejected"].includes(vendorStatus) && (
            <Button variant="ghost" size="sm" onClick={() => setShowNoteField(!showNoteField)} className="w-full">
              <MessageSquare className="mr-1 h-4 w-4" />
              {showNoteField ? "Hide Notes" : "Add Note"}
            </Button>
          )}

          {showNoteField && (
            <div className="w-full space-y-2">
              <Label htmlFor="order-note" className="text-sm">
                Order Note:
              </Label>
              <Textarea
                id="order-note"
                placeholder="Add a note for this order..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    if (!note.trim() || !user?.uid || !order?.id) return
                    setIsLoading(true)
                    try {
                      await addOrderNote(order.id, note, user.uid)
                      toast({
                        title: "Note Added",
                        description: "Your note has been saved to this order.",
                      })
                      setNote("")
                      setShowNoteField(false)
                      onRefresh?.()
                    } catch (error) {
                      console.error("Error adding note:", error)
                      toast({
                        title: "Error",
                        description: "Failed to save note. Please try again.",
                        variant: "destructive",
                      })
                    } finally {
                      setIsLoading(false)
                    }
                  }}
                  disabled={!note.trim() || isLoading}
                >
                  Save Note
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowNoteField(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {showQuickActions && (
            <div className="w-full space-y-2">
              <Label htmlFor="reject-note" className="text-sm">
                Rejection Reason:
              </Label>
              <Textarea
                id="reject-note"
                placeholder="Please provide a reason for rejection..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
              />
              <div className="flex gap-2">
                <Button size="sm" variant="destructive" onClick={handleRejectWithNote} disabled={isLoading}>
                  Reject with Reason
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowQuickActions(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardFooter>
      </Card>

      <OrderAvailabilityDialog
        open={availabilityDialogOpen}
        onOpenChange={setAvailabilityDialogOpen}
        order={order}
        onConfirm={handleAvailabilityConfirm}
      />
    </>
  )
}
