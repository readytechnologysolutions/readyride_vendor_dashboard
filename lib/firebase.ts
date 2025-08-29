import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyC0Ypu_qwbzYDyFfYtWLLVH2SZI88AK7bg",
  authDomain: "ready-ride.firebaseapp.com",
  databaseURL: "https://ready-ride-default-rtdb.firebaseio.com",
  projectId: "ready-ride",
  storageBucket: "ready-ride.appspot.com",
  messagingSenderId: "523639096283",
  appId: "1:523639096283:web:db8b60be89d2addc0f1dfe",
  measurementId: "G-BBVGL61Y7E",
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app)

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app)

export default app
