import { NextRequest, NextResponse } from 'next/server'
import getServerSession from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { leadSchema } from '@/lib/validations'
import { notificationService } from '@/lib/notifications'
import { ratelimit } from '@/lib/ratelimit'

export async function POST(req: NextRequest) {
  try {
    // Rate limiting for lead submissions
    const ip = req.ip ?? '127.0.0.1'
    const { success, limit, reset, remaining } = await ratelimit.limit(
      `lead_${ip}`,
      { limit: 5, window: "1h" } // 5 leads per hour per IP
    )

    if (!success) {
      return NextResponse.json(
        { 
          error: 'Too many lead submissions', 
          limit,
          reset,
          remaining: 0 
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': reset.toString(),
          },
        }
      )
    }

    const body = await req.json()
    const validatedData = leadSchema.parse(body)

    // Check if property exists and is active
    const property = await db.property.findUnique({
      where: { id: validatedData.propertyId },
      include: {
        vendor: { select: { id: true, name: true, email: true, phone: true } },
      },
    })

    if (!property || !property.isActive) {
      return NextResponse.json(
        { error: 'Property not found or inactive' },
        { status: 404 }
      )
    }

    // Get session to associate lead with user if logged in
    const session = await getServerSession(authOptions) as any
    
    // Check for duplicate leads (same email + property within 24 hours)
    const recentLead = await db.lead.findFirst({
      where: {
        propertyId: validatedData.propertyId,
        email: validatedData.email,
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 hours ago
        },
      },
    })

    if (recentLead) {
      return NextResponse.json(
        { error: 'You have already submitted an inquiry for this property recently' },
        { status: 409 }
      )
    }

    // Create lead
    const lead = await db.lead.create({
      data: {
        ...validatedData,
        fromUserId: session?.user?.id,
        assignedToId: property.vendorId,
        metadata: {
          userAgent: req.headers.get('user-agent'),
          referrer: req.headers.get('referer'),
          ip,
        },
      },
      include: {
        property: {
          select: { title: true, slug: true },
        },
      },
    })

    // Send notifications to vendor
    await notificationService.notifyNewLead({
      leadId: lead.id,
      propertyTitle: property.title,
      leadName: validatedData.name,
      leadEmail: validatedData.email,
      leadPhone: validatedData.phone,
      leadMessage: validatedData.message,
      vendorId: property.vendorId,
    })

    return NextResponse.json(
      { 
        success: true, 
        leadId: lead.id,
        message: 'Your inquiry has been sent successfully. The agent will contact you soon.' 
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Lead submission error:', error)
    
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.message },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to submit inquiry' },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as any
    if (!session?.user || (session.user.role !== 'VENDOR' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const page = Number(searchParams.get('page')) || 1
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 50)
    const status = searchParams.get('status')
    const propertyId = searchParams.get('propertyId')

    const where: any = {}
    
    // Admin can see all leads, vendors only their own
    if (session.user.role !== 'ADMIN') {
      where.property = {
        vendorId: session.user.id,
      }
    }
    
    if (status) where.status = status
    if (propertyId) where.propertyId = propertyId

    const [leads, total] = await Promise.all([
      db.lead.findMany({
        where,
        include: {
          property: {
            select: { 
              id: true, 
              title: true, 
              slug: true, 
              price: true, 
              currency: true,
            },
          },
          fromUser: {
            select: { id: true, name: true, avatar: true },
          },
          assignedTo: {
            select: { id: true, name: true, avatar: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.lead.count({ where }),
    ])

    return NextResponse.json({
      leads,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page,
        limit,
      },
    })
  } catch (error) {
    console.error('Get leads error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch leads' },
      { status: 500 }
    )
  }
}