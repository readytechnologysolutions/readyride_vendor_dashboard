"use client"

import { useState } from "react"
import Image from "next/image"
import { Edit, Trash } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import type { MenuItem } from "@/lib/data"
import { formatCurrency } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"

interface MenuItemCardProps {
  item: MenuItem
  onEdit: (item: MenuItem) => void
  onDelete: (itemId: string) => void
  onToggleAvailability: (itemId: string, available: boolean) => void
}

export function MenuItemCard({ item, onEdit, onDelete, onToggleAvailability }: MenuItemCardProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const handleAvailabilityToggle = async (available: boolean) => {
    setIsLoading(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 300))

    onToggleAvailability(item.id, available)

    toast({
      title: `${item.name} is now ${available ? "available" : "unavailable"}`,
      description: `You've ${available ? "enabled" : "disabled"} this menu item.`,
    })

    setIsLoading(false)
  }

  return (
    <Card className={item.available ? "" : "opacity-70"}>
      <CardContent className="p-0">
        <div className="relative h-40 w-full">
          <Image src={item.image || "/placeholder.svg"} alt={item.name} fill className="object-cover rounded-t-md" />
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{item.name}</h3>
            <span className="font-bold text-primary">{formatCurrency(item.price)}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{item.description}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-sm">{item.category}</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{item.available ? "Available" : "Unavailable"}</span>
              <Switch checked={item.available} onCheckedChange={handleAvailabilityToggle} disabled={isLoading} />
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between p-4 pt-0">
        <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
          <Edit className="mr-1 h-4 w-4" /> Edit
        </Button>
        <Button variant="destructive" size="sm" onClick={() => onDelete(item.id)}>
          <Trash className="mr-1 h-4 w-4" /> Delete
        </Button>
      </CardFooter>
    </Card>
  )
}
