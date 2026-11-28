import Stripe from "stripe";
import { getStripeSecretKey } from "@/lib/stripe-config";

let cached: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = getStripeSecretKey();
  if (!key) return null;
  if (!cached) {
    cached = new Stripe(key, {
      apiVersion: "2025-02-24.acacia",
      typescript: true,
    });
  }
  return cached;
}
