"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Plus } from 'lucide-react'
import { useToast } from "@/components/ui/use-toast"

type BusinessStatus = "open_with_hours" | "open_no_hours" | "temporarily_closed" | "permanently_closed"

type DaySchedule = {
  day: string
  closed: boolean
  open_time: string // Changed from openTime
  close_time: string // Changed from closeTime
  is_24_hours: boolean // Changed from is24Hours
}

type WorkingHoursSettings = {
  businessStatus: BusinessStatus
  schedule: DaySchedule[]
}

const DAYS_OF_WEEK = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
]

const PRESET_SCHEDULES = {
  monday_friday: {
    label: "Monday - Friday",
    days: ["monday", "tuesday", "wednesday", "thursday", "friday"],
  },
  monday_sunday: {
    label: "Monday - Sunday",
    days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
  },
  custom: {
    label: "Custom Schedule",
    days: [],
  },
}

interface WorkingHoursSettingsProps {
  initialSettings?: {
    business_status: BusinessStatus
    schedule: DaySchedule[]
  }
  onSave?: (settings: { business_status: BusinessStatus; schedule: DaySchedule[] }) => void
}

export function WorkingHoursSettings({ initialSettings, onSave }: WorkingHoursSettingsProps) {
  const { toast } = useToast()
  const [businessStatus, setBusinessStatus] = useState<BusinessStatus>(
    initialSettings?.business_status || "open_with_hours",
  )
  const [selectedPreset, setSelectedPreset] = useState<keyof typeof PRESET_SCHEDULES>("monday_friday")
  const [schedule, setSchedule] = useState<DaySchedule[]>(
    initialSettings?.schedule ||
      DAYS_OF_WEEK.map((day) => ({
        day: day.key,
        closed: !PRESET_SCHEDULES.monday_friday.days.includes(day.key),
        open_time: "09:00", // Changed from openTime
        close_time: "17:00", // Changed from closeTime
        is_24_hours: false, // Changed from is24Hours
      })),
  )

  const applyPreset = (preset: keyof typeof PRESET_SCHEDULES) => {
    if (preset === "custom") return

    const presetConfig = PRESET_SCHEDULES[preset]
    setSchedule((prev) =>
      prev.map((day) => ({
        ...day,
        closed: !presetConfig.days.includes(day.day),
        open_time: day.open_time || "09:00",
        close_time: day.close_time || "17:00",
        is_24_hours: false,
      })),
    )
  }

  const handlePresetChange = (preset: keyof typeof PRESET_SCHEDULES) => {
    setSelectedPreset(preset)
    applyPreset(preset)
  }

  const updateDaySchedule = (dayKey: string, updates: Partial<DaySchedule>) => {
    setSchedule((prev) => prev.map((day) => (day.day === dayKey ? { ...day, ...updates } : day)))

    // If manually editing, switch to custom preset
    if (selectedPreset !== "custom") {
      setSelectedPreset("custom")
    }
  }

  const toggle24Hours = (dayKey: string) => {
    updateDaySchedule(dayKey, {
      is_24_hours: !schedule.find((d) => d.day === dayKey)?.is_24_hours, // Changed from is24Hours
      open_time: "00:00", // Changed from openTime
      close_time: "23:59", // Changed from closeTime
    })
  }

  const handleSave = () => {
    const settings = {
      business_status: businessStatus, // Changed from businessStatus
      schedule: schedule.map((day) => ({
        day: day.day,
        closed: day.closed,
        open_time: day.open_time, // Changed from openTime
        close_time: day.close_time, // Changed from closeTime
        is_24_hours: day.is_24_hours, // Changed from is24Hours
      })),
    }

    if (onSave) {
      onSave(settings)
    }

    toast({
      title: "Working hours updated",
      description: "Your restaurant's working hours have been saved successfully.",
    })
  }

  const handleCancel = () => {
    if (initialSettings) {
      setBusinessStatus(initialSettings.business_status)
      setSchedule(initialSettings.schedule)
      // Determine selected preset based on initial schedule
      const isMondayFriday = DAYS_OF_WEEK.every(day => {
        const initialDay = initialSettings.schedule.find(s => s.day === day.key);
        return (initialDay?.closed === !PRESET_SCHEDULES.monday_friday.days.includes(day.key));
      });
      if (isMondayFriday) {
        setSelectedPreset("monday_friday");
      } else {
        setSelectedPreset("custom");
      }
    } else {
      setBusinessStatus("open_with_hours")
      setSelectedPreset("monday_friday")
      applyPreset("monday_friday")
    }
    toast({
      title: "Changes discarded",
      description: "Your working hours changes have been reverted.",
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Working Days & Hours</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Business Status */}
        <div className="space-y-4">
          <Label className="text-base font-medium">Business Status</Label>
          <RadioGroup value={businessStatus} onValueChange={(value: BusinessStatus) => setBusinessStatus(value)}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="open_with_hours" id="open_with_hours" />
              <Label htmlFor="open_with_hours" className="cursor-pointer">
                <div className="font-medium">Open with main hours</div>
                <div className="text-sm text-muted-foreground">Show when your business is open</div>
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="open_no_hours" id="open_no_hours" />
              <Label htmlFor="open_no_hours" className="cursor-pointer">
                <div className="font-medium">Open with no main hours</div>
                <div className="text-sm text-muted-foreground">Don't show any business hours</div>
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="temporarily_closed" id="temporarily_closed" />
              <Label htmlFor="temporarily_closed" className="cursor-pointer">
                <div className="font-medium">Temporarily closed</div>
                <div className="text-sm text-muted-foreground">
                  Show that your business will open again in the future
                </div>
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="permanently_closed" id="permanently_closed" />
              <Label htmlFor="permanently_closed" className="cursor-pointer">
                <div className="font-medium">Permanently closed</div>
                <div className="text-sm text-muted-foreground">Show that your business no longer exists</div>
              </Label>
            </div>
          </RadioGroup>
        </div>

        {/* Working Days Presets */}
        {businessStatus === "open_with_hours" && (
          <>
            <div className="space-y-4">
              <Label className="text-base font-medium">Working Days</Label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PRESET_SCHEDULES).map(([key, preset]) => (
                  <Button
                    key={key}
                    variant={selectedPreset === key ? "default" : "outline"}
                    size="sm"
                    onClick={() => handlePresetChange(key as keyof typeof PRESET_SCHEDULES)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Daily Schedule */}
            <div className="space-y-4">
              <Label className="text-base font-medium">Daily Schedule</Label>
              <div className="space-y-3">
                {DAYS_OF_WEEK.map(({ key, label }) => {
                  const daySchedule = schedule.find((d) => d.day === key)
                  if (!daySchedule) return null

                  return (
                    <div key={key} className="flex items-center gap-4 p-3 border rounded-lg">
                      <div className="w-20 font-medium">{label}</div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id={`${key}-closed`}
                          checked={daySchedule.closed}
                          onCheckedChange={(checked) => updateDaySchedule(key, { closed: !!checked, is_24_hours: false })} // Added is_24_hours: false
                        />
                        <Label htmlFor={`${key}-closed`} className="text-sm">
                          Closed
                        </Label>
                      </div>

                      {!daySchedule.closed && (
                        <>
                          <div className="flex items-center gap-2">
                            <Label className="text-sm">Opens at</Label>
                            {daySchedule.is_24_hours ? (
                              <Button variant="outline" size="sm" disabled>
                                24 hours
                              </Button>
                            ) : (
                              <Input
                                type="time"
                                value={daySchedule.open_time} // Changed from openTime
                                onChange={(e) => updateDaySchedule(key, { open_time: e.target.value })} // Changed from openTime
                                className="w-24"
                              />
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <Label className="text-sm">Closes at</Label>
                            {daySchedule.is_24_hours ? (
                              <Button variant="outline" size="sm" disabled>
                                24 hours
                              </Button>
                            ) : (
                              <Input
                                type="time"
                                value={daySchedule.close_time} // Changed from closeTime
                                onChange={(e) => updateDaySchedule(key, { close_time: e.target.value })} // Changed from closeTime
                                className="w-24"
                              />
                            )}
                          </div>

                          <Button variant="ghost" size="sm" onClick={() => toggle24Hours(key)}>
                            <Plus className="h-4 w-4 mr-1" />
                            {daySchedule.is_24_hours ? "Set hours" : "24 hours"} // Changed from is24Hours
                          </Button>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save</Button>
        </div>
      </CardContent>
    </Card>
  )
}
