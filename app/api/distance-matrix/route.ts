import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { origins, destinations } = await request.json()

    if (!origins || !destinations || !Array.isArray(origins) || !Array.isArray(destinations)) {
      return NextResponse.json(
        {
          error: "Origins and destinations arrays are required",
        },
        { status: 400 },
      )
    }

    if (origins.length === 0 || destinations.length === 0) {
      return NextResponse.json(
        {
          error: "Origins and destinations cannot be empty",
        },
        { status: 400 },
      )
    }

    const apiKey = "AIzaSyCvZ5bGmKRtw2RVXTpXeiQuL5U7VJommJ8"

    // Format coordinates for the API
    const originsStr = origins.map((coord: { lat: number; lng: number }) => `${coord.lat},${coord.lng}`).join("|")
    const destinationsStr = destinations
      .map((coord: { lat: number; lng: number }) => `${coord.lat},${coord.lng}`)
      .join("|")

    const apiUrl = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originsStr}&destinations=${destinationsStr}&key=${apiKey}&mode=driving&units=metric&avoid=tolls`

    const response = await fetch(apiUrl)
    const data = await response.json()

    if (data.status === "OK") {
      // Extract the first route's distance and duration
      const element = data.rows[0]?.elements[0]

      if (element && element.status === "OK") {
        return NextResponse.json({
          success: true,
          distance: element.distance,
          duration: element.duration,
          data: data, // Include full response for debugging
        })
      } else {
        return NextResponse.json({
          success: false,
          error: `No route found: ${element?.status || "Unknown error"}`,
        })
      }
    } else {
      return NextResponse.json({
        success: false,
        error: data.error_message || `API returned status: ${data.status}`,
      })
    }
  } catch (error) {
    console.error("Error in distance matrix:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
