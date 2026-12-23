import type React from "react"
import type { Metadata } from "next"
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const display = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz", "wdth"], variable: "--font-display", display: "swap" })
const body = Instrument_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-body", display: "swap" })

export const metadata: Metadata = {
  title: 'ADE Clubs | ENSA Tétouan',
  description: 'Book campus rooms for your club, follow every request, and see the whole week on one board.',
  icons: {
    icon: [
      { url: '/images/polaris-logo.png', sizes: 'any' }
    ],
    apple: { url: '/images/polaris-logo.png' }
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${display.variable} ${body.variable} font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
