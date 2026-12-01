// Hand-written types matching supabase/migrations/0001_init.sql.
// Once the project is linked to a real Supabase project, replace this file by running:
//   npx supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
// (see SETUP.md). Keeping it hand-written for now means the app is fully typed even
// before a live Supabase project exists.

export type UserRole = "super_admin" | "church_staff" | "content_manager";

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface MassSchedule {
  id: string;
  day_type: "sunday" | "weekday" | "special";
  time: string;
  label: string | null;
  special_date: string | null;
  special_name: string | null;
  created_at: string;
}

export interface ParishHistory {
  id: string;
  content: string;
  founding_date: string | null;
  founding_priest: string | null;
  updated_at: string;
}

// One dated entry on the /about timeline (0012).
export interface ParishMilestone {
  id: string;
  year: number;
  title: string;
  body: string | null;
  image_url: string | null;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  description: string | null;
  mission: string | null;
  meeting_schedule: string | null;
  leadership_contacts: string | null;
  how_to_join: string | null;
  /** Group photo (0014), an uploaded Storage URL. */
  image_url: string | null;
  created_at: string;
}

export interface MassBooking {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  intention_type: string;
  preferred_date: string;
  message: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface BaptismRecord {
  id: string;
  child_name: string;
  parents_names: string;
  date_of_birth: string | null;
  baptism_date: string;
  officiating_priest: string | null;
  godparents: string | null;
  created_by: string | null;
  created_at: string;
}

export interface BaptismRecordAmendment {
  id: string;
  baptism_record_id: string;
  amendment_text: string;
  amended_by: string | null;
  created_at: string;
}

export interface BaptismInquiry {
  id: string;
  parent_name: string;
  email: string;
  phone: string | null;
  child_name: string;
  child_date_of_birth: string | null;
  preferred_date: string | null;
  message: string | null;
  status: "pending" | "contacted" | "scheduled" | "closed";
  created_at: string;
  // Baptismal particulars (0011). Null on requests made before that form.
  family_name: string | null;
  baptismal_name: string | null;
  other_names: string | null;
  town_of_origin: string | null;
  address: string | null;
  place_of_birth: string | null;
  father_name: string | null;
  mother_name: string | null;
  godfather_name: string | null;
  godmother_name: string | null;
  // Set by staff when confirming. practice_date is always before baptism_date.
  baptism_date: string | null;
  baptism_time: string | null;
  baptism_place: string | null;
  practice_date: string | null;
  practice_time: string | null;
  practice_place: string | null;
  scheduled_at: string | null;
}

export interface Homily {
  id: string;
  title: string;
  date: string;
  priest_name: string | null;
  bible_reference: string | null;
  audio_url: string;
  created_at: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  location: string | null;
  image_slot: string | null;
  cover_image_url: string | null;
  recap: string | null;
  created_at: string;
}

export interface EventRsvp {
  id: string;
  event_id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface EventPhoto {
  id: string;
  event_id: string;
  image_url: string;
  created_at: string;
}

export interface Project {
  id: string;
  title: string;
  description: string | null;
  budget_details: string | null;
  progress_update: string | null;
  created_at: string;
}

export interface HarvestPledge {
  id: string;
  pledger_name: string;
  category: "family" | "group" | "society";
  pledge_details: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string | null;
  active_from: string;
  active_to: string | null;
  created_at: string;
}

export interface PriestMessage {
  id: string;
  heading: string | null;
  message: string | null;
  updated_at: string;
}

export interface HeroSlide {
  id: string;
  /** The slide's media: an image, or the MP4 when media_type is "video". */
  image_url: string;
  media_type: "image" | "video";
  /** WebP still for a video slide (first frame). */
  poster_url: string | null;
  heading: string | null;
  subheading: string | null;
  sort_order: number;
  created_at: string;
}

export interface HeroSettings {
  id: string;
  heading: string | null;
  subheading: string | null;
  updated_at: string;
}

export interface HarvestPhoto {
  id: string;
  image_url: string;
  sort_order: number;
  created_at: string;
}

// Placeholder so `import type { Database } from "@/types/database"` in the
// Supabase client helpers type-checks. Replace with the generated type (see
// the note at the top of this file) once a real Supabase project exists.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = any;
