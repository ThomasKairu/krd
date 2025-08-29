import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { searchService } from '@/lib/search'
import { propertySchema } from '@/lib/validations'
import slugify from 'slugify'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = Number(searchParams.get('page')) || 1
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 50)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const featured = searchParams.get('featured') === 'true'
    
    const where: any = {
      isActive: true,
      publishedAt: { not: null },
    }
    
    if (status) where.status = status
    if (type) where.type = type
    if (featured) where.isFeatured = true

    const [properties, total] = await Promise.all([
      db.property.findMany({
        where,
        include: {
          location: true,
          vendor: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          agency: {
            select: { id: true, name: true, logoUrl: true },
          },
          media: {
            where: { kind: 'IMAGE' },
            orderBy: { sortOrder: 'asc' },
            take: 5,
          },
          _count: {
            select: { favorites: true, leads: true },
          },
        },
        orderBy: [
          { isFeatured: 'desc' },
          { boostedUntil: 'desc' },
          { createdAt: 'desc' },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.property.count({ where }),
    ])

    return NextResponse.json({
      properties,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page,
        limit,
      },
    })
  } catch (error) {
    console.error('Listings API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch listings' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as any
    if (!session?.user || (session.user.role !== 'VENDOR' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const validatedData = propertySchema.parse(body)

    // Check subscription limits
    const subscription = await db.subscription.findFirst({
      where: {
        vendorId: session.user.id,
        status: 'ACTIVE',
        endAt: { gt: new Date() },
      },
      include: { plan: true },
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Active subscription required to create listings' },
        { status: 403 }
      )
    }

    // Check listing limits
    const currentListings = await db.property.count({
      where: {
        vendorId: session.user.id,
        isActive: true,
      },
    })

    if (subscription.plan.listingLimit && currentListings >= subscription.plan.listingLimit) {
      return NextResponse.json(
        { error: `Listing limit reached (${subscription.plan.listingLimit}). Upgrade your plan or deactivate existing listings.` },
        { status: 403 }
      )
    }

    // Generate unique slug
    const baseSlug = slugify(`${validatedData.title} ${validatedData.locationId}`, {
      lower: true,
      strict: true,
    }).slice(0, 180)
    
    let slug = baseSlug
    let suffix = 1
    while (await db.property.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`
    }

    // Create property
    const property = await db.property.create({
      data: {
        ...validatedData,
        slug,
        vendorId: session.user.id,
        publishedAt: new Date(),
      },
      include: {
        location: true,
        vendor: { select: { name: true } },
        agency: { select: { name: true } },
        media: { where: { kind: 'IMAGE' }, orderBy: { sortOrder: 'asc' } },
      },
    })

    // Index in search
    await searchService.indexProperty(property)

    return NextResponse.json({ property }, { status: 201 })
  } catch (error) {
    console.error('Create property error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create property' },
      { status: 500 }
    )
  }
}