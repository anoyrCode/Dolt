import {
  addDays,
  dateFromKeys,
  daysFromToday,
  daysLeftInWeek,
  formatDateKey,
  formatDayHeading,
  formatLongDate,
  formatMonthDay,
  formatTodayHeading,
  getDueLabel,
  isOverdue,
  startOfWeek,
  toDateKey,
  toTimeKey,
} from "./dateHelpers";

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

describe("toDateKey", () => {
  it("formats a local date as YYYY-MM-DD with zero padding", () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("uses the local calendar day, not the UTC one", () => {
    expect(toDateKey(new Date(2026, 8, 28, 0, 30))).toBe("2026-09-28");
    expect(toDateKey(new Date(2026, 8, 28, 23, 30))).toBe("2026-09-28");
  });
});

describe("toTimeKey", () => {
  it("formats a local time as zero-padded HH:MM", () => {
    expect(toTimeKey(new Date(2026, 0, 1, 9, 5))).toBe("09:05");
  });
});

describe("dateFromKeys", () => {
  it("parses a date key as local midnight", () => {
    const date = dateFromKeys("2026-09-30");
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()]).toEqual([
      2026, 8, 30, 0, 0,
    ]);
  });

  it("applies a time key when given one", () => {
    const date = dateFromKeys("2026-09-30", "20:05");
    expect([date.getHours(), date.getMinutes()]).toEqual([20, 5]);
  });
});

describe("formatDateKey", () => {
  it("formats a date key for reading in a form field", () => {
    expect(formatDateKey("2026-09-30")).toBe("Sep 30, 2026");
  });
});

describe("formatTodayHeading", () => {
  it("formats the day as 'Weekday, D Month' like the Today screen in §11", () => {
    expect(formatTodayHeading(new Date(2026, 8, 28))).toBe("Monday, 28 September");
  });
});

describe("daysFromToday", () => {
  it("counts calendar days from the reference day, ignoring the time of day", () => {
    const lateMonday = new Date(2026, 8, 28, 23, 0);
    expect(daysFromToday("2026-09-28", lateMonday)).toBe(0);
    expect(daysFromToday("2026-09-30", lateMonday)).toBe(2);
    expect(daysFromToday("2026-09-27", lateMonday)).toBe(-1);
  });
});

describe("daysLeftInWeek", () => {
  it("counts the days left until Sunday, with weeks starting on Monday", () => {
    expect(daysLeftInWeek(new Date(2026, 8, 28))).toBe(6); // Monday
    expect(daysLeftInWeek(new Date(2026, 8, 30))).toBe(4); // Wednesday
    expect(daysLeftInWeek(new Date(2026, 9, 4))).toBe(0); // Sunday
  });
});

describe("formatDayHeading", () => {
  it("calls the next day 'Tomorrow'", () => {
    expect(formatDayHeading("2026-09-29", new Date(2026, 8, 28, 9, 0))).toBe("Tomorrow");
  });

  it("formats later days as 'Weekday, D Mon'", () => {
    expect(formatDayHeading("2026-10-02", new Date(2026, 8, 28, 9, 0))).toBe("Fri, 2 Oct");
  });
});

describe("addDays", () => {
  it("moves by calendar days across month and year ends, landing on local midnight", () => {
    const next = addDays(new Date(2026, 8, 30, 15, 45), 1);
    expect([next.getFullYear(), next.getMonth(), next.getDate(), next.getHours()]).toEqual([2026, 9, 1, 0]);
    expect(toDateKey(addDays(new Date(2026, 0, 1), -1))).toBe("2025-12-31");
  });
});

describe("startOfWeek", () => {
  it("returns the Monday of the date's week, since weeks start on Monday", () => {
    expect(toDateKey(startOfWeek(new Date(2026, 8, 30, 14, 0)))).toBe("2026-09-28"); // Wednesday
    expect(toDateKey(startOfWeek(new Date(2026, 9, 4)))).toBe("2026-09-28"); // Sunday
    expect(toDateKey(startOfWeek(new Date(2026, 8, 28)))).toBe("2026-09-28"); // Monday
  });
});

describe("formatLongDate", () => {
  it("formats a date key as 'Month D, YYYY'", () => {
    expect(formatLongDate("2026-09-28")).toBe("September 28, 2026");
  });
});

describe("formatMonthDay", () => {
  it("formats a date key as 'Mon D'", () => {
    expect(formatMonthDay("2026-09-03")).toBe("Sep 3");
  });
});
