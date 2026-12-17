import assert from "node:assert/strict";
import { test } from "node:test";
import { priceWindow } from "./price-history";

const now = new Date("2026-12-17T12:00:00Z");
const day = (n: number) => new Date(now.getTime() - n * 86_400_000);
const base = { since: day(30), checkedAt: day(0.2), trackedSince: day(45) };

test("preço estável não ganha selo de menor preço", () => {
  const w = priceWindow({ ...base, points: [], before: { priceCents: 1000, recordedAt: day(45) }, currentCents: 1000 }, now);
  assert.equal(w.min, w.max);
  assert.equal(w.lowestInWindow, false);
});

test("queda dentro da janela ganha o selo", () => {
  const w = priceWindow(
    { ...base, points: [{ priceCents: 900, recordedAt: day(3) }], before: { priceCents: 1000, recordedAt: day(45) }, currentCents: 900 },
    now,
  );
  assert.equal(w.lowestInWindow, true);
  assert.equal(w.max, 1000);
});

test("sem 30 dias de acompanhamento ou verificação velha, sem selo", () => {
  const input = { ...base, points: [{ priceCents: 1000, recordedAt: day(10) }, { priceCents: 900, recordedAt: day(3) }], before: null, currentCents: 900 };
  assert.equal(priceWindow({ ...input, trackedSince: day(10) }, now).lowestInWindow, false);
  assert.equal(priceWindow({ ...input, checkedAt: day(5) }, now).lowestInWindow, false);
});
