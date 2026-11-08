import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("======================================================================");
console.log("PAYMIND DATABASE MIGRATION & SCHEMA INTEGRITY VALIDATION TEST");
console.log("======================================================================\n");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${name}:`, err.message);
    failed++;
  }
}

const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
const m001 = fs.readFileSync(path.join(migrationsDir, "001_initial_schema.sql"), "utf-8");
const m002 = fs.readFileSync(path.join(migrationsDir, "002_preview_and_demonstration.sql"), "utf-8");
const m003 = fs.readFileSync(path.join(migrationsDir, "003_payments_auth_and_webhooks.sql"), "utf-8");
const m004 = fs.readFileSync(path.join(migrationsDir, "004_alter_preview_identifiers_to_text.sql"), "utf-8");

// Test 1: Verify all 4 migration files exist and have content
test("Test #1: Sequential migration files exist and are populated", () => {
  assert.ok(m001.length > 500, "001_initial_schema.sql should be populated");
  assert.ok(m002.length > 500, "002_preview_and_demonstration.sql should be populated");
  assert.ok(m003.length > 500, "003_payments_auth_and_webhooks.sql should be populated");
  assert.ok(m004.length > 500, "004_alter_preview_identifiers_to_text.sql should be populated");
});

// Test 2: Verify referential integrity foreign keys are recreated in migration 004
test("Test #2: All four foreign keys are explicitly checked and recreated in migration 004", () => {
  assert.ok(
    m004.includes("preview_audit_logs_session_id_fkey"),
    "preview_audit_logs_session_id_fkey must be referenced and recreated"
  );
  assert.ok(
    m004.includes("preview_sessions_project_id_fkey"),
    "preview_sessions_project_id_fkey must be referenced and recreated"
  );
  assert.ok(
    m004.includes("preview_sessions_milestone_id_fkey"),
    "preview_sessions_milestone_id_fkey must be referenced and recreated"
  );
  assert.ok(
    m004.includes("preview_sessions_seller_id_fkey"),
    "preview_sessions_seller_id_fkey must be referenced and recreated"
  );

  // Check ON DELETE actions
  assert.ok(m004.includes("REFERENCES public.projects(id) ON DELETE CASCADE"));
  assert.ok(m004.includes("REFERENCES public.milestones(id) ON DELETE SET NULL"));
  assert.ok(m004.includes("REFERENCES public.profiles(id) ON DELETE SET NULL"));
  assert.ok(m004.includes("REFERENCES public.preview_sessions(id) ON DELETE CASCADE"));
});

// Test 3: Verify individual table existence checks (Problem 3 fix)
test("Test #3: Migration 004 individually checks existence of each referenced table before alterations", () => {
  const individualChecks = [
    "table_name = 'preview_sessions'",
    "table_name = 'preview_audit_logs'",
    "table_name = 'projects'",
    "table_name = 'milestones'",
    "table_name = 'profiles'",
  ];

  for (const check of individualChecks) {
    assert.ok(m004.includes(check), `Migration 004 must individually check: ${check}`);
  }
});

// Test 4: Verify seller_id type integrity (Problem 4 fix)
test("Test #4: seller_id remains linked to profiles.id (UUID) and is made nullable for demo mode", () => {
  assert.ok(
    m004.includes("ALTER TABLE public.preview_sessions ALTER COLUMN seller_id DROP NOT NULL"),
    "seller_id must have NOT NULL dropped so unauthenticated demo sessions can store NULL"
  );
  assert.ok(
    m004.includes("FOREIGN KEY (seller_id) REFERENCES public.profiles(id)"),
    "seller_id must remain a foreign key referencing public.profiles(id)"
  );
  assert.ok(
    !m004.includes("ALTER COLUMN seller_id TYPE TEXT"),
    "seller_id must NEVER be converted to TEXT; it must match profiles.id (UUID)"
  );
});

// Test 5: Verify zero data loss safety (No destructive statements in executable SQL)
test("Test #5: Non-destructive migration safety (no DROP TABLE, no TRUNCATE, no DELETE)", () => {
  // Strip comments before checking for executable statements
  const executableSql = m004
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/--.*$/gm, "");

  assert.ok(!executableSql.includes("DROP TABLE"), "Migration 004 must NOT contain DROP TABLE statements");
  assert.ok(!executableSql.includes("TRUNCATE"), "Migration 004 must NOT contain TRUNCATE statements");
  assert.ok(!executableSql.includes("DELETE FROM"), "Migration 004 must NOT contain DELETE FROM statements");
});

// Test 6: Verify Row Level Security (RLS) policies are inspected and updated
test("Test #6: Row Level Security (RLS) policies are verified and updated in migration 004", () => {
  assert.ok(m004.includes("ENABLE ROW LEVEL SECURITY"));
  assert.ok(m004.includes("Sellers can manage own preview sessions"));
  assert.ok(m004.includes("Public token access for authenticated preview"));
  assert.ok(m004.includes("Sellers can view audit logs for own sessions"));
});

// Test 7: Verify migration 002 definition aligns with migration 004
test("Test #7: Migration 002 fresh baseline correctly configures TEXT session ID and UUID foreign keys", () => {
  assert.ok(m002.includes("id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text"));
  assert.ok(m002.includes("project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE"));
  assert.ok(m002.includes("milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL"));
  assert.ok(m002.includes("seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL"));
  assert.ok(m002.includes("session_id TEXT NOT NULL REFERENCES public.preview_sessions(id) ON DELETE CASCADE"));
});

console.log("\n----------------------------------------------------------------------");
console.log(`MIGRATION INTEGRITY SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log("----------------------------------------------------------------------\n");

if (failed > 0) process.exit(1);
