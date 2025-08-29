'use client'

import { PropertyCard } from '@/components/properties/property-card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

interface SearchResultsProps {
  result: any
  loading: boolean
  error: string | null
  options: any
  onOptionsChange: (options: any) => void
}

export function SearchResults({
  result,
  loading,
  error,
  options,
  onOptionsChange,
}: SearchResultsProps) {
  const handleSortChange = (value: string) => {
    onOptionsChange({ sort: value })
  }

  const handlePageChange = (page: number) => {
    onOptionsChange({ page })
  }

  if (error) {
    return <div className="p-8 text-center text-destructive">Error: {error}</div>
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold">
            {loading ? 'Searching...' : `${result?.totalHits || 0} Properties Found`}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort by:</span>
          <Select value={options.sort} onValueChange={handleSortChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort order" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="createdAt:desc">Newest</SelectItem>
              <SelectItem value="createdAt:asc">Oldest</SelectItem>
              <SelectItem value="price:asc">Price: Low to High</SelectItem>
              <SelectItem value="price:desc">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading
          ? [...Array(options.limit)].map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))
          : result?.hits.map((property: any) => (
              <PropertyCard key={property.id} property={property} />
            ))}
      </div>

      {/* No Results */}
      {!loading && result?.hits.length === 0 && (
        <div className="text-center py-16">
          <h3 className="text-2xl font-bold mb-2">No Properties Found</h3>
          <p className="text-muted-foreground">
            Try adjusting your search filters to find what you're looking for.
          </p>
        </div>
      )}

      {/* Pagination */}
      {result && result.totalPages > 1 && (
        <div className="flex justify-center mt-8">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(options.page - 1)}
              disabled={options.page === 1}
            >
              Previous
            </Button>
            <span className="text-sm">
              Page {options.page} of {result.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(options.page + 1)}
              disabled={options.page === result.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}