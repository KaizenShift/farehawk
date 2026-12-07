import Stripe from "stripe";

let client: Stripe | undefined;

/**
 * Returns the shared Stripe client, creating it on first use.
 * Construction is deferred so that importing this module (e.g. during
 * `next build` page-data collection) does not require STRIPE_SECRET_KEY.
 */
export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error(
        "STRIPE_SECRET_KEY is not set; cannot create the Stripe client."
      );
    }
    client = new Stripe(key, { apiVersion: "2025-03-31.basil" });
  }
  return client;
}
