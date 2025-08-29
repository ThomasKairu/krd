import { NextRequest, NextResponse } from 'next/server'
import { searchService, SearchFilters } from '@/lib/search'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    
    // Parse search parameters
    const query = searchParams.get('q') || ''
    const type = searchParams.get('type')?.split(',').filter(Boolean)
    const status = searchParams.get('status')?.split(',').filter(Boolean)
    const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined
    const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined
    const bedrooms = searchParams.get('bedrooms')?.split(',').map(Number).filter(n => !isNaN(n))
    const bathrooms = searchParams.get('bathrooms')?.split(',').map(Number).filter(n => !isNaN(n))
    const amenities = searchParams.get('amenities')?.split(',').filter(Boolean)
    const location = searchParams.get('location') || undefined
    const isVerified = searchParams.get('verified') === 'true'
    const isFeatured = searchParams.get('featured') === 'true'
    
    const sort = searchParams.get('sort') || 'createdAt:desc'
    const page = Number(searchParams.get('page')) || 1
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 50)
    
    // Handle geographic bounds for map search
    let bounds: SearchFilters['bounds']
    const boundsParam = searchParams.get('bounds')
    if (boundsParam) {
      try {
        const [north, south, east, west] = boundsParam.split(',').map(Number)
        if (!isNaN(north) && !isNaN(south) && !isNaN(east) && !isNaN(west)) {
          bounds = { north, south, east, west }
        }
      } catch (error) {
        console.error('Invalid bounds parameter:', error)
      }
    }

    const filters: SearchFilters = {
      query,
      type,
      status,
      minPrice,
      maxPrice,
      bedrooms,
      bathrooms,
      amenities,
      location,
      bounds,
      isVerified,
      isFeatured,
    }

    const options = { sort, page, limit }

    // If bounds are provided, use PostGIS for geographic filtering
    if (bounds) {
      const result = await searchWithGeoBounds(filters, options)
      return NextResponse.json(result)
    }

    // Use Meilisearch for text-based search
    const result = await searchService.search(filters, options)
    return NextResponse.json(result)

  } catch (error) {
    console.error('Search API error:', error)
    return NextResponse.json(
      { error: 'Search failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

async function searchWithGeoBounds(filters: SearchFilters, options: any) {
  const {
    query,
    type,
    status,
    minPrice,
    maxPrice,
    bedrooms,
    bathrooms,
    amenities,
    isVerified,
    isFeatured,
    bounds,
  } = filters

  const { sort, page, limit } = options

  // Build WHERE conditions
  const conditions: string[] = ['p.isActive = true', 'p.publishedAt IS NOT NULL']
  const params: any[] = []
  let paramIndex = 1

  if (bounds) {
    conditions.push(`
      ST_Within(
        ST_GeomFromText(p.coordinates), 
        ST_MakeEnvelope(${paramIndex}, ${paramIndex + 1}, ${paramIndex + 2}, ${paramIndex + 3}, 4326)
      )
    `)
    params.push(bounds.west, bounds.south, bounds.east, bounds.north)
    paramIndex += 4
  }

  if (type?.length) {
    conditions.push(`p.type = ANY($${paramIndex}::text[])`)
    params.push(type)
    paramIndex++
  }

  if (status?.length) {
    conditions.push(`p.status = ANY($${paramIndex}::text[])`)
    params.push(status)
    paramIndex++
  }

  if (minPrice !== undefined) {
    conditions.push(`p.price >= $${paramIndex}`)
    params.push(minPrice)
    paramIndex++
  }

  if (maxPrice !== undefined) {
    conditions.push(`p.price <= $${paramIndex}`)
    params.push(maxPrice)
    paramIndex++
  }

  if (bedrooms?.length) {
    conditions.push(`p.bedrooms = ANY($${paramIndex}::int[])`)
    params.push(bedrooms)
    paramIndex++
  }

  if (bathrooms?.length) {
    conditions.push(`p.bathrooms = ANY($${paramIndex}::int[])`)
    params.push(bathrooms)
    paramIndex++
  }

  if (amenities?.length) {
    conditions.push(`p.amenities && $${paramIndex}::text[]`)
    params.push(amenities)
    paramIndex++
  }

  if (isVerified) {
    conditions.push('p.isVerified = true')
  }

  if (isFeatured) {
    conditions.push('p.isFeatured = true')
  }

  if (query) {
    conditions.push(`(
      p.title ILIKE $${paramIndex} OR 
      p.description ILIKE $${paramIndex} OR
      l.city ILIKE $${paramIndex} OR
      l.neighborhood ILIKE $${paramIndex}
    )`)
    params.push(`%${query}%`)
    paramIndex++
  }

  // Build ORDER BY
  let orderBy = 'p.createdAt DESC'
  switch (sort) {
    case 'price:asc':
      orderBy = 'p.price ASC'
      break
    case 'price:desc':
      orderBy = 'p.price DESC'
      break
    case 'newest':
    case 'createdAt:desc':
      orderBy = 'p.createdAt DESC'
      break
    case 'oldest':
    case 'createdAt:asc':
      orderBy = 'p.createdAt ASC'
      break
    case 'views':
      orderBy = 'p.viewCount DESC'
      break
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const offset = (page - 1) * limit

  // Count total results
  const countQuery = `
    SELECT COUNT(*) as total
    FROM properties p
    LEFT JOIN locations l ON p.locationId = l.id
    LEFT JOIN users v ON p.vendorId = v.id
    LEFT JOIN agencies a ON p.agencyId = a.id
    ${whereClause}
  `

  // Get paginated results
  const dataQuery = `
    SELECT 
      p.id, p.title, p.slug, p.description, p.type, p.status,
      p.price, p.currency, p.bedrooms, p.bathrooms, p.sizeSqm,
      p.amenities, p.isVerified, p.isFeatured, p.viewCount,
      p.createdAt, p.updatedAt, p.coordinates,
      ST_X(ST_GeomFromText(p.coordinates)) as longitude,
      ST_Y(ST_GeomFromText(p.coordinates)) as latitude,
      l.city, l.neighborhood, l.admin1, l.admin2,
      v.name as vendorName,
      a.name as agencyName,
      ARRAY_AGG(DISTINCT m.url) FILTER (WHERE m.url IS NOT NULL) as images
    FROM properties p
    LEFT JOIN locations l ON p.locationId = l.id
    LEFT JOIN users v ON p.vendorId = v.id
    LEFT JOIN agencies a ON p.agencyId = a.id
    LEFT JOIN media m ON p.id = m.propertyId AND m.kind = 'IMAGE'
    ${whereClause}
    GROUP BY p.id, l.id, v.id, a.id
    ORDER BY ${orderBy}
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `

  try {
    const [countResult, dataResult] = await Promise.all([
      db.$queryRawUnsafe(countQuery, ...params),
      db.$queryRawUnsafe(dataQuery, ...params, limit, offset)
    ])

    const total = Number((countResult as any)[0].total)
    const hits = (dataResult as any[]).map(row => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description,
      type: row.type,
      status: row.status,
      price: row.price,
      currency: row.currency,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      sizeSqm: row.sizesqm,
      amenities: row.amenities || [],
      location: {
        city: row.city,
        neighborhood: row.neighborhood,
        admin1: row.admin1,
        admin2: row.admin2,
      },
      coordinates: row.longitude && row.latitude ? {
        lng: Number(row.longitude),
        lat: Number(row.latitude),
      } : null,
      images: row.images || [],
      vendorName: row.vendorname,
      agencyName: row.agencyname,
      isVerified: row.isverified,
      isFeatured: row.isfeatured,
      viewCount: row.viewcount,
      createdAt: row.createdat,
      updatedAt: row.updatedat,
    }))

    return {
      hits,
      totalHits: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      processingTimeMs: 0, // Not available for PostGIS
    }

  } catch (error) {
    console.error('PostGIS search error:', error)
    throw error
  }
}