import * as admin from "firebase-admin"
import serviceAccount from './serviceAccount';

// Ensure the Firebase Admin SDK is only initialized once
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    })
    console.log("Firebase Admin SDK initialized successfully.")
  } catch (error) {
    console.error("Failed to initialize Firebase Admin SDK:", error)
    // It's crucial to handle this error, as server actions relying on it will fail.
    // In a real application, you might want to throw an error or log to an error reporting service.
  }
}

export const adminAuth = admin.auth()
export const adminDb = admin.firestore()
