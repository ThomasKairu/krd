'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { SearchFilters } from '@/components/search/search-filters'
import { SearchResults } from '@/components/search/search-results'
import { SearchMap } from '@/components/search/search-map'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Map, Grid3X3, SlidersHorizontal } from 'lucide-react'
import { useSearch } from '@/hooks/useSearch'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'

export default function SearchPage() {
  const searchParams = useSearchParams()
  const [view, setView] = useState<'list' | 'map'>('list')
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Initialize search with URL parameters
  const initialFilters = {
    q: searchParams.get('q') || '',
    type: searchParams.get('type')?.split(',').filter(Boolean) || [],
    status: searchParams.get('status')?.split(',').filter(Boolean) || [],
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    bedrooms: searchParams.get('bedrooms')?.split(',').map(Number).filter(n => !isNaN(n)) || [],
    bathrooms: searchParams.get('bathrooms')?.split(',').map(Number).filter(n => !isNaN(n)) || [],
    amenities: searchParams.get('amenities')?.split(',').filter(Boolean) || [],
    location: searchParams.get('location') || '',
    verified: searchParams.get('verified') === 'true',
    featured: searchParams.get('featured') === 'true',
  }

  const {
    filters,
    options,
    result,
    loading,
    error,
    updateFilters,
    updateOptions,
    clearFilters,
  } = useSearch(initialFilters)

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-16 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Property Search</h1>
              {result && (
                <p className="text-muted-foreground">
                  {result.totalHits.toLocaleString()} properties found
                  {filters.q && ` for "${filters.q}"`}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Mobile Filters */}
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal className="w-4 h-4 mr-2" />
                    Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80">
                  <SearchFilters
                    filters={filters}
                    onFiltersChange={updateFilters}
                    onClearFilters={clearFilters}
                    facets={result?.facetDistribution}
                    className="border-0"
                  />
                </SheetContent>
              </Sheet>

              {/* View Toggle */}
              <Tabs value={view} onValueChange={(v: string) => setView(v as 'list' | 'map')}>
                <TabsList>
                  <TabsTrigger value="list">
                    <Grid3X3 className="w-4 h-4 mr-2" />
                    List
                  </TabsTrigger>
                  <TabsTrigger value="map">
                    <Map className="w-4 h-4 mr-2" />
                    Map
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1">
        {/* Sidebar Filters - Desktop */}
        <div className="hidden lg:block w-80 border-r bg-muted/30">
          <div className="sticky top-32 h-[calc(100vh-8rem)] overflow-y-auto">
            <SearchFilters
              filters={filters}
              onFiltersChange={updateFilters}
              onClearFilters={clearFilters}
              facets={result?.facetDistribution}
            />
          </div>
        </div>

        {/* Results Area */}
        <div className="flex-1 min-w-0">
          <Tabs value={view} className="h-full">
            <TabsContent value="list" className="m-0 h-full">
              <SearchResults
                result={result}
                loading={loading}
                error={error}
                options={options}
                onOptionsChange={updateOptions}
              />
            </TabsContent>
            <TabsContent value="map" className="m-0 h-full">
              <SearchMap
                properties={result?.hits || []}
                loading={loading}
                filters={filters}
                onFiltersChange={updateFilters}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}