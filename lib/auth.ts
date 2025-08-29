"use client"

import { signInWithEmailAndPassword, signOut, onAuthStateChanged, type User } from "firebase/auth"
import { doc, getDoc } from "firebase/firestore"
import { auth, db } from "./firebase"
import type { User as AppUser } from "./types"

export const loginWithEmailAndPassword = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    return userCredential.user
  } catch (error) {
    throw error
  }
}

export const logout = async () => {
  try {
    await signOut(auth)
  } catch (error) {
    throw error
  }
}

export const getCurrentUser = (): Promise<User | null> => {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe()
      resolve(user)
    })
  })
}

export const getUserProfile = async (uid: string): Promise<AppUser | null> => {
  try {
    const userDoc = await getDoc(doc(db, "restaurant_admins", uid))
    if (userDoc.exists()) {
      //console.log(userDoc.data().eatery_id)
      return userDoc.data() as AppUser
    }
    return null
  } catch (error) {
    console.error("Error fetching user profile:", error)
    return null
  }
}
