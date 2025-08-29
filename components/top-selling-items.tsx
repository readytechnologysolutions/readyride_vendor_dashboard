"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { TopSellingItem } from "@/lib/data"
import { formatCurrency } from "@/lib/utils"

interface TopSellingItemsProps {
  items: TopSellingItem[]
}

export function TopSellingItems({ items }: TopSellingItemsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Selling Items</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="flex items-center">
              <div className="w-full">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-sm text-muted-foreground">{item.quantity} sold</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-full rounded-full bg-secondary">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{
                        width: `${Math.min((item.quantity / Math.max(...items.map((i) => i.quantity))) * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium">{formatCurrency(item.revenue)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
