'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, MapPin } from 'lucide-react'

async function fetchFeaturedProperties() {
  const res = await fetch('/api/listings?featured=true&limit=6')
  if (!res.ok) {
    throw new Error('Failed to fetch featured properties')
  }
  return res.json()
}

export function FeaturedProperties() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['featuredProperties'],
    queryFn: fetchFeaturedProperties,
  })

  if (isLoading) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse space-y-4">
                <div className="h-64 rounded-lg bg-muted"></div>
                <div className="h-6 w-3/4 rounded bg-muted"></div>
                <div className="h-4 w-1/2 rounded bg-muted"></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <p className="text-destructive">Failed to load properties.</p>
        </div>
      </section>
    )
  }

  const properties = data?.properties || []

  return (
    <section className="py-20 bg-secondary/50">
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center">
          <h2 className="mb-4 font-heading text-4xl font-bold">
            Featured Properties
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Explore our handpicked selection of top properties across Kenya,
            verified for quality and value.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property: any) => (
            <Link
              href={`/listings/${property.slug}`}
              key={property.id}
              className="group block"
            >
              <div className="overflow-hidden rounded-2xl bg-background shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                <div className="relative h-64">
                  <img
                    src={property.media?.[0]?.url || '/images/placeholder.jpg'}
                    alt={property.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <Badge className="absolute top-4 left-4" variant={property.status === 'FOR_RENT' ? 'default' : 'secondary'}>
                    {property.status.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="p-6">
                  <p className="mb-2 text-sm text-primary">
                    {property.type.replace('_', ' ')}
                  </p>
                  <h3 className="mb-2 font-heading text-xl font-semibold">
                    {property.title}
                  </h3>
                  <div className="mb-4 flex items-center text-muted-foreground">
                    <MapPin className="mr-2 h-4 w-4" />
                    <span>{property.location?.city}, {property.location?.neighborhood}</span>
                  </div>
                  <div className="text-2xl font-bold text-primary">
                    {new Intl.NumberFormat('en-KE', {
                      style: 'currency',
                      currency: property.currency || 'KES',
                    }).format(property.price / 100)}
                    {property.status === 'FOR_RENT' && ' / month'}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Button asChild size="lg">
            <Link href="/search">
              View All Properties
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}