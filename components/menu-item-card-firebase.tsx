"use client"

import { useState } from "react"
import { Edit, Trash, ChevronRight } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import type { MenuItem } from "@/lib/types"
import { formatCurrency, formatDate } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"

interface MenuItemCardProps {
  item: MenuItem & { id: string }
  onEdit: (item: MenuItem & { id: string }) => void
  onDelete: (itemId: string) => void
}

export function MenuItemCard({ item, onEdit, onDelete }: MenuItemCardProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this menu item?")) return

    setIsLoading(true)
    try {
      await onDelete(item.id)
      toast({
        title: "Menu item deleted",
        description: `${item.name} has been removed from your menu.`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete menu item. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-lg">{item.name}</CardTitle>
        <div className="text-2xl font-bold text-primary">{formatCurrency(item.price)}</div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
        <div className="text-xs text-muted-foreground">Created: {formatDate(item.createTime)}</div>
        {item.updateTime !== item.createTime && (
          <div className="text-xs text-muted-foreground">Updated: {formatDate(item.updateTime)}</div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
            <Edit className="mr-1 h-4 w-4" /> Edit
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isLoading}>
            <Trash className="mr-1 h-4 w-4" /> Delete
          </Button>
        </div>
        <Link href={`/dashboard/menu/${item.id}`}>
          <Button variant="ghost" size="sm">
            View Items <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  )
}
