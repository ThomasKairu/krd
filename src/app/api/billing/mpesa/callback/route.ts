import { NextRequest, NextResponse } from 'next/server'
import { mpesaService } from '@/lib/payments/mpesa'

export async function POST(req: NextRequest) {
  try {
    const callbackBody = await req.json()
    
    console.log('M-Pesa callback received:', JSON.stringify(callbackBody, null, 2))
    
    await mpesaService.handleCallback(callbackBody)
    
    return NextResponse.json({ 
      ResultCode: 0,
      ResultDesc: "Accepted"
    })
  } catch (error) {
    console.error('M-Pesa callback error:', error)
    return NextResponse.json({ 
      ResultCode: 1,
      ResultDesc: "Failed to process callback"
    }, { status: 500 })
  }
}