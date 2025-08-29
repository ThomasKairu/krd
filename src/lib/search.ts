import { MeiliSearch } from 'meilisearch'
import { db } from '@/lib/db'

const client = new MeiliSearch({
  host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
  apiKey: process.env.MEILISEARCH_MASTER_KEY,
})

const PROPERTIES_INDEX = 'properties'

export interface SearchFilters {
  query?: string
  type?: string[]
  status?: string[]
  minPrice?: number
  maxPrice?: number
  bedrooms?: number[]
  bathrooms?: number[]
  amenities?: string[]
  location?: string
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
  isVerified?: boolean
  isFeatured?: boolean
}

export interface SearchOptions {
  sort?: string
  page?: number
  limit?: number
  hitsPerPage?: number
}

export interface PropertyDocument {
  id: string
  title: string
  description?: string
  type: string
  status: string
  price: number
  currency: string
  bedrooms?: number
  bathrooms?: number
  sizeSqm?: number
  amenities: string[]
  location: {
    city?: string
    neighborhood?: string
    admin1?: string
    admin2?: string
  }
  coordinates?: {
    lat: number
    lng: number
  }
  images: string[]
  vendorName?: string
  agencyName?: string
  isVerified: boolean
  isFeatured: boolean
  viewCount: number
  createdAt: string
  updatedAt: string
  slug: string
}

class SearchService {
  private index = client.index(PROPERTIES_INDEX)

  async initialize() {
    try {
      // Create index if it doesn't exist
      await client.createIndex(PROPERTIES_INDEX, { primaryKey: 'id' })
    } catch (error) {
      // Index might already exist
      console.log('Search index already exists or created')
    }

    // Configure searchable attributes
    await this.index.updateSearchableAttributes([
      'title',
      'description',
      'location.city',
      'location.neighborhood',
      'location.admin1',
      'location.admin2',
      'amenities',
      'vendorName',
      'agencyName',
    ])

    // Configure filterable attributes
    await this.index.updateFilterableAttributes([
      'type',
      'status',
      'price',
      'bedrooms',
      'bathrooms',
      'amenities',
      'location.city',
      'location.neighborhood',
      'isVerified',
      'isFeatured',
      'vendorId',
    ])

    // Configure sortable attributes
    await this.index.updateSortableAttributes([
      'price',
      'createdAt',
      'updatedAt',
      'viewCount',
    ])

    // Configure ranking rules
    await this.index.updateRankingRules([
      'words',
      'typo',
      'proximity',
      'attribute',
      'sort',
      'exactness',
    ])

    // Configure faceting
    await this.index.updateFaceting({
      maxValuesPerFacet: 100,
    })

    console.log('Search service initialized successfully')
  }

  async indexProperty(property: any): Promise<void> {
    try {
      const document: PropertyDocument = await this.transformPropertyToDocument(property)
      await this.index.addDocuments([document])
    } catch (error) {
      console.error('Error indexing property:', error)
    }
  }

  async indexProperties(properties: any[]): Promise<void> {
    try {
      const documents = await Promise.all(
        properties.map(property => this.transformPropertyToDocument(property))
      )
      await this.index.addDocuments(documents)
    } catch (error) {
      console.error('Error indexing properties:', error)
    }
  }

  async updateProperty(propertyId: string): Promise<void> {
    try {
      const property = await db.property.findUnique({
        where: { id: propertyId },
        include: {
          location: true,
          vendor: { select: { name: true } },
          agency: { select: { name: true } },
          media: {
            where: { kind: 'IMAGE' },
            orderBy: { sortOrder: 'asc' },
            take: 5,
          },
        },
      })

      if (property) {
        await this.indexProperty(property)
      }
    } catch (error) {
      console.error('Error updating property in search:', error)
    }
  }

  async deleteProperty(propertyId: string): Promise<void> {
    try {
      await this.index.deleteDocument(propertyId)
    } catch (error) {
      console.error('Error deleting property from search:', error)
    }
  }

  private async transformPropertyToDocument(property: any): Promise<PropertyDocument> {
    let coordinates: { lat: number; lng: number } | undefined

    // Parse coordinates from PostGIS point format
    if (property.coordinates) {
      const match = property.coordinates.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/)
      if (match) {
        coordinates = {
          lng: parseFloat(match[1]),
          lat: parseFloat(match[2]),
        }
      }
    }

    return {
      id: property.id,
      title: property.title,
      description: property.description,
      type: property.type,
      status: property.status,
      price: property.price,
      currency: property.currency,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      sizeSqm: property.sizeSqm,
      amenities: property.amenities || [],
      location: {
        city: property.location?.city,
        neighborhood: property.location?.neighborhood,
        admin1: property.location?.admin1,
        admin2: property.location?.admin2,
      },
      coordinates,
      images: property.media?.map((m: any) => m.url) || [],
      vendorName: property.vendor?.name,
      agencyName: property.agency?.name,
      isVerified: property.isVerified,
      isFeatured: property.isFeatured,
      viewCount: property.viewCount,
      createdAt: property.createdAt.toISOString(),
      updatedAt: property.updatedAt.toISOString(),
      slug: property.slug,
    }
  }

  async search(filters: SearchFilters, options: SearchOptions = {}) {
    try {
      const {
        query = '',
        type,
        status,
        minPrice,
        maxPrice,
        bedrooms,
        bathrooms,
        amenities,
        location,
        isVerified,
        isFeatured,
      } = filters

      const {
        sort = 'createdAt:desc',
        page = 1,
        limit = 20,
      } = options

      // Build filter string
      const filterConditions: string[] = []

      if (type?.length) {
        filterConditions.push(`type IN [${type.map(t => `"${t}"`).join(', ')}]`)
      }

      if (status?.length) {
        filterConditions.push(`status IN [${status.map(s => `"${s}"`).join(', ')}]`)
      }

      if (minPrice !== undefined) {
        filterConditions.push(`price >= ${minPrice}`)
      }

      if (maxPrice !== undefined) {
        filterConditions.push(`price <= ${maxPrice}`)
      }

      if (bedrooms?.length) {
        filterConditions.push(`bedrooms IN [${bedrooms.join(', ')}]`)
      }

      if (bathrooms?.length) {
        filterConditions.push(`bathrooms IN [${bathrooms.join(', ')}]`)
      }

      if (amenities?.length) {
        const amenityFilters = amenities.map(amenity => `amenities = "${amenity}"`)
        filterConditions.push(`(${amenityFilters.join(' OR ')})`)
      }

      if (location) {
        filterConditions.push(`(location.city = "${location}" OR location.neighborhood = "${location}" OR location.admin1 = "${location}")`)
      }

      if (isVerified === true) {
        filterConditions.push('isVerified = true')
      }

      if (isFeatured === true) {
        filterConditions.push('isFeatured = true')
      }

      // Always show only active properties
      filterConditions.push('isActive = true')

      const filter = filterConditions.length > 0 ? filterConditions.join(' AND ') : undefined

      // Perform search
      const searchResult = await this.index.search(query, {
        filter,
        sort: [sort],
        offset: (page - 1) * limit,
        limit,
        facets: ['type', 'status', 'bedrooms', 'bathrooms', 'location.city', 'location.neighborhood'],
        attributesToHighlight: ['title', 'description'],
        attributesToCrop: ['description'],
        cropLength: 200,
      })

      return {
        hits: searchResult.hits,
        totalHits: searchResult.estimatedTotalHits || 0,
        totalPages: Math.ceil((searchResult.estimatedTotalHits || 0) / limit),
        currentPage: page,
        facetDistribution: searchResult.facetDistribution,
        processingTimeMs: searchResult.processingTimeMs,
      }
    } catch (error) {
      console.error('Search error:', error)
      throw new Error('Search failed')
    }
  }

  async getSuggestions(query: string, limit = 10) {
    try {
      const result = await this.index.search(query, {
        limit,
        attributesToRetrieve: ['title', 'location', 'type', 'price'],
        attributesToHighlight: ['title'],
      })

      return result.hits.map(hit => ({
        id: hit.id,
        title: hit.title,
        location: hit.location,
        type: hit.type,
        price: hit.price,
        currency: hit.currency,
      }))
    } catch (error) {
      console.error('Suggestions error:', error)
      return []
    }
  }

  async getStats() {
    try {
      const stats = await this.index.getStats()
      return stats
    } catch (error) {
      console.error('Stats error:', error)
      return null
    }
  }
}

export const searchService = new SearchService()

// Initialize search service
if (typeof window === 'undefined') {
  // Only run on server side
  searchService.initialize().catch(console.error)
}