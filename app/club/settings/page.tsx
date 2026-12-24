"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, ExternalLink } from "lucide-react"
import { getClubId } from "@/lib/storage"

export default function SettingsPage() {
  const [clubInfo, setClubInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    async function fetchClubInfo() {
      try {
        setLoading(true)
        const clubId = getClubId()
        
        if (!clubId) {
          console.error("No club ID found")
          return
        }
        
        const response = await fetch(`/api/clubs?id=${clubId}`)
        
        if (!response.ok) {
          console.error("Error fetching club info:", response.statusText)
          return
        }
        
        const data = await response.json()
        setClubInfo(data)
      } catch (error) {
        console.error("Error in fetchClubInfo:", error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchClubInfo()
  }, [])

  return (
    <div>
      <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-graphite sm:text-[24px] mb-6">Settings</h1>
      
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>View your account details</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-4">
                <div className="animate-pulse h-32 w-full bg-gray-200 dark:bg-gray-800 rounded-md"></div>
              </div>
            ) : clubInfo ? (
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="club-name">Club Name</Label>
                  <Input 
                    id="club-name" 
                    value={clubInfo.name || "N/A"} 
                    readOnly 
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input 
                    id="email" 
                    value={clubInfo.email || "N/A"} 
                    readOnly 
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      value={clubInfo.password || "••••••••"} 
                      readOnly 
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                      <span className="sr-only">
                        {showPassword ? "Hide password" : "Show password"}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground">
                Unable to load club information
              </p>
            )}
          </CardContent>
        </Card>
        
      </div>
    </div>
  )
} 