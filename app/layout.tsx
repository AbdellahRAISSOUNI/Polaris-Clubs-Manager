import type React from "react"
import type { Metadata } from "next"
import { Onest } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const onest = Onest({ subsets: ["latin"], variable: "--font-body", display: "swap" })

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
      <body className={`${onest.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
