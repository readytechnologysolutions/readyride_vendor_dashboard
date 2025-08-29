"use client"

import { useState } from "react"
import { AlertTriangle, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import type { Order } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"

interface OrderAvailabilityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: Order
  onConfirm: (orderId: string, unavailableItems: string[], rejectionReason?: string) => void
}

export function OrderAvailabilityDialog({ open, onOpenChange, order, onConfirm }: OrderAvailabilityDialogProps) {
  const [unavailableItems, setUnavailableItems] = useState<string[]>([])
  const [rejectionReason, setRejectionReason] = useState("")
  const [isRejecting, setIsRejecting] = useState(false)

  const handleItemToggle = (itemId: string, checked: boolean) => {
    if (checked) {
      setUnavailableItems((prev) => [...prev, itemId])
    } else {
      setUnavailableItems((prev) => prev.filter((id) => id !== itemId))
    }
  }

  const handleAccept = () => {
    onConfirm(order.id, unavailableItems)
    handleClose()
  }

  const handleReject = () => {
    onConfirm(order.id, [], rejectionReason || "Order rejected due to unavailability")
    handleClose()
  }

  const handleClose = () => {
    setUnavailableItems([])
    setRejectionReason("")
    setIsRejecting(false)
    onOpenChange(false)
  }

  const availableItems = order.order_details.filter((item) => !unavailableItems.includes(item.id))
  const totalAvailableAmount = availableItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const hasUnavailableItems = unavailableItems.length > 0
  const allItemsUnavailable = unavailableItems.length === order.order_details.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Check Item Availability - Order #{order.tracking_id}
          </DialogTitle>
          <DialogDescription>
            Please confirm which items are available for this order. Uncheck any items that are currently unavailable.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Order Items:</Label>
            {order.order_details.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id={item.id}
                    checked={!unavailableItems.includes(item.id)}
                    onCheckedChange={(checked) => handleItemToggle(item.id, !checked)}
                  />
                  <div className="flex-1">
                    <div className="font-medium">{item.food_name}</div>
                    <div className="text-sm text-muted-foreground">
                      Quantity: {item.quantity} × {formatCurrency(item.price)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                  {unavailableItems.includes(item.id) && (
                    <Badge variant="destructive" className="text-xs">
                      Unavailable
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          {hasUnavailableItems && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span className="font-medium text-amber-800">Order Summary</span>
              </div>
              <div className="text-sm space-y-1">
                <div>Available items: {availableItems.length}</div>
                <div>Unavailable items: {unavailableItems.length}</div>
                <div className="font-medium">
                  Adjusted total: {formatCurrency(totalAvailableAmount)}
                  <span className="text-muted-foreground ml-2">(Original: {formatCurrency(order.total_amount)})</span>
                </div>
              </div>
            </div>
          )}

          {allItemsUnavailable && (
            <div className="space-y-3">
              <Label htmlFor="rejection-reason">Reason for rejection (optional):</Label>
              <Textarea
                id="rejection-reason"
                placeholder="e.g., All items are currently out of stock, kitchen is closed, etc."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
              />
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>

          {allItemsUnavailable ? (
            <Button variant="destructive" onClick={handleReject}>
              <X className="mr-2 h-4 w-4" />
              Reject Order
            </Button>
          ) : (
            <>
              {hasUnavailableItems && (
                <Button variant="destructive" onClick={() => setIsRejecting(true)} className="mr-auto">
                  <X className="mr-2 h-4 w-4" />
                  Reject Entire Order
                </Button>
              )}
              <Button onClick={handleAccept}>
                <Check className="mr-2 h-4 w-4" />
                {hasUnavailableItems ? "Accept Available Items" : "Accept All Items"}
              </Button>
            </>
          )}
        </DialogFooter>

        {/* Rejection confirmation dialog */}
        <Dialog open={isRejecting} onOpenChange={setIsRejecting}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Entire Order?</DialogTitle>
              <DialogDescription>
                Are you sure you want to reject the entire order instead of fulfilling the available items?
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Label htmlFor="full-rejection-reason">Reason for rejection:</Label>
              <Textarea
                id="full-rejection-reason"
                placeholder="Please provide a reason for rejecting the entire order"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRejecting(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject}>
                Reject Order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}
