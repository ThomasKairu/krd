import { NextRequest, NextResponse } from 'next/server'
import { mpesaService } from '@/lib/payments/mpesa'
import { z } from 'zod'

const statusSchema = z.object({
  checkoutRequestId: z.string(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validated = statusSchema.parse(body)

    const { checkoutRequestId } = validated

    // This is a placeholder for a more robust implementation
    // that would query the M-Pesa API for the transaction status.
    const status = await mpesaService.querySTKStatus(checkoutRequestId)

    return NextResponse.json(status)
  } catch (error) {
    console.error('M-Pesa status error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Validation error',
        details: error.errors,
      }, { status: 400 })
    }

    return NextResponse.json({
      error: 'Failed to get transaction status',
      message: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 })
  }
}