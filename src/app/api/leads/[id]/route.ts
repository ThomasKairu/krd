import { NextRequest, NextResponse } from 'next/server'
import getServerSession from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as any
    if (!session?.user || (session.user.role !== 'VENDOR' && session.user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { status, notes } = body

    // Check ownership
    const existingLead = await db.lead.findUnique({
      where: { id: params.id },
      include: {
        property: { select: { vendorId: true } },
      },
    })

    if (!existingLead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    // Only allow vendors to update their own leads (unless admin)
    if (session.user.role !== 'ADMIN' && existingLead.property.vendorId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const updatedData: any = {}
    if (status) updatedData.status = status
    if (notes !== undefined) updatedData.notes = notes

    // Update response count and timestamp if status changes to contacted
    if (status === 'CONTACTED' && existingLead.status !== 'CONTACTED') {
      updatedData.responseCount = { increment: 1 }
      updatedData.lastResponseAt = new Date()
    }

    const updatedLead = await db.lead.update({
      where: { id: params.id },
      data: updatedData,
      include: {
        property: {
          select: { title: true, slug: true },
        },
      },
    })

    return NextResponse.json({ lead: updatedLead })
  } catch (error) {
    console.error('Update lead error:', error)
    return NextResponse.json(
      { error: 'Failed to update lead' },
      { status: 500 }
    )
  }
}