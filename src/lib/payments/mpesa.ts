import axios from 'axios'
import { db } from '@/lib/db'

interface MpesaAuthResponse {
  access_token: string
  expires_in: string
}

interface STKPushResponse {
  MerchantRequestID: string
  CheckoutRequestID: string
  ResponseCode: string
  ResponseDescription: string
  CustomerMessage: string
}

interface STKCallbackBody {
  Body: {
    stkCallback: {
      MerchantRequestID: string
      CheckoutRequestID: string
      ResultCode: number
      ResultDesc: string
      CallbackMetadata?: {
        Item: Array<{
          Name: string
          Value: string | number
        }>
      }
    }
  }
}

class MpesaService {
  private baseUrl: string
  private consumerKey: string
  private consumerSecret: string
  private shortcode: string
  private passkey: string
  private callbackUrl: string

  constructor() {
    this.baseUrl = process.env.MPESA_ENVIRONMENT === 'production' 
      ? 'https://api.safaricom.co.ke' 
      : 'https://sandbox.safaricom.co.ke'
    this.consumerKey = process.env.MPESA_CONSUMER_KEY!
    this.consumerSecret = process.env.MPESA_CONSUMER_SECRET!
    this.shortcode = process.env.MPESA_SHORTCODE!
    this.passkey = process.env.MPESA_PASSKEY!
    this.callbackUrl = process.env.MPESA_CALLBACK_URL!
  }

  private async getAccessToken(): Promise<string> {
    try {
      const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64')
      
      const response = await axios.get(`${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      })

      const data: MpesaAuthResponse = response.data
      return data.access_token
    } catch (error) {
      console.error('M-Pesa auth error:', error)
      throw new Error('Failed to authenticate with M-Pesa')
    }
  }

  private generatePassword(): string {
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3)
    const password = Buffer.from(`${this.shortcode}${this.passkey}${timestamp}`).toString('base64')
    return password
  }

  private getTimestamp(): string {
    return new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3)
  }

  async initiateSTKPush({
    phoneNumber,
    amount,
    accountReference,
    transactionDesc,
    metadata = {},
  }: {
    phoneNumber: string
    amount: number
    accountReference: string
    transactionDesc: string
    metadata?: Record<string, any>
  }): Promise<STKPushResponse> {
    try {
      const accessToken = await this.getAccessToken()
      const password = this.generatePassword()
      const timestamp = this.getTimestamp()

      // Format phone number (remove leading 0, add 254)
      const formattedPhone = phoneNumber.startsWith('0') 
        ? `254${phoneNumber.slice(1)}`
        : phoneNumber.startsWith('254')
        ? phoneNumber
        : `254${phoneNumber}`

      const requestBody = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount),
        PartyA: formattedPhone,
        PartyB: this.shortcode,
        PhoneNumber: formattedPhone,
        CallBackURL: this.callbackUrl,
        AccountReference: accountReference,
        TransactionDesc: transactionDesc,
      }

      const response = await axios.post(
        `${this.baseUrl}/mpesa/stkpush/v1/processrequest`,
        requestBody,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      const stkResponse: STKPushResponse = response.data

      // Store the STK push request in database
      await db.payment.create({
        data: {
          id: stkResponse.CheckoutRequestID,
          vendorId: metadata.userId || 'system',
          amount: Math.round(amount * 100), // Store in cents
          currency: 'KES',
          provider: 'MPESA',
          providerRef: stkResponse.CheckoutRequestID,
          status: 'PENDING',
          purpose: metadata.purpose || 'SUBSCRIPTION',
          metadata: {
            merchantRequestId: stkResponse.MerchantRequestID,
            checkoutRequestId: stkResponse.CheckoutRequestID,
            phoneNumber: formattedPhone,
            accountReference,
            transactionDesc,
            ...metadata,
          },
        },
      })

      return stkResponse
    } catch (error) {
      console.error('STK Push error:', error)
      throw new Error('Failed to initiate M-Pesa payment')
    }
  }

  async handleCallback(callbackBody: STKCallbackBody): Promise<void> {
    try {
      const callback = callbackBody.Body.stkCallback
      const checkoutRequestId = callback.CheckoutRequestID
      
      // Find the payment record
      const payment = await db.payment.findUnique({
        where: { providerRef: checkoutRequestId },
      })

      if (!payment) {
        console.error('Payment not found for CheckoutRequestID:', checkoutRequestId)
        return
      }

      if (callback.ResultCode === 0) {
        // Payment successful
        const callbackMetadata = callback.CallbackMetadata?.Item || []
        const mpesaReceiptNumber = callbackMetadata.find(item => item.Name === 'MpesaReceiptNumber')?.Value
        const transactionDate = callbackMetadata.find(item => item.Name === 'TransactionDate')?.Value
        const phoneNumber = callbackMetadata.find(item => item.Name === 'PhoneNumber')?.Value

        // Update payment status
        await db.payment.update({
          where: { id: payment.id },
          data: {
            status: 'COMPLETED',
            metadata: {
              ...(payment.metadata as any),
              mpesaReceiptNumber,
              transactionDate,
              phoneNumber,
              resultCode: callback.ResultCode,
              resultDesc: callback.ResultDesc,
            },
          },
        })

        // Process the payment based on purpose
        await this.processSuccessfulPayment(payment)
      } else {
        // Payment failed
        await db.payment.update({
          where: { id: payment.id },
          data: {
            status: 'FAILED',
            failureReason: callback.ResultDesc,
            metadata: {
              ...(payment.metadata as any),
              resultCode: callback.ResultCode,
              resultDesc: callback.ResultDesc,
            },
          },
        })
      }
    } catch (error) {
      console.error('Error handling M-Pesa callback:', error)
    }
  }

  private async processSuccessfulPayment(payment: any): Promise<void> {
    const metadata = payment.metadata as any

    switch (payment.purpose) {
      case 'SUBSCRIPTION':
        if (metadata.planId) {
          const plan = await db.plan.findUnique({ where: { id: metadata.planId } })
          if (plan) {
            const startAt = new Date()
            const endAt = new Date()
            if (plan.interval === 'MONTH') {
              endAt.setMonth(endAt.getMonth() + 1)
            } else {
              endAt.setFullYear(endAt.getFullYear() + 1)
            }

            await db.subscription.create({
              data: {
                vendorId: payment.vendorId,
                planId: metadata.planId,
                status: 'ACTIVE',
                startAt,
                endAt,
                renewalAt: endAt,
                provider: 'MPESA',
                providerSubId: payment.providerRef,
                entitlementSnapshot: plan.features,
              },
            })
          }
        }
        break

      case 'BOOST':
        if (metadata.propertyId && metadata.days) {
          const startAt = new Date()
          const endAt = new Date()
          endAt.setDate(endAt.getDate() + parseInt(metadata.days))

          await db.boost.create({
            data: {
              propertyId: metadata.propertyId,
              startAt,
              endAt,
              amount: payment.amount,
              currency: payment.currency,
            },
          })

          // Update property boost status
          await db.property.update({
            where: { id: metadata.propertyId },
            data: { boostedUntil: endAt },
          })
        }
        break
    }
  }
  public async querySTKStatus(checkoutRequestId: string): Promise<any> {
    try {
      const accessToken = await this.getAccessToken()
      const password = this.generatePassword()
      const timestamp = this.getTimestamp()

      const requestBody = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }

      const response = await axios.post(
        `${this.baseUrl}/mpesa/stkpushquery/v1/query`,
        requestBody,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      )

      return response.data
    } catch (error) {
      console.error('STK Status Query error:', error)
      throw new Error('Failed to query M-Pesa transaction status')
    }
  }
}

export const mpesaService = new MpesaService()