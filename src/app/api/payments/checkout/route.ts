import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    if (!stripe || !process.env.STRIPE_PRICE_ID) {
      return NextResponse.json(
        { error: "Stripe checkout is not enabled yet, but JobPilot remains free during beta." },
        { status: 503 }
      );
    }

    const origin =
      req.headers.get("origin") ||
      process.env.APP_URL ||
      `${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"}`;

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          price: process.env.STRIPE_PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: `${origin}/dashboard?checkout=success`,
      cancel_url: `${origin}/?checkout=cancel`,
      automatic_tax: { enabled: true },
      allow_promotion_codes: true,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("STRIPE_CHECKOUT_ERROR:", err);
    return NextResponse.json(
      { error: "We could not start checkout right now. Try again in a moment." },
      { status: 500 }
    );
  }
}
