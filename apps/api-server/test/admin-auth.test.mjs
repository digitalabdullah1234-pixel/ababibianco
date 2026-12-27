import assert from "node:assert/strict";
import { test } from "node:test";
import { adminPassword, createSession, isLockedOut, isSamePassword, isValidSession, recordFailure } from "../src/lib/admin-auth.ts";

const password = "a-long-enough-password";

test("short or missing passwords leave the admin off", () => {
  assert.equal(adminPassword("short"), undefined);
  assert.equal(adminPassword(""), undefined);
  assert.equal(adminPassword(` ${password} `), password);
});

test("a session is accepted only as issued", () => {
  const token = createSession(password, 1_000);
  assert.ok(isValidSession(token, password, 2_000));
  assert.ok(!isValidSession(token, "another-long-password", 2_000), "changed password");
  assert.ok(!isValidSession(token, password, 31 * 86_400_000), "expired");
  const [expires, signature] = token.split(".");
  assert.ok(!isValidSession(`${Number(expires) + 1}.${signature}`, password, 2_000), "edited expiry");
  for (const bad of [undefined, "", "x", ".", "9999999999999.", {}]) assert.ok(!isValidSession(bad, password));
});

test("passwords are compared whole", () => {
  assert.ok(isSamePassword(password, password));
  assert.ok(!isSamePassword(password.slice(0, -1), password));
});

test("five wrong tries lock one client for fifteen minutes", () => {
  for (let i = 0; i < 4; i++) recordFailure("a", 0);
  assert.ok(!isLockedOut("a", 1));
  recordFailure("a", 0);
  assert.ok(isLockedOut("a", 1));
  assert.ok(!isLockedOut("b", 1));
  assert.ok(!isLockedOut("a", 15 * 60_000 + 1));
});

test("changing the claimed address does not give unlimited tries", () => {
  const later = 60 * 60_000;
  for (let i = 0; i < 30; i++) recordFailure(`forged-${i}`, later);
  assert.ok(isLockedOut("never-seen", later + 1));
  assert.ok(!isLockedOut("never-seen", later + 15 * 60_000 + 1));
});
