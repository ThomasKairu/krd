import { Inter } from 'next/font/google'
import { Providers } from '@/components/providers'
import { Navigation } from '@/components/layout/navigation'
import { Footer } from '@/components/layout/footer'
import { Toaster } from 'sonner'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata = {
  title: {
    default: 'Kenya Real Estate Directory | Find Your Dream Property',
    template: '%s | Kenya Real Estate Directory',
  },
  description: 'Discover the best properties across Kenya. Browse apartments, houses, land, and commercial spaces. Connect with verified agents and find your perfect home.',
  keywords: ['Kenya real estate', 'property search', 'apartments Kenya', 'houses for sale', 'rental properties', 'Nairobi property'],
  authors: [{ name: 'Kenya Real Estate Directory' }],
  creator: 'Kenya Real Estate Directory',
  publisher: 'Kenya Real Estate Directory',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_KE',
    url: 'https://re-kenya.com',
    siteName: 'Kenya Real Estate Directory',
    title: 'Kenya Real Estate Directory | Find Your Dream Property',
    description: 'Discover the best properties across Kenya. Browse apartments, houses, land, and commercial spaces.',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Kenya Real Estate Directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kenya Real Estate Directory',
    description: 'Find your dream property in Kenya',
    images: ['/images/og-image.jpg'],
    creator: '@ReKenyaOfficial',
  },
  verification: {
    google: 'your-google-site-verification',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Navigation />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster position="top-right" />
        </Providers>
      </body>
    </html>
  )
}
