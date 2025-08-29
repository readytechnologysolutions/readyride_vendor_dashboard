"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import type { FoodItem } from "@/lib/types"

interface FoodItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item?: FoodItem & { id: string }
  onSave: (item: Partial<FoodItem>) => void
}

export function FoodItemDialog({ open, onOpenChange, item, onSave }: FoodItemDialogProps) {
  const isEditing = !!item

  const [formData, setFormData] = useState<Partial<FoodItem>>({
    name: "",
    description: "",
    price: 0,
    required: 0,
  })

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        description: item.description,
        price: item.price,
        required: item.required,
      })
    } else {
      setFormData({
        name: "",
        description: "",
        price: 0,
        required: 0,
      })
    }
  }, [item, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === "price" ? Number.parseFloat(value) || 0 : value,
    }))
  }

  const handleRequiredChange = (checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      required: checked ? 1 : 0,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Food Item" : "Add Food Item"}</DialogTitle>
            <DialogDescription>
              {isEditing ? "Make changes to this food item." : "Add a new food item to this menu category."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="price">Price (GH₵)</Label>
              <Input
                id="price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={handleChange}
                required
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="required" checked={formData.required === 1} onCheckedChange={handleRequiredChange} />
              <Label htmlFor="required">Required item</Label>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">{isEditing ? "Save Changes" : "Add Item"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
