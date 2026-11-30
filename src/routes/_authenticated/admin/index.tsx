import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

import { formatDate, formatDateTime, daysUntil } from "@/lib/arena";
import {
  isSaturdayReservation,
  isWeekendWarriorReservation,
  reservationDetail,
} from "@/lib/founder-dashboard";
import { Panel, EmptyNote, StatusPill, inputClass } from "@/components/arena/ui";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const [openId, setOpenId] = useState<string | null>(null);

  const families = useQuery({
    queryKey: ["admin_families"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("families")
        .select(
          "*, profiles!inner(full_name, email, phone), onboarding_tasks(task_key, status), students(id, first_name, last_name, grade, program)",
        )
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const reservations = useQuery({
    queryKey: ["admin_saturday_reservations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("youth_program_interests")
        .select(
          "id, created_at, name, email, phone, status, source_form, program_or_service, details",
        )
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  type FamilyPatch = Partial<Database["public"]["Tables"]["families"]["Update"]>;
  async function update(id: string, patch: FamilyPatch) {
    const { error } = await supabase.from("families").update(patch).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Saved.");
      await families.refetch();
    }
  }

  const saturdayReservations = (reservations.data ?? []).filter(isSaturdayReservation);
  const weekendReservations = saturdayReservations.filter(isWeekendWarriorReservation);
  const studentCount = (families.data ?? []).reduce(
    (total, family) => total + (family.students?.length ?? 0),
    0,
  );
  const awaitingFollowUp = saturdayReservations.filter(
    (reservation) => reservation.status === "New",
  ).length;

  const stats = [
    { label: "Family sign-ups", value: families.data?.length ?? 0, note: "Parent Arena accounts" },
    { label: "Students", value: studentCount, note: "Added by families" },
    {
      label: "Saturday reservations",
      value: saturdayReservations.length,
      note: `${awaitingFollowUp} awaiting first follow-up`,
    },
    {
      label: "Weekend Warrior",
      value: weekendReservations.length,
      note: "January cohort reservations",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl text-foreground">Founder dashboard</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Family sign-ups, student records, and Saturday Leadership reservations in one place.
        </p>
      </div>

      {families.error || reservations.error ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
          Some dashboard information could not be loaded. Please refresh and try again.
        </p>
      ) : null}

      <section aria-label="Enrollment summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="surface-card rounded-lg p-5">
            <p className="eyebrow">{stat.label}</p>
            <p className="mt-3 font-display text-4xl font-semibold text-foreground">
              {families.isLoading || reservations.isLoading ? "—" : stat.value}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{stat.note}</p>
          </div>
        ))}
      </section>

      <Panel
        title="Saturday & Weekend Warrior reservations"
        description="Newest first. Weekend Warrior is included in the Saturday Leadership total, not counted twice."
      >
        {reservations.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading reservations…</p>
        ) : saturdayReservations.length > 0 ? (
          <ul className="divide-y divide-border">
            {saturdayReservations.map((reservation) => {
              const studentName = reservationDetail(reservation.details, "Student Name");
              const studentAge = reservationDetail(reservation.details, "Student Age");
              const grade =
                reservationDetail(reservation.details, "Current Grade") ??
                reservationDetail(reservation.details, "Current Grade Level");
              const goals = reservationDetail(
                reservation.details,
                "What do you hope your student gains?",
              );
              return (
                <li key={reservation.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">
                        {studentName || "Student name not provided"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {reservation.program_or_service || reservation.source_form}
                      </p>
                    </div>
                    <StatusPill status={reservation.status} />
                  </div>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">Parent:</span> {reservation.name}
                      <br />
                      <a className="underline underline-offset-2" href={`mailto:${reservation.email}`}>
                        {reservation.email}
                      </a>
                      {reservation.phone ? (
                        <>
                          {" · "}
                          <a className="underline underline-offset-2" href={`tel:${reservation.phone}`}>
                            {reservation.phone}
                          </a>
                        </>
                      ) : null}
                    </p>
                    <p className="text-muted-foreground">
                      {studentAge ? `Age ${studentAge}` : "Age not provided"}
                      {grade ? ` · Grade ${grade}` : ""}
                      <br />
                      Reserved {formatDateTime(reservation.created_at)}
                    </p>
                  </div>
                  {goals ? (
                    <p className="mt-3 rounded-md bg-muted/50 p-3 text-sm leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">Family goal:</span> {goals}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyNote>No Saturday or Weekend Warrior reservations yet.</EmptyNote>
        )}
      </Panel>

      <Panel title="Family sign-ups" description="Every Parent Arena account, their students, and onboarding progress.">
        {families.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading families…</p>
        ) : families.data && families.data.length > 0 ? (
          <ul className="divide-y divide-border">
            {families.data.map((family) => {
              const profile = family.profiles as unknown as {
                full_name: string;
                email: string;
                phone: string | null;
              } | null;
              const tasks = (family.onboarding_tasks ?? []) as { task_key: string; status: string }[];
              const students = family.students ?? [];
              const done = tasks.filter((task) => task.status === "Complete").length;
              const left = daysUntil(family.handbook_due_at);
              const overdue =
                left !== null &&
                left < 0 &&
                !tasks.some((task) => task.task_key === "handbook" && task.status === "Complete");
              return (
                <li key={family.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {family.family_name || profile?.full_name || "Family"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {profile?.full_name} · {profile?.email}
                        {profile?.phone ? ` · ${profile.phone}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Joined {formatDate(family.created_at)} · {done}/{tasks.length} onboarding steps ·{" "}
                        {family.handbook_due_at
                          ? `handbook due ${formatDate(family.handbook_due_at)}`
                          : "no handbook deadline set"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={overdue ? "Overdue" : family.status} />
                      <button
                        type="button"
                        className="btn btn-outline-ink"
                        onClick={() => setOpenId(openId === family.id ? null : family.id)}
                      >
                        {openId === family.id ? "Close" : "Manage"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 rounded-md border border-border bg-muted/30 p-4">
                    <p className="eyebrow mb-3">Students · {students.length}</p>
                    {students.length > 0 ? (
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {students.map((student) => (
                          <li key={student.id} className="text-sm text-foreground">
                            <span className="font-medium">
                              {student.first_name} {student.last_name}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {[student.grade ? `Grade ${student.grade}` : null, student.program]
                                .filter(Boolean)
                                .join(" · ") || "No grade or program added yet"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No students added yet.</p>
                    )}
                  </div>

                  {openId === family.id ? (
                    <form
                      className="mt-4 grid gap-4 rounded-md bg-muted/40 p-4 sm:grid-cols-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const formData = new FormData(event.currentTarget);
                        void update(family.id, {
                          status: String(formData.get("status") ?? family.status),
                          program: (formData.get("program") as string) || null,
                          poc_name: String(formData.get("poc_name") ?? ""),
                          poc_email: String(formData.get("poc_email") ?? ""),
                          enrolled_at: (formData.get("enrolled_at") as string) || null,
                          first_participation_date:
                            (formData.get("first_participation_date") as string) || null,
                          staff_notes: (formData.get("staff_notes") as string) || null,
                        });
                      }}
                    >
                      <label className="text-sm">
                        <span className="font-medium text-foreground">Status</span>
                        <select name="status" defaultValue={family.status} className={inputClass}>
                          <option>Prospective</option>
                          <option>Enrolled</option>
                          <option>Waitlisted</option>
                          <option>Withdrawn</option>
                        </select>
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-foreground">Program</span>
                        <input name="program" defaultValue={family.program ?? ""} className={inputClass} />
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-foreground">Point of contact name</span>
                        <input name="poc_name" defaultValue={family.poc_name} className={inputClass} />
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-foreground">Point of contact email</span>
                        <input name="poc_email" defaultValue={family.poc_email} className={inputClass} />
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-foreground">Enrollment date</span>
                        <input
                          type="date"
                          name="enrolled_at"
                          defaultValue={family.enrolled_at ? family.enrolled_at.slice(0, 10) : ""}
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-foreground">First program day</span>
                        <input
                          type="date"
                          name="first_participation_date"
                          defaultValue={family.first_participation_date ?? ""}
                          className={inputClass}
                        />
                      </label>
                      <label className="text-sm sm:col-span-2">
                        <span className="font-medium text-foreground">Internal notes</span>
                        <textarea
                          name="staff_notes"
                          rows={3}
                          defaultValue={family.staff_notes ?? ""}
                          className={inputClass}
                        />
                      </label>
                      <div className="sm:col-span-2">
                        <button className="btn btn-gold">Save family</button>
                      </div>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyNote>No family accounts yet.</EmptyNote>
        )}
      </Panel>
    </div>
  );
}
