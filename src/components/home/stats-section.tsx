'use client'

import { useQuery } from '@tanstack/react-query'
import { Building, Smile, Home, LandPlot, Users } from 'lucide-react'

async function fetchStats() {
  // In a real app, this would fetch from an API
  return {
    listings: 12500,
    agents: 2500,
    cities: 47,
    satisfiedClients: 10000,
  }
}

const stats = [
  { name: 'Total Properties', icon: Home, key: 'listings' },
  { name: 'Verified Agents', icon: Users, key: 'agents' },
  { name: 'Cities Covered', icon: LandPlot, key: 'cities' },
  { name: 'Happy Clients', icon: Smile, key: 'satisfiedClients' },
]

export function StatsSection() {
  const { data, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
  })

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map((stat) => (
            <div key={stat.name} className="p-4">
              <div className="flex justify-center mb-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <stat.icon className="h-8 w-8 text-primary" />
                </div>
              </div>
              {isLoading ? (
                <div className="h-10 w-24 mx-auto rounded-md bg-muted animate-pulse" />
              ) : (
                <div className="text-4xl font-bold font-heading">
                  {(data?.[stat.key as keyof typeof data] || 0).toLocaleString()}+
                </div>
              )}
              <p className="text-muted-foreground mt-2">{stat.name}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}