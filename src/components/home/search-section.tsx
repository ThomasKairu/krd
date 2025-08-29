'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search } from 'lucide-react'

export function SearchSection() {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const router = useRouter()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (type) params.set('type', type)
    if (status) params.set('status', status)
    router.push(`/search?${params.toString()}`)
  }

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end p-6 rounded-2xl shadow-lg border">
          <div className="md:col-span-2">
            <label htmlFor="search-query" className="block text-sm font-medium text-muted-foreground mb-1">
              Location, Keyword, or Agent
            </label>
            <Input
              id="search-query"
              type="text"
              placeholder="e.g., 'Kilimani', '3 bedroom apartment', 'John Doe'"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="property-type" className="block text-sm font-medium text-muted-foreground mb-1">
              Property Type
            </label>
            <Select onValueChange={setType} value={type}>
              <SelectTrigger id="property-type">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="APARTMENT">Apartment</SelectItem>
                <SelectItem value="HOUSE">House</SelectItem>
                <SelectItem value="LAND">Land</SelectItem>
                <SelectItem value="COMMERCIAL">Commercial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Button type="submit" className="w-full" size="lg">
              <Search className="mr-2 h-5 w-5" />
              Find Property
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}