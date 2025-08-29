import { NextRequest, NextResponse } from 'next/server'
import getServerSession from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { searchService } from '@/lib/search'
import { propertySchema } from '@/lib/validations'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const property = await db.property.findFirst({
      where: {
        OR: [
          { id: params.id },
          { slug: params.id }
        ]
      },
      include: {
        location: true,
        vendor: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            avatar: true, 
            phone: true,
          },
        },
        agency: {
          select: { 
            id: true, 
            name: true, 
            logoUrl: true, 
            phone: true, 
            email: true,
            website: true,
          },
        },
        media: {
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: { favorites: true, leads: true },
        },
      },
    })

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    // Increment view count
    await db.property.update({
      where: { id: property.id },
      data: { viewCount: { increment: 1 } },
    })

    // Get similar properties
    const similarProperties = await db.property.findMany({
      where: {
        id: { not: property.id },
        type: property.type,
        status: property.status,
        locationId: property.locationId,
        isActive: true,
        publishedAt: { not: null },
      },
      include: {
        location: true,
        vendor: { select: { name: true } },
        media: {
          where: { kind: 'IMAGE' },
          orderBy: { sortOrder: 'asc' },
          take: 1,
        },
      },
      take: 6,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      property: {
        ...property,
        viewCount: property.viewCount + 1,
      },
      similarProperties,
    })
  } catch (error) {
    console.error('Get property error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch property' },
      { status: 500 }
    )
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as any
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check ownership or admin access
    const existingProperty = await db.property.findUnique({
      where: { id: params.id },
      select: { vendorId: true },
    })

    if (!existingProperty) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    if (existingProperty.vendorId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const validatedData = propertySchema.partial().parse(body)

    const updatedProperty = await db.property.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        location: true,
        vendor: { select: { name: true } },
        agency: { select: { name: true } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    })

    // Update search index
    await searchService.updateProperty(params.id)

    return NextResponse.json({ property: updatedProperty })
  } catch (error) {
    console.error('Update property error:', error)
    return NextResponse.json(
      { error: 'Failed to update property' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as any
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check ownership or admin access
    const existingProperty = await db.property.findUnique({
      where: { id: params.id },
      select: { vendorId: true },
    })

    if (!existingProperty) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    if (existingProperty.vendorId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Soft delete - deactivate instead of hard delete
    await db.property.update({
      where: { id: params.id },
      data: { 
        isActive: false,
        publishedAt: null,
      },
    })

    // Remove from search index
    await searchService.deleteProperty(params.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete property error:', error)
    return NextResponse.json(
      { error: 'Failed to delete property' },
      { status: 500 }
    )
  }
}