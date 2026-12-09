import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0003_protect_selected_financial_and_identity_actions.sql", "utf8");
const assignment = sql.split("CREATE OR REPLACE FUNCTION public.handle_new_user_role()")[1].split("REVOKE EXECUTE")[0];

describe("signup role assignment boundary", () => {
  it("only accepts the public seller choice and otherwise assigns client", () => {
    const roles = [...assignment.matchAll(/'(\w+)'::public\.app_role/g)].map(match => match[1]);
    expect(roles).toEqual(["VENDEDOR", "CLIENTE"]);
    expect(assignment).toContain("CASE WHEN NEW.raw_user_meta_data->>'role'='VENDEDOR'");
  });
  it("never derives administrative authority from an email address", () => {
    expect(assignment).not.toMatch(/NEW\.email|ADMIN|FRANQUEADO/);
  });
});
