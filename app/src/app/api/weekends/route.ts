import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { searchWeekends } from "@/lib/sidecar";
import { TIER_LIMITS, type PlanTier } from "@/lib/constants";
import { isAdmin, ADMIN_LIMITS } from "@/lib/admin";
import { NextResponse } from "next/server";

// Keep in step with WeekendGetawayRequest in api/models/requests.py
const DEFAULT_WEEKS_AHEAD = 8;
const MAX_WEEKS_AHEAD = 12;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userIsAdmin = await isAdmin(user.id);

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("tier")
    .eq("user_id", user.id)
    .single();
  const tier: PlanTier = (sub?.tier as PlanTier) || "free";
  const limits = userIsAdmin ? ADMIN_LIMITS : TIER_LIMITS[tier];

  // Check rate limit (skip for admins)
  const admin = createAdminClient();
  if (!userIsAdmin) {
    const { data: countData } = await admin.rpc("increment_search_count", {
      p_user_id: user.id,
    });
    if (countData && countData > limits.searches_per_day) {
      return NextResponse.json(
        {
          error: "Daily search limit reached",
          limit: limits.searches_per_day,
          tier,
        },
        { status: 429 }
      );
    }
  }

  const body = await request.json();

  try {
    const weeksAhead = Math.min(
      Math.max(Math.trunc(Number(body.weeks_ahead)) || DEFAULT_WEEKS_AHEAD, 1),
      MAX_WEEKS_AHEAD
    );

    const results = await searchWeekends({
      origin: body.origin,
      max_budget: body.max_budget || null,
      weeks_ahead: weeksAhead,
      cabin_class: body.cabin_class || "economy",
    });

    return NextResponse.json(results);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Weekend search failed";
    const status = message.includes("429") ? 429 : 500;
    return NextResponse.json(
      {
        error:
          status === 429
            ? "Flight data is temporarily unavailable due to high demand. Please wait a moment and try again."
            : message,
        retryable: status === 429,
      },
      { status }
    );
  }
}
