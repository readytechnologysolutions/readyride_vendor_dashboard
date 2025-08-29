"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Review } from "@/lib/data"
import { formatDate } from "@/lib/utils"
import { Star } from "lucide-react"

interface ReviewsListProps {
  reviews?: Review[]
}

export function ReviewsList({ reviews }: ReviewsListProps) {
  if (!reviews || reviews.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customer Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No reviews yet.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Reviews</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="space-y-2 border-b pb-4 last:border-0">
              <div className="flex items-center justify-between">
                <span className="font-medium">{review.customer_name}</span>
                <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
              </div>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= review.rating ? "fill-primary text-primary" : "text-muted-foreground"
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm">{review.comment}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
