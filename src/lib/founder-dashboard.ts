export type ReservationSummaryRow = {
  source_form: string;
  program_or_service: string | null;
};

export function isWeekendWarriorReservation(reservation: ReservationSummaryRow) {
  return `${reservation.source_form} ${reservation.program_or_service ?? ""}`
    .toLowerCase()
    .includes("weekend warrior");
}

export function isSaturdayReservation(reservation: ReservationSummaryRow) {
  if (isWeekendWarriorReservation(reservation)) return true;
  return `${reservation.source_form} ${reservation.program_or_service ?? ""}`
    .toLowerCase()
    .includes("saturday leadership");
}

export function reservationDetail(details: unknown, label: string) {
  if (!details || typeof details !== "object" || Array.isArray(details)) return null;
  const value = (details as Record<string, unknown>)[label];
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  return text || null;
}
