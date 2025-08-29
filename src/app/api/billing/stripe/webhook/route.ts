import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import Stripe from 'stripe'
import { stripe } from '@/lib/payments/stripe'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = headers().get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 })
  }

  try {
    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )

    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session)
        break
      
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice)
        break

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionCancelled(event.data.object as Stripe.Subscription)
        break

      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent)
        break
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Stripe webhook error:', error)
    return NextResponse.json({ error: 'Webhook error' }, { status: 400 })
  }
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const { userId, planId } = session.metadata || {}
  
  if (!userId || !planId) return

  const plan = await db.plan.findUnique({ where: { id: planId } })
  if (!plan) return

  const startAt = new Date()
  const endAt = new Date()
  if (plan.interval === 'MONTH') {
    endAt.setMonth(endAt.getMonth() + 1)
  } else {
    endAt.setFullYear(endAt.getFullYear() + 1)
  }

  await db.subscription.create({
    data: {
      vendorId: userId,
      planId,
      status: 'ACTIVE',
      startAt,
      endAt,
      renewalAt: endAt,
      provider: 'STRIPE',
      providerSubId: session.subscription as string,
      entitlementSnapshot: plan.features,
    },
  })

  // Record payment
  await db.payment.create({
    data: {
      vendorId: userId,
      amount: session.amount_total!,
      currency: session.currency!.toUpperCase(),
      provider: 'STRIPE',
      providerRef: session.id,
      status: 'COMPLETED',
      purpose: 'SUBSCRIPTION',
      metadata: {
        planId,
        subscriptionId: session.subscription as string,
      },
    },
  })
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  const subscriptionId = invoice.subscription as string
  if (!subscriptionId) return

  const subscription = await db.subscription.findUnique({
    where: { providerSubId: subscriptionId },
  })

  if (!subscription) return

  // Extend subscription
  const plan = await db.plan.findUnique({ where: { id: subscription.planId } })
  if (!plan) return

  const newEndAt = new Date(subscription.endAt)
  if (plan.interval === 'MONTH') {
    newEndAt.setMonth(newEndAt.getMonth() + 1)
  } else {
    newEndAt.setFullYear(newEndAt.getFullYear() + 1)
  }

  await db.subscription.update({
    where: { id: subscription.id },
    data: {
      endAt: newEndAt,
      renewalAt: newEndAt,
      status: 'ACTIVE',
    },
  })

  // Record renewal payment
  await db.payment.create({
    data: {
      vendorId: subscription.vendorId,
      amount: invoice.amount_paid,
      currency: invoice.currency.toUpperCase(),
      provider: 'STRIPE',
      providerRef: invoice.id,
      status: 'COMPLETED',
      purpose: 'SUBSCRIPTION',
      metadata: {
        planId: subscription.planId,
        subscriptionId,
        renewal: true,
      },
    },
  })
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const dbSubscription = await db.subscription.findUnique({
    where: { providerSubId: subscription.id },
  })

  if (!dbSubscription) return

  let status: any = 'ACTIVE'
  switch (subscription.status) {
    case 'past_due':
      status = 'PAST_DUE'
      break
    case 'canceled':
      status = 'CANCELLED'
      break
    case 'incomplete_expired':
      status = 'EXPIRED'
      break
  }

  await db.subscription.update({
    where: { id: dbSubscription.id },
    data: { status },
  })
}

async function handleSubscriptionCancelled(subscription: Stripe.Subscription) {
  await db.subscription.updateMany({
    where: { providerSubId: subscription.id },
    data: { 
      status: 'CANCELLED',
      cancelledAt: new Date(),
    },
  })
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const { userId, propertyId, purpose, days } = paymentIntent.metadata

  if (purpose === 'boost' && propertyId && days) {
    const startAt = new Date()
    const endAt = new Date()
    endAt.setDate(endAt.getDate() + parseInt(days))

    await db.boost.create({
      data: {
        propertyId,
        startAt,
        endAt,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency.toUpperCase(),
      },
    })

    await db.property.update({
      where: { id: propertyId },
      data: { boostedUntil: endAt },
    })

    await db.payment.create({
      data: {
        vendorId: userId,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency.toUpperCase(),
        provider: 'STRIPE',
        providerRef: paymentIntent.id,
        status: 'COMPLETED',
        purpose: 'BOOST',
        metadata: {
          propertyId,
          days: parseInt(days),
        },
      },
    })
  }
}