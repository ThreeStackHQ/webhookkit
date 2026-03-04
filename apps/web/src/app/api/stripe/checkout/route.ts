import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { auth } from '@/lib/auth'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-02-24.acacia',
  })
}

const checkoutSchema = z.object({
  tier: z.enum(['pro', 'business']),
})

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ status: 'fail', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const result = checkoutSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { status: 'fail', message: 'Validation failed' },
        { status: 422 }
      )
    }

    const priceMap: Record<string, string | undefined> = {
      pro: process.env.STRIPE_PRICE_PRO,
      business: process.env.STRIPE_PRICE_BUSINESS,
    }

    const priceId = priceMap[result.data.tier]
    if (!priceId) {
      return NextResponse.json({ status: 'fail', message: 'Price not configured' }, { status: 500 })
    }

    const stripe = getStripe()
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: process.env.NEXTAUTH_URL + '/dashboard?upgraded=true',
      cancel_url: process.env.NEXTAUTH_URL + '/pricing',
      client_reference_id: session.user.id,
    })

    return NextResponse.json({
      status: 'success',
      data: { url: checkoutSession.url },
    })
  } catch (error) {
    console.error('Checkout error:', error)
    return NextResponse.json({ status: 'fail', message: 'Internal server error' }, { status: 500 })
  }
}
