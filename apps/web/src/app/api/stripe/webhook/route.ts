import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getDb, subscriptions } from '@webhookkit/db'
import { eq } from 'drizzle-orm'

export const dynamic = 'force-dynamic'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-02-24.acacia',
  })
}

export async function POST(req: Request) {
  try {
    const body = await req.text()
    const sig = req.headers.get('stripe-signature')

    if (!sig) {
      return NextResponse.json({ status: 'fail', message: 'Missing signature' }, { status: 400 })
    }

    const stripe = getStripe()

    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
    } catch {
      return NextResponse.json({ status: 'fail', message: 'Invalid signature' }, { status: 400 })
    }

    const db = getDb()

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.userId
        if (!userId) break

        const priceId = sub.items.data[0]?.price.id
        let tier = 'free'
        if (priceId === process.env.STRIPE_PRICE_PRO) tier = 'pro'
        else if (priceId === process.env.STRIPE_PRICE_BUSINESS) tier = 'business'

        await db
          .update(subscriptions)
          .set({
            tier,
            status: sub.status === 'active' ? 'active' : 'inactive',
            stripeCustomerId: sub.customer as string,
            stripePriceId: priceId,
            stripeSubscriptionId: sub.id,
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.userId, userId))
        break
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.userId
        if (!userId) break

        await db
          .update(subscriptions)
          .set({
            tier: 'free',
            status: 'inactive',
            stripeSubscriptionId: null,
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.userId, userId))
        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Stripe webhook error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
