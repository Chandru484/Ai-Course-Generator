import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { UserProvider } from '@/context/UserContext'
import './globals.css'
import Script from 'next/script'

const inter = Inter({ subsets: ['latin'] })

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export const metadata: Metadata = {
  title: 'AI Course Generator',
  description: 'Generate comprehensive courses with AI-powered content and multimedia integration',
}

const clerkPubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_dmVyaWZpZWQtcmFiYml0LTc3LmNsZXJrLmFjY291bnRzLmRldiQ'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider publishableKey={clerkPubKey}>
      <html lang="en">
        <body className={inter.className}>
          <UserProvider>
            {children}
          </UserProvider>
          <Script src="http://10.196.194.193:8080/widget.js" async />
        </body>
      </html>
    </ClerkProvider>
  )
}
