import { NextRequest, NextResponse } from 'next/server'
import getServerSession from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mpesaService } from '@/lib/payments/mpesa'
import { z } from 'zod'

const stkPushSchema = z.object({
  phoneNumber: z.string().regex(/^(0|254)[\d]{9}$/, 'Invalid phone number format'),
  amount: z.number().min(1, 'Amount must be at least 1 KES'),
  planId: z.string().optional(),
  propertyId: z.string().optional(),
  purpose: z.enum(['subscription', 'boost', 'badge']).default('subscription'),
  days: z.number().min(1).max(30).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as any
    if (!session?.data?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const validated = stkPushSchema.parse(body)

    const { phoneNumber, amount, planId, propertyId, purpose, days } = validated

    // Generate account reference and description
    let accountReference = `RE-${session.data.user.id.slice(-6).toUpperCase()}`
    let transactionDesc = 'Kenya Real Estate'

    switch (purpose) {
      case 'subscription':
        accountReference += '-SUB'
        transactionDesc = 'Subscription Payment'
        break
      case 'boost':
        accountReference += '-BOOST'
        transactionDesc = 'Property Boost'
        break
      case 'badge':
        accountReference += '-BADGE'
        transactionDesc = 'Verification Badge'
        break
    }

    const stkResponse = await mpesaService.initiateSTKPush({
      phoneNumber,
      amount,
      accountReference,
      transactionDesc,
      metadata: {
        userId: session.data.user.id,
        planId,
        propertyId,
        purpose,
        days,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'STK push sent successfully',
      checkoutRequestId: stkResponse.CheckoutRequestID,
      merchantRequestId: stkResponse.MerchantRequestID,
    })
  } catch (error) {
    console.error('STK push error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Validation error',
        details: error.errors,
      }, { status: 400 })
    }

    return NextResponse.json({
      error: 'Failed to initiate payment',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 })
  }
}