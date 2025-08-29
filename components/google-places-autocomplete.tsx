"use client"

import { useState, useRef } from "react"
import { MapPin, Search, AlertCircle } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface GooglePlacesAutocompleteProps {
  onAddressSelect: (address: string, lat: number, lng: number) => void
  placeholder?: string
}

interface PlacePrediction {
  place_id: string
  description: string
  structured_formatting: {
    main_text: string
    secondary_text: string
  }
}

export function GooglePlacesAutocomplete({
  onAddressSelect,
  placeholder = "Search for an address in Ghana...",
}: GooglePlacesAutocompleteProps) {
  const [query, setQuery] = useState("")
  const [predictions, setPredictions] = useState<PlacePrediction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showPredictions, setShowPredictions] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<NodeJS.Timeout>()

  const searchPlaces = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setPredictions([])
      setError(null)
      return
    }

    // Don't search for very short queries
    if (searchQuery.trim().length < 2) {
      setPredictions([])
      setError(null)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      console.log("Searching for:", searchQuery)

      const response = await fetch(`/api/places/autocomplete?query=${encodeURIComponent(searchQuery)}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      })

      console.log("Response status:", response.status)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("Response data:", data)

      if (data.success) {
        setPredictions(data.predictions || [])
        if (data.predictions?.length === 0) {
          setError("No addresses found. Try a different search term.")
        }
      } else {
        setPredictions([])
        setError(data.error || "Failed to search addresses")
        console.error("Places API error:", data.error)
      }
    } catch (error) {
      console.error("Error searching places:", error)
      setPredictions([])
      setError(`Network error: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (value: string) => {
    setQuery(value)
    setShowPredictions(true)
    setError(null)

    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    // Debounce search
    debounceRef.current = setTimeout(() => {
      searchPlaces(value)
    }, 300)
  }

  const handlePlaceSelect = async (prediction: PlacePrediction) => {
    try {
      setIsLoading(true)
      setError(null)

      console.log("Getting details for place:", prediction.place_id)

      const response = await fetch("/api/places/details", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ place_id: prediction.place_id }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("Place details response:", data)

      if (data.success && data.result) {
        const { geometry, formatted_address } = data.result
        const lat = geometry.location.lat
        const lng = geometry.location.lng

        setQuery(formatted_address)
        setShowPredictions(false)
        setPredictions([])
        onAddressSelect(formatted_address, lat, lng)
      } else {
        setError("Failed to get address details. Please try another address.")
        console.error("Place details error:", data.error)
      }
    } catch (error) {
      console.error("Error getting place details:", error)
      setError(`Failed to get address details: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputFocus = () => {
    if (predictions.length > 0) {
      setShowPredictions(true)
    }
  }

  const handleInputBlur = () => {
    // Delay hiding predictions to allow for clicks
    setTimeout(() => {
      setShowPredictions(false)
    }, 200)
  }

  const clearSearch = () => {
    setQuery("")
    setPredictions([])
    setError(null)
    setShowPredictions(false)
  }

  return (
    <div className="relative space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          className="pl-10 pr-10"
        />
        {query && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
            onClick={clearSearch}
          >
            ×
          </Button>
        )}
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {showPredictions && predictions.length > 0 && (
        <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto shadow-lg">
          <div className="p-1">
            {predictions.map((prediction) => (
              <Button
                key={prediction.place_id}
                variant="ghost"
                className="w-full justify-start h-auto p-3 text-left hover:bg-muted"
                onClick={() => handlePlaceSelect(prediction)}
              >
                <MapPin className="h-4 w-4 mr-2 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{prediction.structured_formatting.main_text}</div>
                  <div className="text-sm text-muted-foreground truncate">
                    {prediction.structured_formatting.secondary_text}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </Card>
      )}

      {showPredictions && predictions.length === 0 && query.length >= 2 && !isLoading && !error && (
        <Card className="absolute top-full left-0 right-0 z-50 mt-1 p-4 text-center text-muted-foreground">
          No addresses found. Try a different search term.
        </Card>
      )}
    </div>
  )
}
