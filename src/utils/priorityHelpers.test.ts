import { getPriorityLabel, comparePriority, PRIORITY_ORDER } from "./priorityHelpers";

describe("getPriorityLabel", () => {
  it("labels every priority level", () => {
    expect(getPriorityLabel("low")).toBe("Low");
    expect(getPriorityLabel("medium")).toBe("Medium");
    expect(getPriorityLabel("high")).toBe("High");
    expect(getPriorityLabel("urgent")).toBe("Urgent");
  });
});

describe("comparePriority", () => {
  it("orders urgent before high before medium before low", () => {
    const shuffled = [PRIORITY_ORDER[2], PRIORITY_ORDER[0], PRIORITY_ORDER[3], PRIORITY_ORDER[1]];
    expect(shuffled.sort(comparePriority)).toEqual(["urgent", "high", "medium", "low"]);
  });

  it("treats equal priorities as equal", () => {
    expect(comparePriority("medium", "medium")).toBe(0);
  });
});
