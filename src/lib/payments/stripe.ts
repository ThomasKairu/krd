import Stripe from 'stripe'
import { db } from '@/lib/db'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
  typescript: true,
})

export async function createStripeCheckoutSession({
  userId,
  planId,
  priceId,
  successUrl,
  cancelUrl,
}: {
  userId: string
  planId: string
  priceId: string
  successUrl: string
  cancelUrl: string
}) {
  try {
    // Get user and plan details
    const [user, plan] = await Promise.all([
      db.user.findUnique({ where: { id: userId } }),
      db.plan.findUnique({ where: { id: planId } }),
    ])

    if (!user || !plan) {
      throw new Error('User or plan not found')
    }

    // Create or retrieve Stripe customer
    let stripeCustomerId = user.stripeCustomerId
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email!,
        name: user.name || undefined,
        metadata: {
          userId: user.id,
          role: user.role,
        },
      })
      
      stripeCustomerId = customer.id
      await db.user.update({
        where: { id: userId },
        data: { stripeCustomerId },
      })
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      billing_address_collection: 'required',
      customer_update: {
        address: 'auto',
        name: 'auto',
      },
      metadata: {
        userId,
        planId,
      },
      subscription_data: {
        metadata: {
          userId,
          planId,
        },
      },
    })

    return { sessionId: session.id, url: session.url }
  } catch (error) {
    console.error('Error creating Stripe checkout session:', error)
    throw new Error('Failed to create checkout session')
  }
}

export async function createStripeBoostPayment({
  userId,
  propertyId,
  amount,
  days = 7,
}: {
  userId: string
  propertyId: string
  amount: number
  days?: number
}) {
  try {
    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) throw new Error('User not found')

    let stripeCustomerId = user.stripeCustomerId
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email!,
        name: user.name || undefined,
        metadata: { userId: user.id },
      })
      stripeCustomerId = customer.id
      await db.user.update({
        where: { id: userId },
        data: { stripeCustomerId },
      })
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // Convert to cents
      currency: 'kes',
      customer: stripeCustomerId,
      metadata: {
        userId,
        propertyId,
        purpose: 'boost',
        days: days.toString(),
      },
      description: `Property boost for ${days} days`,
    })

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    }
  } catch (error) {
    console.error('Error creating boost payment:', error)
    throw new Error('Failed to create boost payment')
  }
}