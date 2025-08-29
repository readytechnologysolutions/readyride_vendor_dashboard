export type Restaurant = {
  uid: string // User ID
  address: string
  categories: string[]
  closes: string
  contact: string
  createTime: string // Timestamp as ISO or Firebase format
  gps: {
    lat: number
    lon: number
  }
  name: string
  opens: string
  picture: string
  price_range: string
  type: string
  updateTime: string // Timestamp
  payout: {
    account_name: string
    account_number: string
    active: boolean
    bank_code: string
    bank_name: string
    business_name: string
    created_at: string
    paystack_id: number
    percentage_charge: number
    settlement_bank: string
    subaccount_code: string
    updated_at: string
  }
  working_hours?: {
    business_status: "open_with_hours" | "open_no_hours" | "temporarily_closed" | "permanently_closed"
    schedule: Array<{
      day: string
      closed: boolean
      open_time: string
      close_time: string
      is_24_hours: boolean
    }>
  }
}

// Updated Order type to include vendor-specific data
export type Order = {
  collect_time: string
  createTime: string // ISO timestamp from Firebase
  created_date: string // Formatted date like "03/07/2025 08:48 PM"
  delivery_fee: number
  locations: Array<{
    contact: string
    eatery_id: string
    lat: number
    location: string
    lon: number
    name: string
    note: string
  }>
  map_data: {
    total_distance: number
    total_distance_text: string
    total_duration: string
    total_seconds: number
  }
  order_details: Array<{
    description: string
    eatery_id: string
    food_id: string
    food_name: string
    id: string
    name: string
    price: number
    quantity: number
    required: number
    notes?: string // Customer notes for this specific item
    available?: boolean // Track availability status per item
  }>
  order_type: string
  paid: boolean
  payment_method: {
    account: string
  }
  promo: number
  receiver: {
    contact: string
    lat: number
    location: string
    lon: number
    name: string
    rid: string
  }
  rider: {
    contact: string
    name: string
    rid: string
  }
  shown: boolean
  special_instructions: string
  status: string // Vendor-specific status: "new", "accepted", "rejected", "prepared", "handed_over", "Completed", etc.
  total_amount: number
  tracking_id: string
  uid: string // Customer's user ID
  updateTime: string // ISO timestamp

  // Vendor-specific fields (extracted from vendor_data)
  unavailable_items?: string[] // Track which items are unavailable for this vendor
  rejection_reason?: string // Reason for rejection by this vendor
  vendor_notes?: string // Notes added by this vendor
  vendor_status_history?: Array<{
    status: string
    timestamp: string
    updated_by: string
    note?: string
  }> // Status history for this vendor

  id?: string // Document ID from Firestore
}

export type User = {
  eatery_id?: string
  created_time: string // e.g., "02/19/2025"
  device: string
  device_id: string
  display_name: string
  email: string
  phone_number: string
  photo_url: string
}

export type Rider = {
  display_name: string
  phone_number: string
  email: string
  photo_url: string
  device: string
  device_id: string
  online: boolean
  verified: boolean
  approved: boolean
}

// From "menu_items" subcollection of "eateries"
export type MenuItem = {
  createTime: string // Timestamp in ISO or Firebase format
  updateTime: string // Timestamp
  description: string
  name: string
  price: number
}

// From "food_items" subcollection of "menu_items"
export type FoodItem = {
  createTime: string // Timestamp
  updateTime: string // Timestamp
  description: string
  name: string
  price: number
  required: number
}

export type Notification = {
  id: string
  title: string
  message: string
  type: "order" | "announcement" | "offer"
  read: boolean
  created_at: string
}

export type SalesData = {
  date: string
  orders: number
  sales: number
}

export type TopSellingItem = {
  id: string
  name: string
  quantity: number
  revenue: number
}

export type Review = {
  id: string
  customer_name: string
  rating: number
  comment: string
  created_at: string
}

export type PerformanceMetrics = {
  average_rating: number
  total_reviews: number
  average_response_time: number
  average_delivery_time: number
  order_acceptance_rate: number
}
