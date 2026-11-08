# PayMind

PayMind is a freelancer protection workspace for cross-border projects. It connects contract review, milestone planning, PayPal Sandbox payment records, client review, and digital delivery evidence.

## Main areas

- **Overview:** project status and milestone summary (seeded demonstration data).
- **Contracts & Agreements:** contract analysis and a what-if payment structure simulator.
- **Projects & Client Review:** project milestones, controlled preview sessions, and client review tools.
- **Payments:** invoice ledger with a server-side PayPal Sandbox Orders v2 checkout/capture flow and persisted payment records.
- **Settings:** Supabase sign-in, integration setup status, and customizable milestone reminders.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Replace the example values in `.env.local` with your own credentials. Never commit `.env.local` or share your PayPal Client Secret or Supabase service-role key.

## PayPal Sandbox setup

Follow [PAYPAL_SANDBOX_SETUP.md](./PAYPAL_SANDBOX_SETUP.md) for:

- Creating a Sandbox app and configuring the Client ID and rotated Secret.
- Applying Supabase migrations in order.
- Testing with Sandbox Personal (buyer) and Business (seller) accounts.
- Registering the public HTTPS webhook endpoint and verifying event signatures.

The checkout demo currently supports USD invoices. Orders and captures are created server-side. PayMind only marks an invoice paid after PayPal reports a completed capture whose amount and currency match the saved invoice. This is a Sandbox integration, not a live-money or escrow service.

## Milestone reminders

See [MILESTONE_REMINDERS.md](./MILESTONE_REMINDERS.md). Users can select 3-, 2-, and 1-day reminders, optionally add their own reminder offsets, and enable browser notifications. The reminder bell and preferences are scoped to the signed-in account on the current browser. Reminders are checked while PayMind is open; this version does not include background push delivery or cross-device preference sync.

## Database setup

Apply the SQL migrations in order in the Supabase SQL Editor:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_preview_and_demonstration.sql`
3. `supabase/migrations/003_payments_auth_and_webhooks.sql`

## Current implementation boundaries

- The overview and project demonstration surfaces still include seeded sample data.
- Production payment operations require Supabase Auth, invoice ownership, the server-side service-role key, and migration 003.
- PayPal webhooks require a registered webhook ID and a publicly reachable HTTPS endpoint. The PayPal Webhooks Simulator emits mock events that cannot pass the standard transmission-signature verification endpoint; use a real Sandbox checkout for signature verification.
- Client deadline reminders require a confirmed Supabase account whose email matches the email stored in the project's client contact record.
- Browser notifications require permission and a running browser. No notification is delivered while the app is fully closed.
- PayMind is not an escrow service and does not hold funds.
