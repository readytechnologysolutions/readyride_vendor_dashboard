import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  addDoc,
  deleteDoc,
  setDoc,
} from "firebase/firestore"
import { db } from "./firebase"
import type {
  Order,
  Restaurant,
  MenuItem,
  FoodItem,
  Notification,
  SalesData,
  TopSellingItem,
  Review,
  PerformanceMetrics,
  User,
} from "./types"
import { SendSMS } from "../utils/sms"
import { createFirebaseUser } from "@/app/actions/user"

// Get app settings
export const getAppSettings = async () => {
  try {
    const settingsDoc = await getDoc(doc(db, "app_settings", "qAe9qZ8sC4YhxsEIXwBh"))
    if (settingsDoc.exists()) {
      return settingsDoc.data()
    }
    return null
  } catch (error) {
    console.error("Error fetching app settings:", error)
    return null
  }
}

// Calculate delivery fee using server-side Distance Matrix API
export const calculateDeliveryFee = async (
  vendorUid: string,
  userAddress: { lat: number; lon: number },
  baseFare: number,
  distanceRate: number,
  maxDistance: number,
): Promise<{
  totalDistance: number
  deliveryFee: number
  exceedsMaxDistance: boolean
  maxDistance: number
}> => {
  try {
    // Get restaurant coordinates
    const restaurant = await getRestaurant(vendorUid)
    if (
      !restaurant ||
      !restaurant.gps ||
      typeof restaurant.gps.lat !== "number" ||
      typeof restaurant.gps.lon !== "number"
    ) {
      console.error("Restaurant or its GPS coordinates not found or invalid for user:", vendorUid)
      throw new Error("Restaurant location data is missing or invalid. Cannot calculate delivery fee.")
    }

    const restaurantCoords = {
      lat: restaurant.gps.lat,
      lng: restaurant.gps.lon,
    }

    // Calculate distance using server-side Distance Matrix API
    const response = await fetch("/api/distance-matrix", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        origins: [restaurantCoords],
        destinations: [{ lat: userAddress.lat, lng: userAddress.lon }],
      }),
    })

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Failed to calculate distance")
    }

    const totalDistance = data.distance.value // Distance in meters

    console.log("Total distance calculated:", totalDistance)

    // Calculate delivery fee
    let fee = baseFare
    if (totalDistance > 3000) {
      const remainingDistance = totalDistance - 3000
      fee = baseFare + (remainingDistance / 1000) * distanceRate
    }

    const deliveryFee = Math.round(fee * 100) / 100
    const exceedsMaxDistance = totalDistance > maxDistance

    return {
      totalDistance: Math.round(totalDistance),
      deliveryFee,
      exceedsMaxDistance,
      maxDistance,
    }
  } catch (error) {
    console.error("Error calculating delivery fee:", error)
    return {
      totalDistance: 0,
      deliveryFee: baseFare,
      exceedsMaxDistance: true,
      maxDistance,
    }
  }
}

// Get orders (workaround for Firestore limitations on array of objects)
export const getOrders = async (userUid: string): Promise<Order[]> => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      console.error("Restaurant not found for user:", userUid)
      return []
    }

    // Fetch all deliveries
    const snapshot = await getDocs(collection(db, "deliveries"))

    const orders: Order[] = []

    snapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data()

      // Filter: Check if restaurant is in the locations array
      const hasEateryLocation =
        Array.isArray(data.locations) && data.locations.some((loc: any) => loc.eatery_id === restaurant.id)

      if (hasEateryLocation) {
        const restaurantOrderDetails = Array.isArray(data.order_details)
          ? data.order_details.filter((item: any) => item.eatery_id === restaurant.id)
          : []

        if (restaurantOrderDetails.length > 0) {
          // Get vendor-specific data from vendor_data object
          const vendorData = data.vendor_data?.[restaurant.id] || {}

          orders.push({
            ...data,
            id: docSnapshot.id,
            tracking_id: data.tracking_id || docSnapshot.id,
            order_details: restaurantOrderDetails,
            // Override with vendor-specific data if it exists, otherwise use global data for backward compatibility
            status: vendorData.status || data.status || "Pending",
            vendor_notes: vendorData.notes || data.vendor_notes || "",
            unavailable_items: vendorData.unavailable_items || [],
            rejection_reason: vendorData.rejection_reason || "",
            vendor_status_history: vendorData.status_history || [],
          } as Order)
        }
      }
    })

    return orders
  } catch (error) {
    console.error("Error fetching orders:", error)
    return []
  }
}

// Find or create user - updated to make email optional and send SMS
export const findOrCreateUser = async (customerInfo: {
  email?: string
  display_name: string
  phone_number: string
}): Promise<string> => {
  try {
    const usersRef = collection(db, "users")
    let existingUserUid: string | null = null

    // 1. Check by phone number first
    const phoneQuery = query(usersRef, where("phone_number", "==", customerInfo.phone_number))
    const phoneSnapshot = await getDocs(phoneQuery)

    if (!phoneSnapshot.empty) {
      existingUserUid = phoneSnapshot.docs[0].id
      console.log("User found by phone number in Firestore:", existingUserUid)
    } else if (customerInfo.email) {
      // 2. If not found by phone, and email is provided, check by email
      const emailQuery = query(usersRef, where("email", "==", customerInfo.email))
      const emailSnapshot = await getDocs(emailQuery)

      if (!emailSnapshot.empty) {
        existingUserUid = emailSnapshot.docs[0].id
        console.log("User found by email in Firestore:", existingUserUid)
      }
    }

    if (existingUserUid) {
      return existingUserUid
    }

    // User doesn't exist in Firestore, create new user
    console.log("User not found in Firestore, creating new account...")

    // Generate a temporary password for the app
    const tempPassword = Math.random().toString(36).slice(-8) + "Rr1!"

    let firebaseAuthUid: string | undefined
    let firestoreDocId: string

    // Attempt to create Firebase Auth user via Server Action
    const firebaseAuthCreationResult = await createFirebaseUser({
      email: customerInfo.email || undefined,
      phoneNumber: customerInfo.phone_number,
      password: tempPassword,
    })

    if (firebaseAuthCreationResult.success && firebaseAuthCreationResult.uid) {
      firebaseAuthUid = firebaseAuthCreationResult.uid
      console.log("Firebase Auth user created via Server Action:", firebaseAuthUid)
      firestoreDocId = firebaseAuthUid
      await setDoc(doc(db, "users", firestoreDocId), {
        email: customerInfo.email || null,
        display_name: customerInfo.display_name,
        phone_number: customerInfo.phone_number,
        photo_url: "",
        device: "manual_order",
        device_id: "manual_order",
        created_time: new Date().toLocaleDateString("en-GB"),
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
        app_password: tempPassword,
      })
      console.log("Firestore user document created with Firebase Auth UID:", firestoreDocId)
    } else {
      console.error("Failed to create Firebase Auth user:", firebaseAuthCreationResult.error)
      throw new Error(firebaseAuthCreationResult.error || "Failed to create user in Firebase Authentication.")
    }

    // Send SMS with default password
    const smsMessage = `Welcome to Ready Ride! Your account has been created. Download our app and log in with your phone number and password: ${tempPassword}. Change your password after logging in. https://play.google.com/store/apps/details?id=app.readyride`
    const smsResult = await SendSMS(customerInfo.phone_number, smsMessage)

    if (smsResult.success) {
      console.log("SMS sent successfully to new user.")
    } else {
      console.error("Failed to send SMS to new user:", smsResult.message)
    }

    return firestoreDocId
  } catch (error) {
    console.error("Error finding or creating user:", error)
    throw error
  }
}

// Create manual order
export const createManualOrder = async (
  vendorUid: string,
  orderData: {
    customerUid: string
    customerInfo: {
      email?: string
      display_name: string
      phone_number: string
    }
    orderItems: Array<{
      menuItemId: string
      menuItemName: string
      foodItemId: string
      foodItemName: string
      quantity: number
      price: number
    }>
    deliveryAddress: {
      address: string
      lat: number
      lng: number
    }
    specialInstructions: string
    deliveryFee: number
    deliveryDistance: number
    subtotal: number
    total: number
  },
) => {
  try {
    const restaurant = await getRestaurant(vendorUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    const now = new Date()
    const trackingId = `OD${Math.floor(Math.random() * 100000)}`

    // Transform order items to match Firebase structure
    const orderDetails = orderData.orderItems.map((item, index) => ({
      id: `item_${index + 1}`,
      food_id: item.foodItemId,
      food_name: item.foodItemName,
      name: item.foodItemName,
      description: "",
      eatery_id: restaurant.id,
      price: item.price,
      quantity: item.quantity,
      required: 1,
    }))

    // Create the order document with vendor-specific data structure
    const orderDoc = {
      tracking_id: trackingId,
      uid: orderData.customerUid,
      status: "Pending", // Global status
      order_type: "Order",
      paid: false,
      shown: false,
      promo: 0,
      delivery_fee: orderData.deliveryFee,
      total_amount: orderData.total,
      collect_time: "",
      special_instructions: orderData.specialInstructions,
      createTime: now.toISOString(),
      updateTime: now.toISOString(),
      created_date:
        now.toLocaleDateString("en-GB") +
        " " +
        now.toLocaleTimeString("en-GB", {
          hour12: true,
          hour: "2-digit",
          minute: "2-digit",
        }),

      // Customer/receiver information
      receiver: {
        name: orderData.customerInfo.display_name,
        contact: orderData.customerInfo.phone_number,
        location: orderData.deliveryAddress.address,
        lat: orderData.deliveryAddress.lat,
        lon: orderData.deliveryAddress.lng,
        rid: orderData.customerUid,
      },

      // Restaurant location
      locations: [
        {
          name: restaurant.name,
          contact: restaurant.contact,
          location: restaurant.address,
          eatery_id: restaurant.id,
          lat: restaurant.gps.lat,
          lon: restaurant.gps.lon,
          note: "",
        },
      ],

      // Order details
      order_details: orderDetails,

      // Payment method (manual orders are typically cash)
      payment_method: {
        account: "cash",
      },

      // Mock rider info (would be assigned later)
      rider: {
        name: "",
        contact: "",
        rid: "",
      },

      // Map data with calculated distance
      map_data: {
        total_distance: orderData.deliveryDistance,
        total_distance_text: `${(orderData.deliveryDistance / 1000).toFixed(1)} km`,
        total_duration: `${Math.round((orderData.deliveryDistance / 1000) * 3)} minutes`,
        total_seconds: Math.round((orderData.deliveryDistance / 1000) * 3 * 60),
      },

      // Vendor-specific data structure
      vendor_data: {
        [restaurant.id]: {
          status: "Pending",
          notes: "",
          unavailable_items: [],
          rejection_reason: "",
          status_history: [
            {
              status: "Pending",
              timestamp: now.toISOString(),
              updated_by: vendorUid,
            },
          ],
        },
      },
    }

    // Add the order to Firestore
    await addDoc(collection(db, "deliveries"), orderDoc)
  } catch (error) {
    console.error("Error creating manual order:", error)
    throw error
  }
}

// Update order status for specific vendor - FIXED VERSION WITH SMS AND MULTI-VENDOR PICKUP LOGIC
export const updateOrderStatus = async (orderId: string, status: string, vendorUid?: string) => {
  console.log("updateOrderStatus: ", orderId, status, vendorUid)
  try {
    if (!vendorUid) {
      throw new Error("Vendor UID is required for status updates")
    }

    const restaurant = await getRestaurant(vendorUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    const orderRef = doc(db, "deliveries", orderId)
    const orderDoc = await getDoc(orderRef)

    if (!orderDoc.exists()) {
      throw new Error("Order not found")
    }

    const orderData = orderDoc.data()

    // Get existing vendor_data or create new structure
    const existingVendorData = orderData.vendor_data || {}
    const currentVendorData = existingVendorData[restaurant.id] || {
      status: orderData.status || "Pending", // Use global status as fallback
      notes: orderData.vendor_notes || "",
      unavailable_items: [],
      rejection_reason: "",
      status_history: [],
    }

    // Update vendor-specific data
    const updatedVendorData = {
      ...currentVendorData,
      status: status,
      status_history: [
        ...(currentVendorData.status_history || []),
        {
          status: status,
          timestamp: new Date().toISOString(),
          updated_by: vendorUid,
        },
      ],
    }

    // Create the complete vendor_data object
    const completeVendorData = {
      ...existingVendorData,
      [restaurant.id]: updatedVendorData,
    }

    console.log("Updating order with vendor_data:", completeVendorData)

    // Prepare the update object
    const updateData = {
      vendor_data: completeVendorData,
      updateTime: new Date().toISOString(),
    }

    // Special logic for "Pickup" status - check if all vendors are ready
    if (status === "Pickup" || status === "ready_for_pickup") {
      // Get all eateries involved in this order
      const orderLocations = orderData.locations || []
      const allEateryIds = orderLocations.map((location) => location.eatery_id).filter(Boolean)

      console.log("All eatery IDs in order:", allEateryIds)
      console.log("Current vendor data:", completeVendorData)

      if (allEateryIds.length === 1) {
        // Single vendor order - update global status immediately
        console.log("Single vendor order - updating global status to Pickup")
        updateData.status = "Pickup"
      } else if (allEateryIds.length > 1) {
        // Multi-vendor order - check if all vendors have "Pickup" status
        const allVendorsReady = allEateryIds.every((eateryId) => {
          const vendorStatus = completeVendorData[eateryId]?.status
          return vendorStatus === "Pickup" || vendorStatus === "ready_for_pickup"
        })

        console.log("Multi-vendor order - all vendors ready:", allVendorsReady)

        if (allVendorsReady) {
          // All vendors are ready - update global status
          console.log("All vendors ready - updating global status to Pickup")
          updateData.status = "Pickup"
        } else {
          console.log("Not all vendors ready - keeping current global status")
          // Don't update global status yet
        }
      }
    }

    // Update the order document
    await updateDoc(orderRef, updateData)

    // Send SMS to customer for all status updates
    try {
      const customerPhone = orderData.receiver?.contact
      if (customerPhone) {
        let smsMessage = ""

        switch (status.toLowerCase()) {
          case "confirmed":
          case "accepted":
            smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} has been confirmed and is being prepared. We'll notify you when it's ready!`
            break
          case "preparing":
            smsMessage = `Good news! Your order ${orderData.tracking_id} from ${restaurant.name} is now being prepared. Estimated time: 15-20 minutes.`
            break
          case "prepared":
            smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} has been prepared`
            break
          case "pickup":
          case "ready_for_pickup":
            smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} is ready for pickup! A rider will collect it soon.`
            break
          case "completed":
          case "delivered":
            smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} has been completed. Thank you for choosing Ready Ride!`
            break
          case "rejected":
          case "cancelled":
            smsMessage = `Unfortunately, your order ${orderData.tracking_id} from ${restaurant.name} has been ${status.toLowerCase()}. Please contact support for assistance.`
            break
          default:
            smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} status has been updated to: ${status}`
        }

        const smsResult = await SendSMS(customerPhone, smsMessage)
        if (smsResult.success) {
          console.log("SMS sent to customer for status update:", status)
        } else {
          console.error("Failed to send SMS to customer:", smsResult.message)
        }
      }
    } catch (smsError) {
      console.error("Error sending SMS to customer:", smsError)
    }

    // Send SMS to admin when order is ready for pickup (only when global status is updated)
    if ((status === "Pickup" || status === "ready_for_pickup") && updateData.status === "Pickup") {
      try {
        const appSettings = await getAppSettings()
        if (appSettings?.support_contact) {
          const smsMessage = `Order ${orderData.tracking_id} is ready for pickup from all restaurants. Customer: ${orderData.receiver.name} (${orderData.receiver.contact}). Address: ${orderData.receiver.location}`
          await SendSMS(appSettings.support_contact, smsMessage)
          console.log("SMS sent to admin for pickup notification")
        }
      } catch (smsError) {
        console.error("Error sending SMS to admin:", smsError)
      }
    }
  } catch (error) {
    console.error("Error updating order status:", error)
    throw error
  }
}

// Update order availability information for specific vendor - FIXED VERSION WITH SMS
export const updateOrderAvailability = async (
  orderId: string,
  unavailableItems: string[],
  rejectionReason?: string,
  vendorUid?: string,
) => {
  try {
    if (!vendorUid) {
      throw new Error("Vendor UID is required for availability updates")
    }

    const restaurant = await getRestaurant(vendorUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    const orderRef = doc(db, "deliveries", orderId)
    const orderDoc = await getDoc(orderRef)

    if (!orderDoc.exists()) {
      throw new Error("Order not found")
    }

    const orderData = orderDoc.data()

    // Get existing vendor_data or create new structure
    const existingVendorData = orderData.vendor_data || {}
    const currentVendorData = existingVendorData[restaurant.id] || {
      status: orderData.status || "Pending",
      notes: orderData.vendor_notes || "",
      unavailable_items: [],
      rejection_reason: "",
      status_history: [],
    }

    const updatedVendorData = {
      ...currentVendorData,
      unavailable_items: unavailableItems,
      rejection_reason: rejectionReason || "",
      status: rejectionReason ? "Rejected" : currentVendorData.status,
      status_history: [
        ...(currentVendorData.status_history || []),
        {
          status: rejectionReason ? "Rejected" : "Availability Updated",
          timestamp: new Date().toISOString(),
          updated_by: vendorUid,
          note: rejectionReason || `${unavailableItems.length} items marked unavailable`,
        },
      ],
    }

    // Create the complete vendor_data object
    const completeVendorData = {
      ...existingVendorData,
      [restaurant.id]: updatedVendorData,
    }

    await updateDoc(orderRef, {
      vendor_data: completeVendorData,
      updateTime: new Date().toISOString(),
    })

    // Send SMS to customer about availability updates
    try {
      const customerPhone = orderData.receiver?.contact
      if (customerPhone) {
        let smsMessage = ""

        if (rejectionReason) {
          smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} has been rejected. Reason: ${rejectionReason}. Please contact support for assistance.`
        } else if (unavailableItems.length > 0) {
          smsMessage = `Update on your order ${orderData.tracking_id} from ${restaurant.name}: Some items are unavailable (${unavailableItems.join(", ")}). The restaurant will contact you shortly.`
        } else {
          smsMessage = `Your order ${orderData.tracking_id} from ${restaurant.name} availability has been updated. The restaurant will contact you if needed.`
        }

        const smsResult = await SendSMS(customerPhone, smsMessage)
        if (smsResult.success) {
          console.log("SMS sent to customer for availability update")
        } else {
          console.error("Failed to send SMS to customer:", smsResult.message)
        }
      }
    } catch (smsError) {
      console.error("Error sending SMS to customer:", smsError)
    }
  } catch (error) {
    console.error("Error updating order availability:", error)
    throw error
  }
}

// Add order note for specific vendor - FIXED VERSION
export const addOrderNote = async (orderId: string, note: string, vendorUid?: string) => {
  try {
    if (!vendorUid) {
      throw new Error("Vendor UID is required for adding notes")
    }

    const restaurant = await getRestaurant(vendorUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    const orderRef = doc(db, "deliveries", orderId)
    const orderDoc = await getDoc(orderRef)

    if (!orderDoc.exists()) {
      throw new Error("Order not found")
    }

    const orderData = orderDoc.data()

    // Get existing vendor_data or create new structure
    const existingVendorData = orderData.vendor_data || {}
    const currentVendorData = existingVendorData[restaurant.id] || {
      status: "Pending",
      notes: "",
      unavailable_items: [],
      rejection_reason: "",
      status_history: [],
    }

    const updatedVendorData = {
      ...currentVendorData,
      notes: note,
      status_history: [
        ...(currentVendorData.status_history || []),
        {
          status: "Note Added",
          timestamp: new Date().toISOString(),
          updated_by: vendorUid,
          note: note,
        },
      ],
    }

    // Create the complete vendor_data object
    const completeVendorData = {
      ...existingVendorData,
      [restaurant.id]: updatedVendorData,
    }

    await updateDoc(orderRef, {
      vendor_data: completeVendorData,
      updateTime: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error adding order note:", error)
    throw error
  }
}

// Update restaurant working hours
export const updateRestaurantWorkingHours = async (userUid: string, workingHours: any) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    await updateDoc(doc(db, "eateries", restaurant.id), {
      working_hours: workingHours,
      updateTime: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error updating restaurant working hours:", error)
    throw error
  }
}

// Get restaurant admin settings
export const getRestaurantAdminSettings = async (userUid: string) => {
  try {
    const adminDoc = await getDoc(doc(db, "restaurant_admins", userUid))
    if (adminDoc.exists()) {
      return adminDoc.data()
    }
    return null
  } catch (error) {
    console.error("Error fetching restaurant admin settings:", error)
    return null
  }
}

// Update notification settings in restaurant_admins document
export const updateNotificationSettings = async (
  userUid: string,
  settings: {
    order_notifications: boolean
    email_notifications: boolean
    sound_notifications: boolean
  },
) => {
  try {
    await updateDoc(doc(db, "restaurant_admins", userUid), {
      notification_settings: settings,
      updateTime: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error updating notification settings:", error)
    throw error
  }
}

// Update restaurant status settings in restaurant_admins document
export const updateRestaurantStatusSettings = async (
  userUid: string,
  settings: {
    restaurant_open: boolean
    auto_accept: boolean
  },
) => {
  try {
    await updateDoc(doc(db, "restaurant_admins", userUid), {
      restaurant_status: settings,
      updateTime: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error updating restaurant status settings:", error)
    throw error
  }
}

// Get restaurant data by uid (fetching eatery_id from restaurant_admins)
export const getRestaurant = async (uid: string): Promise<(Restaurant & { id: string }) | null> => {
  try {
    console.log("Attempting to fetch admin document for UID:", uid)
    const adminRef = doc(db, "restaurant_admins", uid)
    const adminSnapshot = await getDoc(adminRef)

    if (!adminSnapshot.exists()) {
      console.warn("Admin document not found for UID:", uid)
      return null
    }

    const adminData = adminSnapshot.data()
    console.log("Admin document data:", adminData)

    const { eatery_id } = adminData
    if (!eatery_id) {
      console.warn("Eatery ID not found in admin document for UID:", uid)
      return null
    }
    console.log("Retrieved eatery_id:", eatery_id)

    const eateryRef = doc(db, "eateries", eatery_id)
    const eaterySnapshot = await getDoc(eateryRef)

    if (eaterySnapshot.exists()) {
      const restaurantData = { ...eaterySnapshot.data(), id: eaterySnapshot.id } as Restaurant & { id: string }
      console.log("Restaurant document found:", restaurantData)
      if (
        !restaurantData.gps ||
        typeof restaurantData.gps.lat !== "number" ||
        typeof restaurantData.gps.lon !== "number"
      ) {
        console.warn("Restaurant GPS data is missing or invalid for Eatery ID:", eatery_id, restaurantData.gps)
        return null
      }
      return restaurantData
    }

    console.warn("Restaurant document not found for Eatery ID:", eatery_id)
    return null
  } catch (error) {
    console.error("Error fetching restaurant:", error)
    return null
  }
}

// Update the getMenuItems function to first get the restaurant ID
export const getMenuItems = async (userUid: string): Promise<(MenuItem & { id: string })[]> => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      console.error("Restaurant not found for user:", userUid)
      return []
    }

    const menuQuery = query(collection(db, "eateries", restaurant.id, "menu_items"), orderBy("name"))
    const snapshot = await getDocs(menuQuery)
    const items: (MenuItem & { id: string })[] = []
    snapshot.forEach((docSnapshot) => {
      items.push({ ...docSnapshot.data(), id: docSnapshot.id } as MenuItem & { id: string })
    })
    return items
  } catch (error) {
    console.error("Error fetching menu items:", error)
    return []
  }
}

// Update addMenuItem function
export const addMenuItem = async (userUid: string, item: Omit<MenuItem, "createTime" | "updateTime">) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    const now = new Date().toISOString()
    await addDoc(collection(db, "eateries", restaurant.id, "menu_items"), {
      ...item,
      createTime: now,
      updateTime: now,
    })
  } catch (error) {
    console.error("Error adding menu item:", error)
    throw error
  }
}

// Update updateMenuItem function
export const updateMenuItem = async (userUid: string, itemId: string, updates: Partial<MenuItem>) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    await updateDoc(doc(db, "eateries", restaurant.id, "menu_items", itemId), {
      ...updates,
      updateTime: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error updating menu item:", error)
    throw error
  }
}

// Update deleteMenuItem function
export const deleteMenuItem = async (userUid: string, itemId: string) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    await deleteDoc(doc(db, "eateries", restaurant.id, "menu_items", itemId))
  } catch (error) {
    console.error("Error deleting menu item:", error)
    throw error
  }
}

// Update getFoodItems function similarly
export const getFoodItems = async (userUid: string, menuItemId: string): Promise<(FoodItem & { id: string })[]> => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      console.error("Restaurant not found for user:", userUid)
      return []
    }

    const foodQuery = query(
      collection(db, "eateries", restaurant.id, "menu_items", menuItemId, "food_items"),
      orderBy("name"),
    )
    const snapshot = await getDocs(foodQuery)
    const items: (FoodItem & { id: string })[] = []
    snapshot.forEach((docSnapshot) => {
      items.push({ ...docSnapshot.data(), id: docSnapshot.id } as FoodItem & { id: string })
    })
    return items
  } catch (error) {
    console.error("Error fetching food items:", error)
    return []
  }
}

// Update addFoodItem function
export const addFoodItem = async (
  userUid: string,
  menuItemId: string,
  item: Omit<FoodItem, "createTime" | "updateTime">,
) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    const now = new Date().toISOString()
    await addDoc(collection(db, "eateries", restaurant.id, "menu_items", menuItemId, "food_items"), {
      ...item,
      createTime: now,
      updateTime: now,
    })
  } catch (error) {
    console.error("Error adding food item:", error)
    throw error
  }
}

// Update updateFoodItem function
export const updateFoodItem = async (
  userUid: string,
  menuItemId: string,
  itemId: string,
  updates: Partial<FoodItem>,
) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    await updateDoc(doc(db, "eateries", restaurant.id, "menu_items", menuItemId, "food_items", itemId), {
      ...updates,
      updateTime: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error updating food item:", error)
    throw error
  }
}

// Update deleteFoodItem function
export const deleteFoodItem = async (userUid: string, menuItemId: string, itemId: string) => {
  try {
    const restaurant = await getRestaurant(userUid)
    if (!restaurant) {
      throw new Error("Restaurant not found")
    }

    await deleteDoc(doc(db, "eateries", restaurant.id, "menu_items", menuItemId, "food_items", itemId))
  } catch (error) {
    console.error("Error deleting food item:", error)
    throw error
  }
}

// Calculate sales data from orders - Updated to use actual Firebase data structure
export const calculateSalesData = (orders: Order[]): SalesData[] => {
  const salesMap = new Map<string, { orders: number; sales: number }>()

  if (!Array.isArray(orders)) {
    return []
  }

  orders.forEach((order) => {
    const date = new Date(order.createTime).toISOString().split("T")[0]
    const existing = salesMap.get(date) || { orders: 0, sales: 0 }

    const orderRevenue = Array.isArray(order.order_details)
      ? order.order_details.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0)
      : 0

    salesMap.set(date, {
      orders: existing.orders + 1,
      sales: existing.sales + orderRevenue,
    })
  })

  return Array.from(salesMap.entries())
    .map(([date, data]) => ({
      date,
      ...data,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-7)
}

// Calculate top selling items from orders - Updated to use actual Firebase data structure
export const calculateTopSellingItems = (orders: Order[]): TopSellingItem[] => {
  const itemsMap = new Map<string, { name: string; quantity: number; revenue: number }>()

  if (!Array.isArray(orders)) {
    return []
  }

  orders.forEach((order) => {
    if (Array.isArray(order.order_details)) {
      order.order_details.forEach((item) => {
        const existing = itemsMap.get(item.food_id) || { name: item.food_name, quantity: 0, revenue: 0 }
        itemsMap.set(item.food_id, {
          name: item.food_name,
          quantity: existing.quantity + (item.quantity || 0),
          revenue: existing.revenue + (item.price || 0) * (item.quantity || 0),
        })
      })
    }
  })

  return Array.from(itemsMap.entries())
    .map(([id, data]) => ({
      id,
      ...data,
    }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
}

// Calculate performance metrics from orders - Updated to use actual Firebase data structure
export const calculatePerformanceMetrics = (orders: Order[]): PerformanceMetrics => {
  if (!Array.isArray(orders)) {
    return {
      average_rating: 4.7,
      total_reviews: 0,
      average_response_time: 2.5,
      average_delivery_time: 0,
      order_acceptance_rate: 0,
    }
  }

  const completedOrders = orders.filter((order) => order.status === "Completed" || order.status === "delivered")
  const totalOrders = orders.length
  const acceptedOrders = orders.filter((order) => order.status !== "rejected" && order.status !== "cancelled").length

  const avgResponseTime = 2.5

  const avgDeliveryTime =
    orders.length > 0
      ? orders.reduce((sum, order) => {
          const duration = order.map_data?.total_duration || "0 minutes"
          const minutes = Number.parseInt(duration.split(" ")[0]) || 0
          return sum + minutes
        }, 0) / orders.length
      : 0

  return {
    average_rating: 4.7,
    total_reviews: completedOrders.length,
    average_response_time: avgResponseTime,
    average_delivery_time: Math.round(avgDeliveryTime),
    order_acceptance_rate: totalOrders > 0 ? acceptedOrders / totalOrders : 0,
  }
}

// Get notifications (simplified - would be from Firebase in real app)
export const getNotifications = (): Notification[] => {
  return []
}

// Get reviews (simplified - would be from Firebase in real app)
export const getReviews = (): Review[] => {
  return []
}

// Get current user's restaurant data
export async function getCurrentRestaurant(uid: string): Promise<Restaurant | null> {
  try {
    const restaurantDoc = await getDoc(doc(db, "eateries", uid))
    if (restaurantDoc.exists()) {
      return { uid, ...restaurantDoc.data() } as Restaurant
    }
    return null
  } catch (error) {
    console.error("Error fetching restaurant:", error)
    return null
  }
}

// Get user data
export async function getUserData(uid: string): Promise<User | null> {
  try {
    const userDoc = await getDoc(doc(db, "users", uid))
    if (userDoc.exists()) {
      return { uid, ...userDoc.data() } as User
    }
    return null
  } catch (error) {
    console.error("Error fetching user data:", error)
    return null
  }
}
