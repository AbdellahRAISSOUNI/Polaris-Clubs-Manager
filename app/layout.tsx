import type React from "react"
import type { Metadata } from "next"
import { Archivo } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" })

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
      <body className={`${archivo.variable} font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}



import './globals.css'