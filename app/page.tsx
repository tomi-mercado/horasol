"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sun, Moon, Clock } from "lucide-react"
import sunriseData from "@/data/sunrise-sunset-data.json"

interface SunData {
  day: number
  dawn: string
  sunrise: string
  sunset: string
  dusk: string
}

interface TimeRemaining {
  hours: number
  minutes: number
  seconds: number
}

export default function SunriseSunsetApp() {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [nextEvent, setNextEvent] = useState<"sunrise" | "sunset">("sunrise")
  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining>({ hours: 0, minutes: 0, seconds: 0 })
  const [todayData, setTodayData] = useState<SunData | null>(null)
  const [backgroundGradient, setBackgroundGradient] = useState("")

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentDay = now.getDate()

    // Find today's data
    const monthData = sunriseData.months_data.find((m) => m.month === currentMonth)
    const dayData = monthData?.sunrise_sunset_data.find((d) => d.day === currentDay)

    if (dayData) {
      setTodayData(dayData)
    }
  }, [])

  useEffect(() => {
    if (!todayData) return

    const now = new Date()
    const [sunriseHour, sunriseMinute] = todayData.sunrise.split(":").map(Number)
    const [sunsetHour, sunsetMinute] = todayData.sunset.split(":").map(Number)

    const sunriseTime = new Date(now)
    sunriseTime.setHours(sunriseHour, sunriseMinute, 0, 0)

    const sunsetTime = new Date(now)
    sunsetTime.setHours(sunsetHour, sunsetMinute, 0, 0)

    let targetTime: Date
    let eventType: "sunrise" | "sunset"

    if (now < sunriseTime) {
      targetTime = sunriseTime
      eventType = "sunrise"
    } else if (now < sunsetTime) {
      targetTime = sunsetTime
      eventType = "sunset"
    } else {
      // Next sunrise is tomorrow
      const tomorrowSunrise = new Date(sunriseTime)
      tomorrowSunrise.setDate(tomorrowSunrise.getDate() + 1)
      targetTime = tomorrowSunrise
      eventType = "sunrise"
    }

    setNextEvent(eventType)

    const diff = targetTime.getTime() - now.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)

    setTimeRemaining({ hours, minutes, seconds })

    // Update background gradient based on time of day
    const currentHour = now.getHours()
    let gradient = ""

    if (currentHour >= 5 && currentHour < 7) {
      // Dawn
      gradient = "linear-gradient(135deg, var(--dawn-start) 0%, var(--dawn-end) 100%)"
    } else if (currentHour >= 7 && currentHour < 10) {
      // Morning
      gradient = "linear-gradient(135deg, var(--morning-start) 0%, var(--morning-end) 100%)"
    } else if (currentHour >= 10 && currentHour < 17) {
      // Day
      gradient = "linear-gradient(135deg, var(--day-start) 0%, var(--day-end) 100%)"
    } else if (currentHour >= 17 && currentHour < 20) {
      // Evening
      gradient = "linear-gradient(135deg, var(--evening-start) 0%, var(--evening-end) 100%)"
    } else {
      // Night
      gradient = "linear-gradient(135deg, var(--night-start) 0%, var(--night-end) 100%)"
    }

    setBackgroundGradient(gradient)
  }, [currentTime, todayData])

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":")
    return `${hours}:${minutes}`
  }

  const getSunPosition = () => {
    if (!todayData) return { x: 50, y: 50 }

    const now = new Date()
    const [sunriseHour, sunriseMinute] = todayData.sunrise.split(":").map(Number)
    const [sunsetHour, sunsetMinute] = todayData.sunset.split(":").map(Number)

    const sunriseMinutes = sunriseHour * 60 + sunriseMinute
    const sunsetMinutes = sunsetHour * 60 + sunsetMinute
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    if (currentMinutes < sunriseMinutes || currentMinutes > sunsetMinutes) {
      // Night time - sun is "below horizon"
      return { x: 50, y: 85 }
    }

    // Day time - calculate sun arc position
    const dayProgress = (currentMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes)
    const x = 10 + dayProgress * 80 // Move from left (10%) to right (90%)
    const y = 85 - Math.sin(dayProgress * Math.PI) * 60 // Arc from bottom to top and back

    return { x, y }
  }

  const getMoonPosition = () => {
    if (!todayData) return { x: 50, y: 50 }

    const now = new Date()
    const [sunriseHour, sunriseMinute] = todayData.sunrise.split(":").map(Number)
    const [sunsetHour, sunsetMinute] = todayData.sunset.split(":").map(Number)

    const sunriseMinutes = sunriseHour * 60 + sunriseMinute
    const sunsetMinutes = sunsetHour * 60 + sunsetMinute
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    // Calculate night duration (from sunset to next sunrise)
    const nightDuration = 24 * 60 - (sunsetMinutes - sunriseMinutes)

    let nightProgress = 0
    if (currentMinutes > sunsetMinutes) {
      // After sunset today
      nightProgress = (currentMinutes - sunsetMinutes) / nightDuration
    } else if (currentMinutes < sunriseMinutes) {
      // Before sunrise today (continuation of last night)
      const minutesFromMidnight = currentMinutes
      const minutesToSunrise = sunriseMinutes
      nightProgress = 0.5 + (minutesFromMidnight + (24 * 60 - sunsetMinutes)) / nightDuration
    } else {
      // Daytime - moon is "below horizon"
      return { x: 50, y: 85 }
    }

    // Moon arc position during night
    const x = 10 + nightProgress * 80
    const y = 85 - Math.sin(nightProgress * Math.PI) * 60

    return { x, y }
  }

  const sunPosition = getSunPosition()
  const moonPosition = getMoonPosition()

  const isNightTime = () => {
    if (!todayData) return false

    const now = new Date()
    const [sunriseHour, sunriseMinute] = todayData.sunrise.split(":").map(Number)
    const [sunsetHour, sunsetMinute] = todayData.sunset.split(":").map(Number)

    const sunriseMinutes = sunriseHour * 60 + sunriseMinute
    const sunsetMinutes = sunsetHour * 60 + sunsetMinute
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    return currentMinutes < sunriseMinutes || currentMinutes > sunsetMinutes
  }

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-all duration-1000 ease-in-out"
      style={{ background: backgroundGradient }}
    >
      {/* Animated Sun */}
      <div
        className={`absolute w-20 h-20 rounded-full bg-yellow-400 pulse-glow float transition-all duration-1000 ease-in-out ${
          isNightTime() ? "opacity-20" : "opacity-100"
        }`}
        style={{
          left: `${sunPosition.x}%`,
          top: `${sunPosition.y}%`,
          transform: "translate(-50%, -50%)",
          boxShadow: "0 0 30px rgba(251, 191, 36, 0.6)",
        }}
      >
        <Sun className="w-full h-full text-yellow-600 p-2" />
      </div>

      <div
        className={`absolute w-16 h-16 rounded-full bg-slate-200 transition-all duration-1000 ease-in-out ${
          isNightTime() ? "opacity-100 moon-glow moon-float" : "opacity-15"
        }`}
        style={{
          left: `${moonPosition.x}%`,
          top: `${moonPosition.y}%`,
          transform: "translate(-50%, -50%)",
          boxShadow: isNightTime() ? "0 0 25px rgba(148, 163, 184, 0.8)" : "0 0 5px rgba(148, 163, 184, 0.2)",
        }}
      >
        <Moon className="w-full h-full text-slate-600 p-2" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex items-center justify-center min-h-screen p-4">
        <Card className="w-full max-w-md bg-card/80 backdrop-blur-sm border-border/50 shadow-2xl">
          <div className="p-8 text-center space-y-6">
            {/* Location Header */}
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-card-foreground">Buenos Aires</h1>
              <Badge variant="secondary" className="text-sm">
                <Clock className="w-4 h-4 mr-1" />
                {currentTime.toLocaleTimeString("es-AR", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </Badge>
            </div>

            {/* Countdown Display */}
            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-2">
                {nextEvent === "sunrise" ? (
                  <Sun className="w-8 h-8 text-yellow-500" />
                ) : (
                  <Moon className="w-8 h-8 text-blue-500" />
                )}
                <h2 className="text-xl font-semibold text-card-foreground">
                  {nextEvent === "sunrise" ? "Próximo Amanecer" : "Próximo Atardecer"}
                </h2>
              </div>

              {/* Time Remaining */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-primary/10 rounded-lg p-4">
                  <div className="text-3xl font-bold text-foreground">{timeRemaining.hours}</div>
                  <div className="text-sm text-muted-foreground">Horas</div>
                </div>
                <div className="bg-primary/10 rounded-lg p-4">
                  <div className="text-3xl font-bold text-foreground">{timeRemaining.minutes}</div>
                  <div className="text-sm text-muted-foreground">Minutos</div>
                </div>
                <div className="bg-primary/10 rounded-lg p-4">
                  <div className="text-3xl font-bold text-foreground">{timeRemaining.seconds}</div>
                  <div className="text-sm text-muted-foreground">Segundos</div>
                </div>
              </div>
            </div>

            {/* Today's Times */}
            {todayData && (
              <div className="space-y-3 pt-4 border-t border-border/50">
                <h3 className="text-lg font-semibold text-card-foreground">Horarios de Hoy</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Sun className="w-4 h-4 text-yellow-500" />
                    <span className="text-muted-foreground">Amanecer:</span>
                    <span className="font-semibold text-card-foreground">{formatTime(todayData.sunrise)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Moon className="w-4 h-4 text-blue-500" />
                    <span className="text-muted-foreground">Atardecer:</span>
                    <span className="font-semibold text-card-foreground">{formatTime(todayData.sunset)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
