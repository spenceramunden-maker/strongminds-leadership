import { describe, expect, test } from "vitest";
import {
  isSaturdayReservation,
  isWeekendWarriorReservation,
  reservationDetail,
} from "./founder-dashboard";

describe("founder reservation summary", () => {
  test("counts Weekend Warrior January reservations as Saturday reservations", () => {
    const reservation = {
      source_form: "Weekend Warrior January Cohort",
      program_or_service: "Weekend Warrior — January Cohort",
    };
    expect(isWeekendWarriorReservation(reservation)).toBe(true);
    expect(isSaturdayReservation(reservation)).toBe(true);
  });

  test("does not count unrelated youth program interest as a Saturday reservation", () => {
    const reservation = {
      source_form: "Youth Program Interest Form",
      program_or_service: "11-Month Leadership Fellowship",
    };
    expect(isWeekendWarriorReservation(reservation)).toBe(false);
    expect(isSaturdayReservation(reservation)).toBe(false);
  });

  test("reads student details saved by the reservation form", () => {
    const details = { "Student Name": "Jordan", "Student Age": 12 };
    expect(reservationDetail(details, "Student Name")).toBe("Jordan");
    expect(reservationDetail(details, "Student Age")).toBe("12");
    expect(reservationDetail(details, "Current Grade")).toBeNull();
  });
});
