"use server"

import { adminAuth, type admin } from "@/lib/firebaseAdmin"

interface CreateFirebaseUserResult {
  success: boolean
  uid?: string
  error?: string
}

interface ChangePasswordResult {
  success: boolean
  error?: string
}

export async function createFirebaseUser({
  email,
  phoneNumber,
  password,
}: {
  email?: string
  phoneNumber: string
  password?: string // Password is optional if only phone number is used
}): Promise<CreateFirebaseUserResult> {
  try {
    let formattedPhoneNumber = phoneNumber
    // Check if it's a Ghanaian local number (starts with 0 and is 10 digits long)
    if (formattedPhoneNumber.startsWith("0") && formattedPhoneNumber.length === 10) {
      formattedPhoneNumber = `+233${formattedPhoneNumber.substring(1)}`
    } else if (!formattedPhoneNumber.startsWith("+")) {
      // If it doesn't start with '+' and is not a local Ghanaian number,
      // assume it's missing the country code and prepend +233 as a default.
      // This is a fallback and might need more robust internationalization if needed.
      formattedPhoneNumber = `+233${formattedPhoneNumber}`
    }

    const userProperties: admin.auth.CreateRequest = {
      phoneNumber: formattedPhoneNumber, // Use the formatted phone number
      displayName: "Customer",
      password: password,
      email: email,
      emailVerified: false,
      disabled: false,
    }

    // Remove undefined properties to avoid Firebase Admin SDK errors
    if (!email) delete userProperties.email
    if (!password) delete userProperties.password

    const userRecord = await adminAuth.createUser(userProperties)
    console.log("Successfully created new Firebase Auth user:", userRecord.uid)
    return { success: true, uid: userRecord.uid }
  } catch (error: any) {
    console.error("Error creating new Firebase Auth user:", error)
    return { success: false, error: error.message }
  }
}

export async function changeUserPassword({
  uid,
  newPassword,
}: {
  uid: string
  newPassword: string
}): Promise<ChangePasswordResult> {
  try {
    // Validate password strength
    if (newPassword.length < 6) {
      return { success: false, error: "Password must be at least 6 characters long" }
    }

    // Update the user's password in Firebase Auth
    await adminAuth.updateUser(uid, {
      password: newPassword,
    })

    console.log("Successfully updated password for user:", uid)
    return { success: true }
  } catch (error: any) {
    console.error("Error updating user password:", error)
    return { success: false, error: error.message }
  }
}
