import assert from "node:assert/strict";
import test from "node:test";
import {
  formatShortDate,
  isIsoDate,
  parsePriceToCents,
  shiftDay,
  whatsappHref,
} from "./format.ts";

test("reads Brazilian and dotted prices as cents", () => {
  assert.equal(parsePriceToCents("22,00"), 2200);
  assert.equal(parsePriceToCents("22.00"), 2200);
  assert.equal(parsePriceToCents("1.250,50"), 125050);
  assert.equal(parsePriceToCents("R$ 8"), 800);
  assert.equal(parsePriceToCents(""), null);
  assert.equal(parsePriceToCents("-1"), null);
});

test("accepts only real calendar dates", () => {
  assert.equal(isIsoDate("2026-12-25"), true);
  assert.equal(isIsoDate("2026-02-29"), false);
  assert.equal(isIsoDate("2026-13-01"), false);
  assert.equal(isIsoDate("25/12/2026"), false);
});

test("shifts a day across month boundaries", () => {
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDay("2026-01-01", -1), "2025-12-31");
});

test("formats dates for Brazilian readers", () => {
  assert.equal(formatShortDate("2026-12-25"), "25/12/2026");
});

test("builds a WhatsApp link only for a usable phone", () => {
  assert.equal(whatsappHref("11987654321"), "https://wa.me/5511987654321");
  assert.equal(whatsappHref("123"), null);
});
