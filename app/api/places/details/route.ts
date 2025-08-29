import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { place_id } = await request.json()

    if (!place_id) {
      return NextResponse.json({ error: "Place ID is required" }, { status: 400 })
    }

    const apiKey = "AIzaSyCvZ5bGmKRtw2RVXTpXeiQuL5U7VJommJ8"
    const apiUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place_id}&key=${apiKey}&fields=formatted_address,geometry,name`

    const response = await fetch(apiUrl)
    const data = await response.json()

    if (data.status === "OK" && data.result) {
      return NextResponse.json({
        success: true,
        result: data.result,
      })
    } else {
      return NextResponse.json({
        success: false,
        error: data.error_message || `API returned status: ${data.status}`,
      })
    }
  } catch (error) {
    console.error("Error in place details:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
