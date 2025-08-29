"use client"

import { useState } from "react"
import { Check, Clock, Package, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Order } from "@/lib/data"
import { formatCurrency, formatDate } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"

interface OrderCardProps {
  order: Order
  onStatusChange: (orderId: string, status: Order["status"]) => void
}

export function OrderCard({ order, onStatusChange }: OrderCardProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const handleStatusChange = async (status: Order["status"]) => {
    setIsLoading(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500))

    onStatusChange(order.id, status)

    toast({
      title: `Order ${order.id} ${getStatusActionText(status)}`,
      description: `The order has been ${getStatusActionText(status).toLowerCase()}.`,
    })

    setIsLoading(false)
  }

  const getStatusActionText = (status: Order["status"]) => {
    switch (status) {
      case "accepted":
        return "Accepted"
      case "rejected":
        return "Rejected"
      case "prepared":
        return "Marked as Prepared"
      case "handed_over":
        return "Handed Over"
      default:
        return "Updated"
    }
  }

  const getStatusBadge = (status: Order["status"]) => {
    switch (status) {
      case "new":
        return <Badge className="bg-blue-500">New</Badge>
      case "accepted":
        return <Badge className="bg-yellow-500">Accepted</Badge>
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>
      case "prepared":
        return <Badge className="bg-green-500">Prepared</Badge>
      case "handed_over":
        return <Badge className="bg-purple-500">Handed Over</Badge>
      case "delivered":
        return <Badge className="bg-green-700">Delivered</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Order #{order.id}</CardTitle>
          {getStatusBadge(order.status)}
        </div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {formatDate(order.created_at)}
          </div>
          <div>{order.customer.name}</div>
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        <div className="space-y-2">
          <div className="text-sm font-medium">Items:</div>
          <ul className="space-y-1">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.quantity}x {item.name}
                </span>
                <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-2 font-medium">
            <span>Total:</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
          <div className="text-sm">
            <div className="font-medium">Delivery Address:</div>
            <div className="text-muted-foreground">{order.delivery_address}</div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        {order.status === "new" && (
          <>
            <Button className="flex-1" onClick={() => handleStatusChange("accepted")} disabled={isLoading}>
              <Check className="mr-1 h-4 w-4" /> Accept
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => handleStatusChange("rejected")}
              disabled={isLoading}
            >
              <X className="mr-1 h-4 w-4" /> Reject
            </Button>
          </>
        )}
        {order.status === "accepted" && (
          <Button className="w-full" onClick={() => handleStatusChange("prepared")} disabled={isLoading}>
            <Package className="mr-1 h-4 w-4" /> Mark as Prepared
          </Button>
        )}
        {order.status === "prepared" && (
          <Button className="w-full" onClick={() => handleStatusChange("handed_over")} disabled={isLoading}>
            <Check className="mr-1 h-4 w-4" /> Mark as Handed Over
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
