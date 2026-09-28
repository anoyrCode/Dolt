import { getDueLabel, isOverdue } from "./dateHelpers";

describe("getDueLabel", () => {
  const reference = new Date(2026, 8, 28, 14, 0); // Sep 28, 2026, 14:00 (month is 0-indexed)

  it("returns null when there is no due date", () => {
    expect(getDueLabel(undefined, undefined, reference)).toBeNull();
  });

  it("returns 'Today' when the due date is the reference date", () => {
    expect(getDueLabel("2026-09-28", undefined, reference)).toBe("Today");
  });

  it("returns 'Today' when the due time later today hasn't passed yet", () => {
    expect(getDueLabel("2026-09-28", "18:00", reference)).toBe("Today");
  });

  it("returns 'Overdue' once today's due time has passed, agreeing with isOverdue", () => {
    expect(getDueLabel("2026-09-28", "10:00", reference)).toBe("Overdue");
  });

  it("returns 'Tomorrow' when the due date is one day ahead", () => {
    expect(getDueLabel("2026-09-29", undefined, reference)).toBe("Tomorrow");
  });

  it("returns 'Overdue' when the due date is in the past", () => {
    expect(getDueLabel("2026-09-27", undefined, reference)).toBe("Overdue");
  });

  it("returns a short formatted date further in the future", () => {
    expect(getDueLabel("2026-10-05", undefined, reference)).toBe("Oct 5");
  });
});

describe("isOverdue", () => {
  const reference = new Date(2026, 8, 28, 14, 0); // Sep 28, 2026, 14:00

  it("is false when there is no due date", () => {
    expect(isOverdue(undefined, undefined, reference)).toBe(false);
  });

  it("is false for a due date later today with no due time (defaults to end of day)", () => {
    expect(isOverdue("2026-09-28", undefined, reference)).toBe(false);
  });

  it("is true once the due date+time has passed today", () => {
    expect(isOverdue("2026-09-28", "10:00", reference)).toBe(true);
  });

  it("is false for a due time later today", () => {
    expect(isOverdue("2026-09-28", "18:00", reference)).toBe(false);
  });

  it("is true for a due date in the past", () => {
    expect(isOverdue("2026-09-01", undefined, reference)).toBe(true);
  });

  it("is false for a due date in the future", () => {
    expect(isOverdue("2026-10-01", undefined, reference)).toBe(false);
  });
});
