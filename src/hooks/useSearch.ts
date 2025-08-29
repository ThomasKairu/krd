import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useDebounce } from './useDebounce'

export interface SearchFilters {
  q?: string
  type?: string[]
  status?: string[]
  minPrice?: number
  maxPrice?: number
  bedrooms?: number[]
  bathrooms?: number[]
  amenities?: string[]
  location?: string
  verified?: boolean
  featured?: boolean
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
}

export interface SearchOptions {
  sort?: string
  page?: number
  limit?: number
}

export interface SearchResult {
  hits: any[]
  totalHits: number
  totalPages: number
  currentPage: number
  facetDistribution?: Record<string, Record<string, number>>
  processingTimeMs?: number
}

export function useSearch(initialFilters: SearchFilters = {}, initialOptions: SearchOptions = {}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [filters, setFilters] = useState<SearchFilters>(initialFilters)
  const [options, setOptions] = useState<SearchOptions>({
    sort: 'newest',
    page: 1,
    limit: 20,
    ...initialOptions,
  })
  
  const [result, setResult] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Debounce search query
  const debouncedQuery = useDebounce(filters.q || '', 300)

  // Parse URL parameters on mount
  useEffect(() => {
    const urlFilters: SearchFilters = {}
    const urlOptions: SearchOptions = {}

    // Parse filters from URL
    if (searchParams.get('q')) urlFilters.q = searchParams.get('q')!
    if (searchParams.get('type')) urlFilters.type = searchParams.get('type')!.split(',')
    if (searchParams.get('status')) urlFilters.status = searchParams.get('status')!.split(',')
    if (searchParams.get('minPrice')) urlFilters.minPrice = Number(searchParams.get('minPrice'))
    if (searchParams.get('maxPrice')) urlFilters.maxPrice = Number(searchParams.get('maxPrice'))
    if (searchParams.get('bedrooms')) urlFilters.bedrooms = searchParams.get('bedrooms')!.split(',').map(Number)
    if (searchParams.get('bathrooms')) urlFilters.bathrooms = searchParams.get('bathrooms')!.split(',').map(Number)
    if (searchParams.get('amenities')) urlFilters.amenities = searchParams.get('amenities')!.split(',')
    if (searchParams.get('location')) urlFilters.location = searchParams.get('location')!
    if (searchParams.get('verified')) urlFilters.verified = searchParams.get('verified') === 'true'
    if (searchParams.get('featured')) urlFilters.featured = searchParams.get('featured') === 'true'

    // Parse options from URL
    if (searchParams.get('sort')) urlOptions.sort = searchParams.get('sort')!
    if (searchParams.get('page')) urlOptions.page = Number(searchParams.get('page'))
    if (searchParams.get('limit')) urlOptions.limit = Number(searchParams.get('limit'))

    if (Object.keys(urlFilters).length > 0) {
      setFilters(prev => ({ ...prev, ...urlFilters }))
    }
    if (Object.keys(urlOptions).length > 0) {
      setOptions(prev => ({ ...prev, ...urlOptions }))
    }
  }, [searchParams])

  // Perform search
  const performSearch = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()

      // Add filters to params
      if (debouncedQuery) params.set('q', debouncedQuery)
      if (filters.type?.length) params.set('type', filters.type.join(','))
      if (filters.status?.length) params.set('status', filters.status.join(','))
      if (filters.minPrice !== undefined) params.set('minPrice', filters.minPrice.toString())
      if (filters.maxPrice !== undefined) params.set('maxPrice', filters.maxPrice.toString())
      if (filters.bedrooms?.length) params.set('bedrooms', filters.bedrooms.join(','))
      if (filters.bathrooms?.length) params.set('bathrooms', filters.bathrooms.join(','))
      if (filters.amenities?.length) params.set('amenities', filters.amenities.join(','))
      if (filters.location) params.set('location', filters.location)
      if (filters.verified) params.set('verified', 'true')
      if (filters.featured) params.set('featured', 'true')
      if (filters.bounds) {
        const { north, south, east, west } = filters.bounds
        params.set('bounds', `${north},${south},${east},${west}`)
      }

      // Add options to params
      if (options.sort) params.set('sort', options.sort)
      if (options.page) params.set('page', options.page.toString())
      if (options.limit) params.set('limit', options.limit.toString())

      const response = await fetch(`/api/search?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Search failed')
      }

      const data: SearchResult = await response.json()
      setResult(data)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, filters, options])

  // Update URL when filters/options change
  const updateURL = useCallback(() => {
    const params = new URLSearchParams()

    if (debouncedQuery) params.set('q', debouncedQuery)
    if (filters.type?.length) params.set('type', filters.type.join(','))
    if (filters.status?.length) params.set('status', filters.status.join(','))
    if (filters.minPrice !== undefined) params.set('minPrice', filters.minPrice.toString())
    if (filters.maxPrice !== undefined) params.set('maxPrice', filters.maxPrice.toString())
    if (filters.bedrooms?.length) params.set('bedrooms', filters.bedrooms.join(','))
    if (filters.bathrooms?.length) params.set('bathrooms', filters.bathrooms.join(','))
    if (filters.amenities?.length) params.set('amenities', filters.amenities.join(','))
    if (filters.location) params.set('location', filters.location)
    if (filters.verified) params.set('verified', 'true')
    if (filters.featured) params.set('featured', 'true')

    if (options.sort && options.sort !== 'newest') params.set('sort', options.sort)
    if (options.page && options.page !== 1) params.set('page', options.page.toString())
    if (options.limit && options.limit !== 20) params.set('limit', options.limit.toString())

    const newURL = params.toString() ? `/search?${params.toString()}` : '/search'
    router.push(newURL, { scroll: false })
  }, [debouncedQuery, filters, options, router])

  // Trigger search when parameters change
  useEffect(() => {
    performSearch()
  }, [performSearch])

  // Update URL when parameters change (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(updateURL, 300)
    return () => clearTimeout(timeoutId)
  }, [updateURL])

  const updateFilters = useCallback((newFilters: Partial<SearchFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
    // Reset to page 1 when filters change
    if (options.page !== 1) {
      setOptions(prev => ({ ...prev, page: 1 }))
    }
  }, [options.page])

  const updateOptions = useCallback((newOptions: Partial<SearchOptions>) => {
    setOptions(prev => ({ ...prev, ...newOptions }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({})
    setOptions({ sort: 'newest', page: 1, limit: 20 })
  }, [])

  return {
    filters,
    options,
    result,
    loading,
    error,
    updateFilters,
    updateOptions,
    clearFilters,
    performSearch,
  }
}