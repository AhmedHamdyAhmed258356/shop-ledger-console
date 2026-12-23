import { describe, expect, it } from "vitest";
import { cairoDateParam, cairoDayWindow, formatDateTime, formatMoney, formatQuantity } from "./format";

describe("money", () => {
  it("formats Egyptian pounds with Latin digits and two decimals", () => {
    expect(formatMoney(102)).toContain("102.00");
    expect(formatMoney(102)).toContain("ج.م");
    expect(formatMoney(1250.5)).toMatch(/1[,٬]?250\.50/);
  });

  it("formats quantities without decimals", () => {
    expect(formatQuantity(24)).toMatch(/^[0-9\u0660-\u0669]{1,3}$/);
    expect(formatQuantity(24)).toContain("24");
  });
});

describe("the Cairo day window", () => {
  it("spans the whole local day, not midnight to midnight", () => {
    const { from, to } = cairoDayWindow(new Date("2026-12-23T19:18:00Z"));
    expect(from).toBe("2026-12-23T00:00:00+02:00");
    expect(to).toBe("2026-12-23T23:59:59+02:00");
  });

  it("includes an invoice created at 21:18 Cairo time", () => {
    const { from, to } = cairoDayWindow(new Date("2026-12-23T19:18:00Z"));
    const created = new Date("2026-12-23T19:18:00Z").getTime();
    expect(created).toBeGreaterThanOrEqual(new Date(from).getTime());
    expect(created).toBeLessThanOrEqual(new Date(to).getTime());
  });

  it("uses the Cairo date, not the UTC date, near midnight", () => {
    // 22:30 UTC on the 23rd is already 00:30 on the 24th in Cairo.
    expect(cairoDateParam(new Date("2026-12-23T22:30:00Z"))).toBe("2026-12-24");
    expect(cairoDayWindow(new Date("2026-12-23T22:30:00Z")).from).toBe("2026-12-24T00:00:00+02:00");
  });
});

describe("timestamps", () => {
  it("renders in Cairo time whatever the server's timezone is", () => {
    const rendered = formatDateTime(new Date("2026-12-23T19:18:00Z"));
    expect(rendered).toMatch(/09:18|21:18/);
    // The bug this guards: a UTC server showing 07:18 م.
    expect(rendered).not.toContain("07:18");
  });
});
