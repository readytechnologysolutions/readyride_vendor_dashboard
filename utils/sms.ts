export async function SendSMS(phoneNumber: string, message: string): Promise<{ success: boolean; message?: string }> {
  const url = "https://sms.smsnotifygh.com/smsapi"
  const apiKey = "1bbc25e4-d7f4-4152-be53-4b2081fc69ab" 
  const senderId = "Ready Ride"

  if (!apiKey) {
    console.error("SMS_NOTIFY_GH_API_KEY is not set.")
    return { success: false, message: "SMS API key is missing." }
  }

  // Construct query parameters
  const params = new URLSearchParams({
    key: apiKey,
    to: phoneNumber,
    msg: message,
    sender_id: senderId,
  })
  const fullUrl = `${url}?${params.toString()}`

  console.log("Sending SMS via GET request:", fullUrl)

  try {
    const response = await fetch(fullUrl)
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }
    const resultText = await response.text() // read as plain text
    console.log("SMS API Response:", resultText)

    // Optionally: simple success check (customize this to match actual API response format)
    const success = resultText.toLowerCase().includes("success")
    return {
      success,
      message: resultText,
    }
  } catch (error: any) {
    console.error("SMS send failed:", error.message)
    return {
      success: false,
      message: `Failed to send SMS: ${error.message}`,
    }
  }
}
