"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { storeClubId, storeIsAdmin, storeAdminId } from "@/lib/storage"
import { toast } from "@/components/ui/use-toast"
import { AlertCircle, CheckCircle, Loader2, LogIn, Mail, Lock, Building2, Shield, Linkedin } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import Link from "next/link"
import { AdeLogo } from "@/components/ade/brand"
import { Checkbox } from "@/components/ui/checkbox"

export default function LoginPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("club")
  const [clubEmail, setClubEmail] = useState("")
  const [clubPassword, setClubPassword] = useState("")
  const [adminEmail, setAdminEmail] = useState("")
  const [adminPassword, setAdminPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  useEffect(() => {
    setIsVisible(true)
  }, [])

  // Create a mock admin user if one doesn't exist
  useEffect(() => {
    async function createMockAdminIfNeeded() {
      try {
        // Check if any admin exists
        const response = await fetch('/api/users?role=admin');
        
        if (!response.ok) {
          console.error("Error checking for admin:", response.statusText);
          return;
        }
        
        const data = await response.json();
        
        // If no admin exists, demo admin is available via login API fallback
        if (!data || data.length === 0) {
          console.log("No admin found in database. Demo admin available: admin@example.com / admin123");
        } else {
          console.log("Admin(s) found in database:", data.length);
        }
      } catch (err) {
        console.error("Error in createMockAdminIfNeeded:", err);
      }
    }
    
    createMockAdminIfNeeded();
  }, []);

  const handleClubLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)
    
    try {
      if (!clubEmail.trim()) {
        throw new Error('Please enter your club email')
      }
      
      if (!clubPassword.trim()) {
        throw new Error('Please enter your password')
      }
      
      // Use the login API endpoint for club authentication
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: clubEmail,
          password: clubPassword,
          userType: 'club',
        }),
      })

      if (!loginResponse.ok) {
        const error = await loginResponse.json()
        throw new Error(error.error || 'Failed to authenticate club')
      }

      const clubs = await loginResponse.json()
      
      // Store club info and redirect
      storeClubId(clubs.id)
      storeIsAdmin(false)
      
      setSuccess(`Welcome back, ${clubs.name}!`)
      
      toast({
        title: "Login successful",
        description: `Welcome back, ${clubs.name}!`,
        variant: "default",
      })
      
      // Short delay to show success message before redirecting
      setTimeout(() => {
        router.push("/club/dashboard")
      }, 1000)
    } catch (error: any) {
      console.error('Login error:', error.message)
      setError(error.message || "Invalid email or password")
      toast({
        title: "Login failed",
        description: error.message || "Invalid email or password",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)
    
    try {
      if (!adminEmail.trim()) {
        throw new Error('Please enter your admin email')
      }
      
      if (!adminPassword.trim()) {
        throw new Error('Please enter your password')
      }
      
      // Use the login API endpoint for admin authentication
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmail,
          password: adminPassword,
          userType: 'admin',
        }),
      })

      if (!loginResponse.ok) {
        const error = await loginResponse.json()
        throw new Error(error.error || 'Failed to authenticate admin')
      }

      const admin = await loginResponse.json()
      
      // Log the full admin object to see its structure
      console.log("Admin object:", admin)
      
      // Store admin ID and admin status
      console.log("Storing admin ID:", admin.id)
      storeAdminId(admin.id)
      storeIsAdmin(true)
      
      // Verify storage
      console.log("Stored admin ID:", localStorage.getItem('adminId'))
      console.log("Is admin:", localStorage.getItem('isAdmin'))
      
      setSuccess(`Welcome back, ${admin.name || 'Admin'}!`)
      
      toast({
        title: "Admin login successful",
        description: `Welcome back, ${admin.name || 'Admin'}!`,
        variant: "default",
      })
      
      // Short delay to show success message before redirecting
      setTimeout(() => {
        router.push("/admin/dashboard")
      }, 1000)
    } catch (error: any) {
      console.error('Admin login error:', error.message)
      setError(error.message || "Invalid email or password")
      toast({
        title: "Login failed",
        description: error.message || "Invalid email or password",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const isClub = activeTab === "club"
  const email = isClub ? clubEmail : adminEmail
  const password = isClub ? clubPassword : adminPassword

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="flex h-16 items-center px-5 sm:px-8">
        <Link href="/" aria-label="ADE Clubs home"><AdeLogo className="h-7" /></Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className={`w-full max-w-[400px] transition-all duration-500 ${isVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}>
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.025em] text-graphite">Sign in to ADE Clubs</h1>
          <p className="mt-1.5 text-[14px] text-graphite-2">Clubs book rooms here, and the student office approves them.</p>

          <div className="mt-7 rounded-xl bg-white p-5 shadow-[0_0_0_1px_#E7E8ED,0_1px_2px_rgba(14,15,27,.04),0_16px_40px_-24px_rgba(14,15,27,.18)] sm:p-6">
            <div role="tablist" aria-label="Account type" className="grid grid-cols-2 rounded-lg border border-line bg-paper p-0.5">
              {[{ v: "club", l: "Club" }, { v: "admin", l: "Student office" }].map((t) => (
                <button
                  key={t.v}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.v}
                  onClick={() => { setActiveTab(t.v); setError(null) }}
                  className={`h-8 rounded-[6px] text-[13px] font-medium transition-colors ${activeTab === t.v ? "bg-white text-graphite shadow-[0_0_0_1px_#E7E8ED,0_1px_2px_rgba(14,15,27,.05)]" : "text-graphite-2 hover:text-graphite"}`}
                >
                  {t.l}
                </button>
              ))}
            </div>

            <form onSubmit={isClub ? handleClubLogin : handleAdminLogin} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email" className="text-[13px] font-medium text-graphite">{isClub ? "Club email" : "Office email"}</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder={isClub ? "club@ensatetouan.ma" : "office@ensatetouan.ma"}
                  value={email}
                  onChange={(e) => (isClub ? setClubEmail(e.target.value) : setAdminEmail(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password" className="text-[13px] font-medium text-graphite">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => (isClub ? setClubPassword(e.target.value) : setAdminPassword(e.target.value))}
                />
              </div>
              <label htmlFor="login-remember" className="flex cursor-pointer items-center gap-2 text-[13px] text-graphite-2">
                <Checkbox id="login-remember" checked={rememberMe} onCheckedChange={(c) => setRememberMe(c === true)} />
                Keep me signed in on this device
              </label>

              {error && (
                <p role="alert" className="flex items-start gap-2 rounded-md bg-[#E5484D]/[0.07] px-3 py-2 text-[13px] text-[#B4282D]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {error}
                </p>
              )}
              {success && (
                <p role="status" className="flex items-start gap-2 rounded-md bg-[#1F9D63]/[0.08] px-3 py-2 text-[13px] text-[#16794B]">
                  <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {success}
                </p>
              )}

              <Button type="submit" className="h-10 w-full" disabled={isLoading}>
                {isLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in</>) : "Sign in"}
              </Button>
            </form>
          </div>

          <p className="mt-5 text-[13px] text-graphite-3">
            {isClub ? "Your club's account comes from the student office. Ask them if you don't have one." : "Office accounts are set up by the ADE team."}
          </p>
        </div>
      </main>

      <footer className="px-5 pb-6 text-[12.5px] text-graphite-3 sm:px-8">
        Built by{" "}
        <Link href="https://ma.linkedin.com/in/abdellah-raissouni-1419432a8" target="_blank" rel="noopener noreferrer" className="text-graphite-2 underline-offset-2 hover:text-graphite hover:underline">
          Abdellah Raissouni
        </Link>
      </footer>
    </div>
  )
}
