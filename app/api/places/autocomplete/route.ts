import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("query")

    if (!query) {
      return NextResponse.json({ error: "Query parameter is required" }, { status: 400 })
    }

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "AIzaSyCvZ5bGmKRtw2RVXTpXeiQuL5U7VJommJ8"

    // Construct the URL exactly as it works in the browser
    const apiUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${apiKey}&components=country:gh`

    console.log("Making request to:", apiUrl.replace(apiKey, "***API_KEY***"))

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      console.error("HTTP Error:", response.status, response.statusText)
      return NextResponse.json(
        {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
        },
        { status: response.status },
      )
    }

    const data = await response.json()
    console.log("API Response status:", data.status)

    if (data.status === "OK") {
      return NextResponse.json({
        success: true,
        predictions: data.predictions || [],
      })
    } else if (data.status === "ZERO_RESULTS") {
      return NextResponse.json({
        success: true,
        predictions: [],
        message: "No predictions found",
      })
    } else if (data.status === "REQUEST_DENIED") {
      console.error("API Key issue:", data.error_message)
      return NextResponse.json(
        {
          success: false,
          error: "API access denied. Please check API key configuration.",
        },
        { status: 403 },
      )
    } else if (data.status === "INVALID_REQUEST") {
      console.error("Invalid request:", data.error_message)
      return NextResponse.json(
        {
          success: false,
          error: data.error_message || "Invalid request parameters",
        },
        { status: 400 },
      )
    } else {
      console.error("Google Places API error:", data)
      return NextResponse.json(
        {
          success: false,
          error: data.error_message || `API returned status: ${data.status}`,
        },
        { status: 500 },
      )
    }
  } catch (error) {
    console.error("Error in places autocomplete:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
