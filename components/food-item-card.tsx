"use client"

import { useState } from "react"
import { Edit, Trash } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import type { FoodItem } from "@/lib/types"
import { formatCurrency, formatDate } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"

interface FoodItemCardProps {
  item: FoodItem & { id: string }
  onEdit: (item: FoodItem & { id: string }) => void
  onDelete: (itemId: string) => void
}

export function FoodItemCard({ item, onEdit, onDelete }: FoodItemCardProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this food item?")) return

    setIsLoading(true)
    try {
      await onDelete(item.id)
      toast({
        title: "Food item deleted",
        description: `${item.name} has been removed.`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete food item. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{item.name}</CardTitle>
        <div className="text-2xl font-bold text-primary">{formatCurrency(item.price)}</div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
        <div className="text-sm">
          <span className="font-medium">Required: </span>
          <span className={item.required ? "text-red-600" : "text-green-600"}>{item.required ? "Yes" : "No"}</span>
        </div>
        <div className="text-xs text-muted-foreground mt-2">Created: {formatDate(item.createTime)}</div>
        {item.updateTime !== item.createTime && (
          <div className="text-xs text-muted-foreground">Updated: {formatDate(item.updateTime)}</div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
          <Edit className="mr-1 h-4 w-4" /> Edit
        </Button>
        <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isLoading}>
          <Trash className="mr-1 h-4 w-4" /> Delete
        </Button>
      </CardFooter>
    </Card>
  )
}
