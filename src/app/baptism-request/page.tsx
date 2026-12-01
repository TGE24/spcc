// Baptism (child) request form (PRD §5.6 / Home page "Book Baptism" quick
// feature). Mirrors the parish's paper "Baptismal Particulars" form, so the
// office receives the same details it used to collect on paper. The parish
// office then confirms the request by scheduling the baptism and the
// practice for parents and godparents (/admin/baptism-inquiries/[id]); the
// family gets those dates by email. Office-only items on the paper form
// (register number, fees, the priest's signature) stay with the office.
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { SiteFooter } from "@/components/site-footer";
import { PageHero } from "@/components/page/page-hero";
import { FormNotice, FormPanel, inputClass, labelClass, submitClass } from "@/components/page/form";
import { submitBaptismInquiry } from "./actions";
import { ParentFields } from "./parent-fields";
import { SubmitButton } from "@/components/submit-button";
import { Reveal } from "@/components/reveal";
import { todayISODate } from "@/lib/events";

export const metadata: Metadata = {
  title: "Request a Baptism",
  description:
    "Request your child's baptism at St. Patrick's Catholic Church, Basorun. The parish office will confirm the baptism and practice dates with you.",
  alternates: { canonical: "/baptism-request" },
};

const optional = <span className="font-normal text-sp-muted"> (optional)</span>;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-sp-gold/30 pt-8 first-of-type:border-t-0 first-of-type:pt-0">
      <legend className="float-left mb-5 w-full font-display text-xl font-semibold text-sp-green">{title}</legend>
      <div className="clear-both space-y-6">
        {hint && <p className="text-sm text-sp-muted">{hint}</p>}
        {children}
      </div>
    </fieldset>
  );
}

export default async function BaptismRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string; email?: string }>;
}) {
  const { success, error, email } = await searchParams;
  const today = todayISODate();

  return (
    <main className="flex-1">
      <PageHero
        title="Request Your Child’s Baptism"
        slot="baptism-request/hero"
        subtitle="We rejoice with you. Send your child’s baptismal particulars and the parish office will confirm the baptism and the practice for parents and godparents."
        scrollTo="particulars"
      />

      <section id="particulars" className="max-w-360 mx-auto scroll-mt-24 px-6 py-20 md:px-25 md:py-28">
        <Reveal className="mx-auto max-w-3xl">
          <p className="mb-10 text-center text-lg leading-relaxed text-pretty text-sp-muted">
            The same details as the paper form at the parish office. The dates are emailed to you once
            they&rsquo;re confirmed, so please send this at least three days before the baptism date you&rsquo;d like.
          </p>

          <FormPanel>
          {success && (
            <FormNotice tone="success">
              Thank you. Your baptism request has been sent to the parish office. We&rsquo;ll email you the
              baptism and practice dates once they&rsquo;re confirmed.
              {email === "failed" && (
                <span className="mt-2 block font-normal">
                  We couldn&rsquo;t send a confirmation email to the address you gave, and the dates will be
                  sent the same way. Please call the parish office on {siteConfig.phones[0]} to check your
                  email address.
                </span>
              )}
            </FormNotice>
          )}
          {error && <FormNotice tone="error">{error}</FormNotice>}

          <form action={submitBaptismInquiry} className="space-y-10">
            <Section title="The child">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="family_name">
                    Family name (surname)
                  </label>
                  <input id="family_name" name="family_name" required autoComplete="off" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="baptismal_name">
                    Baptismal name
                  </label>
                  <input
                    id="baptismal_name"
                    name="baptismal_name"
                    required
                    autoComplete="off"
                    aria-describedby="baptismal-hint"
                    className={inputClass}
                  />
                  <p id="baptismal-hint" className="mt-1.5 text-xs text-sp-muted">
                    The Christian name the child will be baptised with.
                  </p>
                </div>
              </div>
              <div>
                <label className={labelClass} htmlFor="other_names">
                  Other names{optional}
                </label>
                <input id="other_names" name="other_names" autoComplete="off" className={inputClass} />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="child_date_of_birth">
                    Date of birth
                  </label>
                  <input
                    id="child_date_of_birth"
                    name="child_date_of_birth"
                    type="date"
                    required
                    max={today}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="place_of_birth">
                    Place of birth
                  </label>
                  <input
                    id="place_of_birth"
                    name="place_of_birth"
                    required
                    placeholder="e.g. Ibadan, Oyo State"
                    className={inputClass}
                  />
                </div>
              </div>
            </Section>

            <Section title="The family">
              <ParentFields inputClass={inputClass} labelClass={labelClass} />
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="town_of_origin">
                    Town of origin{optional}
                  </label>
                  <input
                    id="town_of_origin"
                    name="town_of_origin"
                    placeholder="Town, State"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="address">
                    Address in Ibadan
                  </label>
                  <input
                    id="address"
                    name="address"
                    required
                    autoComplete="street-address"
                    className={inputClass}
                  />
                </div>
              </div>
            </Section>

            <Section title="Godparents" hint="If you haven't chosen them yet, leave these blank and tell the parish office later.">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="godfather_name">
                    Godfather&rsquo;s name{optional}
                  </label>
                  <input id="godfather_name" name="godfather_name" autoComplete="off" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="godmother_name">
                    Godmother&rsquo;s name{optional}
                  </label>
                  <input id="godmother_name" name="godmother_name" autoComplete="off" className={inputClass} />
                </div>
              </div>
            </Section>

            <Section title="How we'll reach you">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="email">
                    Email
                  </label>
                  <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="phone">
                    Phone{optional}
                  </label>
                  <input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
                </div>
              </div>
            </Section>

            <Section title="The baptism">
              <div className="md:w-1/2 md:pr-2.5">
                <label className={labelClass} htmlFor="preferred_date">
                  Preferred date{optional}
                </label>
                <input
                  id="preferred_date"
                  name="preferred_date"
                  type="date"
                  min={today}
                  aria-describedby="preferred-hint"
                  className={inputClass}
                />
                <p id="preferred-hint" className="mt-1.5 text-xs text-sp-muted">
                  The parish office will confirm the final date and time.
                </p>
              </div>
              <div>
                <label className={labelClass} htmlFor="message">
                  Anything else we should know?{optional}
                </label>
                <textarea id="message" name="message" rows={4} className={inputClass} />
              </div>
            </Section>

            <SubmitButton pendingText="Sending…" className={submitClass}>
              Send Baptism Request
            </SubmitButton>
          </form>
          </FormPanel>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}
