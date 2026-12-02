import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  ADMIN_VALUE,
  MAX_CLASSES_PER_COOKIE,
  canAccessClass,
  decodeAccess,
  encodeAccess,
  isValidTeacherKey,
  normalizeKey,
  teacherKeyFor,
  withClass,
} from "./access";

/* Per-class teacher keys and the teacher cookie's access list (npm test). */

const SECRET = "test-secret-that-is-long-enough-1234567890";
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("teacher keys", () => {
  test("XXXX-XXXX from the code alphabet, stable per class and secret", () => {
    const key = teacherKeyFor(SECRET, A);
    assert.match(key, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    assert.equal(teacherKeyFor(SECRET, A), key);
    assert.notEqual(teacherKeyFor(SECRET, B), key);
    assert.notEqual(teacherKeyFor(`${SECRET}x`, A), key);
  });

  test("accepted with any case, spaces or dashes; rejected for another class", () => {
    const key = teacherKeyFor(SECRET, A);
    assert.ok(isValidTeacherKey(SECRET, A, key));
    assert.ok(isValidTeacherKey(SECRET, A, ` ${key.toLowerCase().replace("-", " ")} `));
    assert.ok(!isValidTeacherKey(SECRET, B, key));
    assert.ok(!isValidTeacherKey(SECRET, A, ""));
    assert.ok(!isValidTeacherKey(SECRET, A, `${key}X`));
    assert.equal(normalizeKey("ab-cd ef"), "ABCDEF");
  });
});

describe("teacher cookie access", () => {
  test("admin round-trips with the pre-key cookie value", () => {
    assert.equal(encodeAccess({ kind: "admin" }), ADMIN_VALUE);
    assert.deepEqual(decodeAccess(ADMIN_VALUE), { kind: "admin" });
    assert.ok(canAccessClass({ kind: "admin" }, A));
  });

  test("class list round-trips, without dots, and only grants its classes", () => {
    const access = withClass(withClass(null, A), B);
    const value = encodeAccess(access);
    assert.ok(!value.includes("."));
    assert.deepEqual(decodeAccess(value), { kind: "classes", classIds: [A, B] });
    assert.ok(canAccessClass(access, A));
    assert.ok(!canAccessClass(withClass(null, A), B));
  });

  test("garbage and empty lists give no access", () => {
    assert.equal(decodeAccess(null), null);
    assert.equal(decodeAccess("c:"), null);
    assert.equal(decodeAccess("c:not-a-uuid"), null);
    assert.equal(decodeAccess("something"), null);
  });

  test("adding: admin stays admin, no duplicates, the oldest class drops at the cap", () => {
    assert.deepEqual(withClass({ kind: "admin" }, A), { kind: "admin" });
    assert.deepEqual(withClass(withClass(withClass(null, A), B), A), { kind: "classes", classIds: [B, A] });
    let access = withClass(null, A);
    for (let i = 0; i < MAX_CLASSES_PER_COOKIE; i++) {
      access = withClass(access, `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    }
    assert.equal(access.kind === "classes" && access.classIds.length, MAX_CLASSES_PER_COOKIE);
    assert.ok(!canAccessClass(access, A));
  });
});
