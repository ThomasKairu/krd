'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, MapPin, TrendingUp, Users, Shield } from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    icon: Shield,
    text: 'Verified Properties',
    description: 'All listings verified by our team',
  },
  {
    icon: Users,
    text: 'Trusted Agents',
    description: 'Connect with licensed professionals',
  },
  {
    icon: TrendingUp,
    text: 'Market Insights',
    description: 'Real-time property market data',
  },
]

export function HeroSection() {
  const [searchQuery, setSearchQuery] = useState('')
  const router = useRouter()

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    } else {
      router.push('/search')
    }
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-grid-black/[0.02] bg-[size:50px_50px]" />
      
      <div className="container mx-auto px-4 py-20 lg:py-32">
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge variant="secondary" className="mb-6 px-4 py-2">
              <MapPin className="mr-2 h-4 w-4" />
              Trusted by 10,000+ Kenyans
            </Badge>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-6 font-heading text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            Find Your Perfect{' '}
            <span className="bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
              Property
            </span>{' '}
            in Kenya
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mb-10 text-xl text-muted-foreground text-balance"
          >
            Discover thousands of verified properties across Kenya. From modern apartments in Nairobi to beachfront homes in Mombasa, find your dream property with trusted agents.
          </motion.p>

          {/* Search Form */}
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            onSubmit={handleSearch}
            className="mb-12 mx-auto max-w-2xl"
          >
            <div className="flex flex-col gap-4 rounded-2xl bg-background p-2 shadow-lg ring-1 ring-border sm:flex-row">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Search by location, property type, or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border-0 bg-transparent text-lg placeholder:text-muted-foreground focus-visible:ring-0"
                />
              </div>
              <Button type="submit" size="lg" className="px-8">
                <Search className="mr-2 h-5 w-5" />
                Search Properties
              </Button>
            </div>
          </motion.form>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mb-16 flex flex-wrap justify-center gap-4"
          >
            <Button variant="outline" asChild>
              <Link href="/search?type=APARTMENT">Apartments</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/search?type=HOUSE">Houses</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/search?type=LAND">Land</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/search?location=Nairobi">Nairobi</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/search?status=FOR_RENT">Rentals</Link>
            </Button>
          </motion.div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="grid gap-8 sm:grid-cols-3"
          >
            {features.map((feature, index) => (
              <div
                key={index}
                className="flex flex-col items-center text-center"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 font-semibold">{feature.text}</h3>
                <p className="text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2">
        <div className="h-[800px] w-[800px] rounded-full bg-gradient-to-r from-primary/20 to-secondary/20 blur-3xl" />
      </div>
    </section>
  )
}