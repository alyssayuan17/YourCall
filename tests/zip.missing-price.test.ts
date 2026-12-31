import { expect, it } from "vitest";
import { buildBulkReviewPlan } from "../src/orchestration/rules";
import { mapZipRequest } from "../src/zip/zip.mapper";
import type { ZipRequest } from "../src/zip/zip.types";

it("flags an unpriced Zip request for review under a $5,000 limit", () => {
  const request: ZipRequest = {
    id: "unpriced",
    request_number: 1,
    request_type: "purchase",
    name: "Office supplies",
    description: null,
    subsidiary: null,
    department: null,
    vendor: { id: "acme", type: "vendor", name: "Acme" },
    category: null,
    subcategory: null,
    requester: null,
    purchase_order: null,
    status: 1,
    priority: 0,
    price_detail: null,
    amount_usd: null,
    payment_method: "invoice",
    is_existing_vendor: true,
    created_at: 1700000000,
    updated_at: 1700000000,
  };

  const plan = buildBulkReviewPlan([mapZipRequest(request)], {
    intent: "BULK_REVIEW",
    maxAmount: 5000,
  });

  expect(plan.proposedActions).toEqual([]);
  expect(plan.attentionItems).toContainEqual(
    expect.objectContaining({ type: "MISSING_DATA", requestIds: [request.id] })
  );
  expect(plan.requiresConfirmation).toBe(false);
});

it("flags an unpriced existing vendor request without a limit and allows $0", () => {
  const existing = { vendor: { name: "Acme" }, status: "pending", existingVendor: true };
  const plan = buildBulkReviewPlan(
    [
      { ...existing, id: "unpriced", amount: null },
      { ...existing, id: "free", vendor: { name: "Beta" }, amount: 0 },
    ],
    { intent: "BULK_REVIEW", existingVendorsOnly: true }
  );

  expect(plan.proposedActions).toEqual([{ type: "APPROVE", requestId: "free" }]);
  expect(plan.attentionItems).toContainEqual(
    expect.objectContaining({ type: "MISSING_DATA", requestIds: ["unpriced"] })
  );
});
