import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
  }).format(amount)
}

// Accepts Date | string | Firestore Timestamp | null | undefined
export function formatDate(input: unknown): string {
  if (!input) return ""

  let date: Date | null = null

  // Firestore Timestamp has a toDate() method
  if (typeof input === "object" && input !== null && "toDate" in input && typeof (input as any).toDate === "function") {
    date = (input as { toDate: () => Date }).toDate()
  } else if (input instanceof Date) {
    date = input
  } else if (typeof input === "string") {
    const parsed = new Date(input)
    if (!isNaN(parsed.getTime())) {
      date = parsed
    }
  }

  if (!date) return ""

  return new Intl.DateTimeFormat("en-GH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).format(date)
}
