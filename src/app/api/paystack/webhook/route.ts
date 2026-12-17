import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { handlePaystackEvent } from "@/features/billing/data";
import { queryPublic } from "@/library/db/pool";
import { isValidPaystackSignature } from "@/library/paystack";

export const dynamic = "force-dynamic";

/**
 * Paystack calls this when a payment succeeds or fails and when a subscription ends. The body is
 * only trusted when its signature matches our secret key. Paystack sends no event id, so the hash
 * of the body stands in for one: a repeated delivery is applied once.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!isValidPaystackSignature(rawBody, request.headers.get("x-paystack-signature"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let event: PaystackEvent;
  try {
    event = JSON.parse(rawBody) as PaystackEvent;
  } catch {
    return new NextResponse("Invalid body", { status: 400 });
  }

  const eventId = createHash("sha256").update(rawBody).digest("hex");
  try {
    await queryPublic(
      `insert into webhook_events (provider, event_id, event_type, payload) values ('paystack', $1, $2, $3::jsonb)
       on conflict (provider, event_id) do nothing`,
      [eventId, event.event, rawBody],
    );
    const seen = await queryPublic<{ processed: boolean }>(
      `select processed_at is not null as processed from webhook_events where provider = 'paystack' and event_id = $1`,
      [eventId],
    );
    if (seen[0]?.processed) return NextResponse.json({ received: true });

    await handlePaystackEvent(event);
    await queryPublic(`update webhook_events set processed_at = now() where provider = 'paystack' and event_id = $1`, [eventId]);
    return NextResponse.json({ received: true });
  } catch {
    // A failure answers 500 so Paystack delivers the event again.
    return new NextResponse("Could not process the event", { status: 500 });
  }
}
