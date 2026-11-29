import { createFileRoute } from "@tanstack/react-router";
import {
  Bullets,
  CTA,
  CTARow,
  Grid,
  InfoCard,
  Note,
  PageHero,
  Pill,
  Section,
  SectionHead,
  SubNav,
} from "@/components/site/kit";
import { YOUTH_SUBNAV } from "@/components/site/nav-sets";
import { LeadForm } from "@/components/forms/LeadForm";

const DESC =
  "Weekend Warrior is the flagship January cohort of the Strong Minds Youth Academy: in-person Saturday leadership, service, and entrepreneurship experiences without a full-year commitment.";

export const Route = createFileRoute("/weekend-warrior")({
  head: () => ({
    meta: [
      { title: "Weekend Warrior — January Cohort | Strong Minds Youth Leadership Academy" },
      { name: "description", content: DESC },
      { property: "og:title", content: "Weekend Warrior: The January Cohort" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/weekend-warrior" },
    ],
    links: [{ rel: "canonical", href: "/weekend-warrior" }],
  }),
  component: WeekendWarrior,
});

const PILLARS = [
  {
    title: "Lead",
    body: "Students practice public speaking, decision-making, and running a team, with a rotating leadership role every weekend.",
  },
  {
    title: "Serve",
    body: "Hands-on community service projects that connect leadership to real impact in our neighborhoods.",
  },
  {
    title: "Build",
    body: "Entrepreneurship and problem-solving challenges where small teams design, pitch, and improve an idea.",
  },
  {
    title: "Belong",
    body: "A small, consistent cohort with mentors who know each student by name and hold them to a high standard.",
  },
];

const DAY = [
  { time: "Arrival", what: "Check-in, goal setting, and the Strong Minds standard for the day" },
  { time: "Leadership Lab", what: "Skill of the weekend taught, modeled, and practiced in small groups" },
  { time: "Team Challenge", what: "Service, entrepreneurship, or problem-solving project work" },
  { time: "Lunch & Community", what: "Shared meal, mentor table talks, and cohort connection" },
  { time: "Showcase", what: "Teams present, give feedback, and reflect on what they learned" },
  { time: "Pickup", what: "Parents receive the weekend focus and a take-home challenge" },
];

const PATH = [
  { step: "1", title: "Reserve a spot", body: "Submit the January cohort form below. No payment is required to reserve." },
  { step: "2", title: "Welcome call", body: "We confirm fit, schedule, and any support needs for your student." },
  { step: "3", title: "Parent Arena", body: "Create your family account to complete orientation, contacts, and the handbook." },
  { step: "4", title: "First weekend", body: "Your student joins the cohort. Payment is due within the first 7 days." },
];

function WeekendWarrior() {
  return (
    <>
      <PageHero
        eyebrow="Featured · January Cohort"
        title="Weekend Warrior"
        subtitle="Our flagship January experience: in-person Saturdays of leadership, service, and entrepreneurship with a small cohort and dedicated mentors — no full-year membership required."
      >
        <CTARow>
          <a href="#reserve" className="btn btn-gold">
            Reserve a January Spot
          </a>
          <CTA to="/schedule-a-call" variant="outline-light">
            Schedule a Call
          </CTA>
        </CTARow>
      </PageHero>
      <SubNav links={YOUTH_SUBNAV} />

      <Section>
        <SectionHead
          eyebrow="Why Weekend Warrior"
          title="The fastest way into the Strong Minds community"
          lead="Weekend Warrior gives students the culture, expectations, and mentorship of our full programs on a schedule busy families can keep. It is the primary way new students join Strong Minds this January."
        />
        <div className="mt-6 flex flex-wrap gap-2">
          <Pill>In-person Saturdays</Pill>
          <Pill>Small cohort</Pill>
          <Pill>Mentor-led</Pill>
          <Pill>No full-year commitment</Pill>
          <Pill>Parent progress updates</Pill>
        </div>
      </Section>

      <Section tone="sand">
        <SectionHead eyebrow="What students do" title="Four pillars every weekend" />
        <div className="mt-8">
          <Grid cols={4}>
            {PILLARS.map((p) => (
              <InfoCard key={p.title} title={p.title}>
                {p.body}
              </InfoCard>
            ))}
          </Grid>
        </div>
      </Section>

      <Section>
        <SectionHead eyebrow="A Weekend Warrior Saturday" title="What a program day looks like" />
        <ol className="mt-8 divide-y divide-border border-y border-border">
          {DAY.map((d) => (
            <li key={d.time} className="grid gap-1 py-4 sm:grid-cols-[200px_minmax(0,1fr)]">
              <span className="eyebrow">{d.time}</span>
              <span>{d.what}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="sand">
        <Grid cols={2}>
          <InfoCard title="What's included">
            <Bullets
              items={[
                "Access to every scheduled January cohort Saturday",
                "Mentor-led small groups and a rotating leadership role",
                "Service and entrepreneurship team projects",
                "Parent updates on each weekend's focus and growth",
                "Parent Arena account for orientation, forms, and messaging",
                "Priority placement for Cohort Programs and the Fellowship",
              ]}
            />
          </InfoCard>
          <InfoCard title="Who it's for">
            <Bullets
              items={[
                "Students ready for structure, challenge, and high expectations",
                "Families who want community without a year-long commitment",
                "New families who want to experience Strong Minds before a longer program",
                "Students whose weekdays are already full with school and activities",
              ]}
            />
          </InfoCard>
        </Grid>
        <div className="mt-8">
          <Note>
            Exact January dates, location, and tuition are shared on your welcome call. There is no
            payment to reserve; payment is due within the first 7 days of the program.
          </Note>
        </div>
      </Section>

      <Section>
        <SectionHead eyebrow="How to join" title="From reservation to first weekend" />
        <div className="mt-8">
          <Grid cols={4}>
            {PATH.map((p) => (
              <InfoCard key={p.step} title={`${p.step}. ${p.title}`}>
                {p.body}
              </InfoCard>
            ))}
          </Grid>
        </div>
      </Section>

      <Section tone="sand">
        <div id="reserve" className="mx-auto max-w-3xl scroll-mt-24">
          <LeadForm
            table="youth_program_interests"
            sourceForm="Weekend Warrior January Cohort"
            onSuccess={() =>
              window.__lovableEvents?.track?.("project.saturday_reservation_submitted", {
                page: "weekend_warrior",
              })
            }
            title="Reserve a January Weekend Warrior Spot"
            intro="Space is limited so every student gets real mentor attention."
            nameField="parent_name"
            programField="program"
            referralField="referral"
            consentField="consent"
            submitLabel="Reserve My Spot"
            nextSteps={[
              "We contact you to schedule a short welcome call",
              "You receive January dates, location, and tuition",
              "You create your Parent Arena account to finish onboarding",
            ]}
            fields={[
              { name: "parent_name", label: "Parent or Guardian Name", required: true, half: true },
              { name: "email", label: "Email Address", type: "email", required: true, half: true },
              { name: "phone", label: "Phone Number", type: "tel", half: true },
              { name: "student_name", label: "Student Name", required: true, half: true },
              { name: "student_age", label: "Student Age", type: "number", required: true, half: true },
              { name: "grade", label: "Current Grade", half: true },
              {
                name: "program",
                label: "Program",
                type: "select",
                required: true,
                options: ["Weekend Warrior — January Cohort"],
                half: true,
              },
              { name: "referral", label: "How did you hear about us?", half: true },
              { name: "goals", label: "What do you hope your student gains?", type: "textarea" },
              {
                name: "consent",
                label: "I agree to be contacted by Strong Minds about this program.",
                type: "checkbox",
                required: true,
              },
            ]}
          />
        </div>
      </Section>

      <Section tone="ink">
        <SectionHead
          light
          eyebrow="Questions?"
          title="Not sure Weekend Warrior is the right fit?"
          lead="Schedule a call and we will help you choose between Weekend Warrior, a short-term program, or a longer cohort."
        />
        <CTARow className="mt-8">
          <CTA to="/schedule-a-call" variant="gold">
            Schedule a Call
          </CTA>
          <CTA to="/short-programs" variant="outline-light">
            See All Short-Term Programs
          </CTA>
        </CTARow>
      </Section>
    </>
  );
}
