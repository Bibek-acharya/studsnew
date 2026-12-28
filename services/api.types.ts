// ─── Auth ────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  data: {
    preferences: any;
    user: {
      id: number;
      email: string;
      first_name: string;
      last_name: string;
      role: string;
      image_url?: string;
      preferences?: any;
      provider_id?: number;
      permissions?: string[];
      is_sub_user?: boolean;
      totp_enabled?: boolean;
    };
    token: string;
  };
  message: string;
  requires_totp?: boolean;
  totp_token?: string;
}

export interface RegisterResponse {
  data: {
    email: string;
    requires_otp: boolean;
  };
  message: string;
}

export interface OTPResponse {
  data: any;
  message: string;
}

// ─── Contact ─────────────────────────────────────────────────────────────────

export interface ContactInquiryResponse {
  data: {
    id: number;
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    type: string;
    status: string;
    created_at: string;
    updated_at: string;
  };
  message: string;
}

// ─── Superadmin ──────────────────────────────────────────────────────────────

/** The superadmin landing's lists, from /superadmin/dashboard/overview. */
export interface SuperadminDashboardOverview {
  pending_resources: number;
  students_by_level: { level: string; count: number }[];
  newest_students: {
    id: number;
    name: string;
    email: string;
    level: string;
    status: string;
    created_at: string;
  }[];
  pending_approvals: {
    kind: "institution" | "provider" | "resource";
    id: number;
    title: string;
    sub: string;
    created_at: string;
  }[];
  recent_activity: {
    kind: "student" | "institution" | "provider" | "resource";
    title: string;
    detail: string;
    created_at: string;
  }[];
}

export interface SuperadminDashboardStats {
  total_students: number;
  total_institutions: number;
  total_providers: number;
  pending_institutions: number;
  pending_providers: number;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface PublicNotificationItem {
  id: number;
  created_at: string;
  title: string;
  message: string;
  type: string;
  link: string;
  icon: string;
  color: string;
  bg_color: string;
}

export interface PublicNotificationsResponse {
  data: PublicNotificationItem[];
  message: string;
}

// ─── Education Events ────────────────────────────────────────────────────────

export interface EducationEvent {
  id: number;
  title: string;
  excerpt: string;
  description: string;
  category: string;
  organizer: string;
  location: string;
  date: string;
  time: string;
  registrationFee: string;
  image: string;
  interested: number;
  trending: boolean;
  featured: boolean;
  slug?: string;
}

export interface EducationEventsResponse {
  data: {
    events: EducationEvent[];
  };
  message: string;
}

export interface EducationEventResponse {
  data: {
    event: EducationEvent;
  };
  message: string;
}

// ─── Education Exams ─────────────────────────────────────────────────────────

export interface EducationExam {
  id: number;
  title: string;
  board: string;
  level: string;
  type: string;
  exam_date: string;
  form_deadline: string;
  status: string;
  highlights: string[];
  institution_logo?: string;
  institution_name?: string;
  location?: string;
}

export interface EducationExamsResponse {
  data: {
    exams: EducationExam[];
  };
  message: string;
}

// ─── Carousel / Ads ──────────────────────────────────────────────────────────

export interface CarouselSlide {
  id: number;
  page?: string;
  title: string;
  subtitle?: string;
  description?: string;
  image_url: string;
  link_url?: string;
  button_text?: string;
  order: number;
  active: boolean;
  created_at?: string;
}

export type CarouselDataEnvelope =
  | CarouselSlide[]
  | {
      carousels?: CarouselSlide[];
    };

export interface CarouselsResponse {
  data: CarouselDataEnvelope;
  message?: string;
  success?: boolean;
}

export interface Ad {
  id: number;
  title: string;
  image_url: string;
  link_url: string;
  position: string;
  active: boolean;
}

export interface AdsResponse {
  data: {
    ads: Ad[];
  };
  message: string;
}

// ─── Scholarships ────────────────────────────────────────────────────────────

export interface ScholarshipItem {
  id: number;
  slug?: string;
  provider_id?: number;
  title: string;
  provider: string;
  location: string;
  value?: string;
  amount?: string;
  deadline: string;
  degree_level?: string;
  funding_type?: string;
  scholarship_type?: string;
  description?: string;
  image?: string;
  status?: string;
  eligibility?: string;
  category?: string;
  tags?: string[];
  application_start_date?: string;
  application_end_date?: string;
  start_date?: string;
  end_date?: string;
  isFeatured?: boolean;
}

export interface ScholarshipsResponse {
  data: {
    scholarships: ScholarshipItem[];
    total?: number;
    page?: number;
    limit?: number;
  };
  message: string;
}

export interface ScholarshipDetailResponse {
  data: any;
  message: string;
}

// ─── Education News ──────────────────────────────────────────────────────────

export interface EducationNewsItem {
  id: number;
  category: string;
  title: string;
  excerpt: string;
  content: string;
  image: string;
  author: string;
  date: string;
  readTime?: string;
  source?: string;
  tags?: string[];
  featured?: boolean;
  slug?: string;
}

export interface EducationNewsResponse {
  data: {
    news: EducationNewsItem[];
  };
  message: string;
}

// ─── Bookmarks ───────────────────────────────────────────────────────────────

export interface BookmarkItem {
  id: number;
  user_id: number;
  item_id: number;
  item_type: string;
  created_at: string;
  updated_at: string;
}

export interface BookmarksResponse {
  data: {
    bookmarks: BookmarkItem[];
  };
  message: string;
}

export interface CreateBookmarkResponse {
  data: BookmarkItem;
  message: string;
}

// ─── Counselling ─────────────────────────────────────────────────────────────

export interface CounsellingBookingPayload {
  college: string;
  program_level: string;
  interested_course: string;
  session_mode: "online" | "in_person";
  session_date: string;
  session_time: string;
  student_name: string;
  student_phone: string;
  student_email: string;
  student_notes?: string;
}

export interface CounsellingBookingItem {
  id: number;
  college: string;
  program_level: string;
  interested_course: string;
  session_mode: string;
  session_date: string;
  session_time: string;
  student_name: string;
  student_phone: string;
  student_email: string;
  student_notes?: string;
  status: string;
  created_at: string;
}

export interface MyCounsellingBookingsResponse {
  data: {
    bookings: CounsellingBookingItem[];
  };
  message: string;
}

export interface CounsellingSessionItem {
  id: number;
  created_at: string;
  updated_at: string;
  institution_id: number;
  title: string;
  description: string;
  scheduled_at: string;
  duration: number;
  max_seats: number;
  booked_seats: number;
  status: string;
  actual_status?: string;
}

export interface InstitutionCounsellingBookingItem {
  id: number;
  created_at: string;
  updated_at: string;
  session_id: number;
  user_id: number;
  status: string;
  notes: string;
  student_name?: string;
  student_phone?: string;
  student_email?: string;
  program_level?: string;
  interested_course?: string;
  session_mode?: string;
  meeting_link?: string;
  meeting_platform?: string;
  session?: CounsellingSessionItem;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface InstitutionCounsellingSessionsResponse {
  data: {
    sessions: CounsellingSessionItem[];
    meta: PaginationMeta;
  };
  message: string;
}

export interface InstitutionCounsellingBookingsResponse {
  data: {
    bookings: InstitutionCounsellingBookingItem[];
    meta: PaginationMeta;
  };
  message: string;
}

// ─── Education Courses ───────────────────────────────────────────────────────

export interface EducationCourse {
  id: number;
  title: string;
  colleges: number;
  affiliation: string;
  badges?: string[];
  level?: string;
  field?: string;
  duration?: string;
  estFee?: string;
  privateFee?: string;
  govtFee?: string;
  highlights?: string[];
  careerPath?: string;
  description?: string;
  image?: string;
  source?: string;
}

// ─── Colleges ────────────────────────────────────────────────────────────────

export interface College {
  id: number;
  institution_id?: number;
  university_id?: number;
  name: string;
  full_name?: string;
  image_url?: string;
  banner_url?: string;
  logo_url?: string;
  card_image_url?: string;
  description?: string;
  rating?: number;
  reviews?: number;
  type?: string;
  location?: string;
  affiliation?: string;
  non_university_affiliation?: string;
  verified?: boolean;
  claimed?: boolean;
  featured?: boolean;
  popular?: boolean;
  website?: string;
  email?: string;
  phone?: string;
  established?: string;
  students?: string;
  programs?: number;
  featured_programs?: string[];
  amenities?: string[];
  profile_tags?: string[];
  academic_fit_score?: number;
  campus_life_score?: number;
  career_fit_score?: number;
  balanced_fit_score?: number;
  latitude?: number;
  longitude?: number;
  about?: any;
  admissions?: any;
  admission_cards?: any;
  offered_programs?: any;
  alumni?: any;
  gallery?: any;
  departments?: any;
  scholarships?: any;
  college_reviews?: any;
  courses?: any;
  programs_list?: any;
}

// ─── Universities ────────────────────────────────────────────────────────────

export interface University {
  id: number;
  name: string;
  logo?: string;
  location?: string;
  type?: string;
  rank?: number;
  rating?: number;
  review_count?: number;
  verified?: boolean;
  popular?: boolean;
  isPopular?: boolean;
  is_nepali?: boolean;
  programsCount?: number;
  collegesCount?: number;
  status?: string;
  website?: string;
  cover?: string;
  description?: string;
  established?: string;
  students?: string;
  chancellor?: string;
  vice_chancellor?: string;
  founder?: string;
  popularPrograms?: string[];
  about?: any;
  contact?: any;
  quick?: any;
  overview?: any;
  leadership?: any;
  courses?: any;
  programs?: any;
  scholarships?: any;
  events?: any;
  news?: any;
  downloads?: any;
  gallery?: any;
  faculties?: any;
  admissions?: any;
  official_notices?: any;
  latest_news?: any;
  updated_at?: string;
  reviews?: any;
}

export interface UniversityCollege {
  id: number;
  universityId: number;
  name: string;
  logo: string;
  rating: number;
  reviews: number;
  affiliation: string;
  type: string;
}

export interface UniversityDetailResponse {
  university: University;
  colleges: UniversityCollege[];
}

export interface UniversityFilterCountsResponse {
  data: {
    total: number;
    type_counts: Record<string, number>;
    type_counts_by_id: Record<string, number>;
    rating_counts: Record<string, number>;
    academic_counts: Record<string, number>;
  };
  message?: string;
}

export interface CollegeFilterCountsResponse {
  data: {
    total: number;
    type_counts: Record<string, number>;
    type_counts_by_id: Record<string, number>;
    facet_counts_by_id: Record<string, number>;
    featured: number;
    verified: number;
    popular: number;
  };
}

/** The student's answers. Mirrors ScholarshipRecommendRequest in the backend. */
export interface ScholarshipRecommendRequest {
  level: string;
  study: string;
  countries: string[];
  stage: string;
  school: string;
  work: string;
  field: string;
  gpa: number;
  province: string;
  age: string;
  income: string;
  groups: string[];
  passport: string;
  english: string;
  gap: string;
  will: string[];
  done: string[];
}

export interface ScholarshipRecommendation {
  id: number;
  slug: string;
  title: string;
  provider: string;
  place: string;
  abroad: boolean;
  /** What the student gets. */
  award: string;
  deadline: string;
  /** Null without a deadline. */
  days_left: number | null;
  degree_level: string;
  funding_type: string;
  scholarship_type: string;
  courses: string[];
  /** Any course counts. */
  open_to_all: boolean;
  seats: number;
  about: string;
  rules: string[];
  needs: ("entrance" | "interview" | "essay" | "english")[];
  documents: string[];
  steps: { title?: string; description?: string }[];
  dates: { title?: string; event?: string; date?: string; description?: string }[];
  apply_link: string;
  /** No rule shuts the student out. */
  fits: boolean;
  score: number;
  /** Broken rules first. */
  reasons: { ok: boolean; text: string }[];
  /** Scores out of 100. */
  breakdown: { course: number; marks: number; studies: number; about: number; ready: number; time: number };
}

/** The student's answers. Mirrors CollegeRecommenderRequest in the backend. */
export interface CollegeRecommenderRequest {
  level: string;
  before: string;
  goal: string;
  work: string;
  field: string;
  like: string;
  gpa: number;
  budget: number;
  aid: string;
  province: string;
  district: string;
  stay: string;
  trip: string;
  shift: string;
  type: string;
  university: string;
  care: string[];
  must: string[];
}

export interface CollegeRecommendation {
  /** Negative for an institution account with no college row. */
  id: number;
  institution_id?: number;
  name: string;
  location: string;
  type: string;
  logo: string;
  verified: boolean;
  affiliation: string;
  rating: number;
  reviews: number;
  /** The best course for this student. */
  course: string;
  /** 0 when the college lists no fee. */
  yearly_fee: number;
  duration: string;
  class_time: string;
  can_apply: "yes" | "check" | "no";
  hostel: boolean;
  courses: { name: string; can_apply: "yes" | "check" | "no" }[];
  match_score: number;
  reasons: { ok: boolean; text: string }[];
  /** Scores out of 100. Null when the college lists nothing for that part. */
  breakdown: {
    course: number;
    fees: number | null;
    place: number | null;
    quality: number | null;
    type: number;
    campus: number | null;
  };
}

export interface CollegePagination {
  total: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export interface CollegesResponse {
  data: {
    colleges: College[];
    pagination: CollegePagination;
  };
}

// ─── Forum ───────────────────────────────────────────────────────────────────

export interface ForumUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  image_url?: string;
}

export interface ForumCommunity {
  id: number;
  name: string;
  icon: string;
  description?: string;
  bg_color?: string;
  member_count?: number;
  post_count?: number;
  is_member?: boolean;
  is_general?: boolean;
}

export interface ForumComment {
  id: number;
  user_id: number;
  post_id: number;
  content: string;
  image_url?: string;
  parent_id?: number;
  parent_user_name?: string;
  user_name?: string;
  reply_count?: number;
  created_at: string;
  createdAt?: string;
  user: ForumUser;
  replies?: ForumComment[];
}

export interface AdminForumReport {
  id: number;
  created_at: string;
  post_id: number;
  post: ForumPost;
  user_id: number;
  reporter: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    image_url?: string;
  };
  reasons: string[];
  other_text?: string;
}

export interface ForumPost {
  id: number;
  user_id: number;
  community_id: number;
  category?: string;
  title: string;
  content: string;
  image_url?: string;
  video_url?: string;
  post_type?: string;
  tags?: string[];
  is_poll: boolean;
  poll_options?: string; // JSON string
  poll_results?: Record<number, number>;
  total_votes?: number;
  voted_option?: number;
  upvotes: number;
  downvotes: number;
  comment_count: number;
  is_liked?: boolean;
  is_disliked?: boolean;
  accepted_comment_id?: number | null;
  is_saved?: boolean;
  created_at: string;
  CreatedAt?: string;
  user_name?: string;
  user?: ForumUser;
  community?: ForumCommunity;
}

export interface TrendingPost {
  id: number;
  title: string;
  category: string;
  upvotes: number;
  comment_count: number;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface DashboardStats {
  applications_submitted: number;
  saved_colleges: number;
  saved_scholarships: number;
  scholarships_applied: number;
  active_invites: number;
  unread_messages: number;
  upcoming_deadlines: number;
  profile_completion: number;
  /** Bookmarked study resources. */
  saved_resources?: number;
  /** Every profile check, so the dashboard can list what is missing. */
  profile_steps?: { key: string; label: string; done: boolean }[];
}

export interface DashboardStatsResponse {
  success: boolean;
  data: DashboardStats;
  message: string;
}

export interface RecentApplicationItem {
  id: number;
  institution: string;
  program: string;
  type: string;
  status: string;
  updated_at: string;
}

export interface RecentApplicationsResponse {
  success: boolean;
  data: {
    applications: RecentApplicationItem[];
  };
  message: string;
}

// ─── My Applications ─────────────────────────────────────────────────────────

export interface MyApplicationItem {
  id: number;
  institution: string;
  program: string;
  type: "admission" | "entrance" | "scholarship";
  status: string;
  applied_date: string;
  deadline: string;
  location: string;
}

export interface MyApplicationsResponse {
  success: boolean;
  data: {
    applications: MyApplicationItem[];
    meta: {
      total: number;
      page: number;
      limit: number;
    };
  };
  message: string;
}

// ─── Messages ────────────────────────────────────────────────────────────────

export interface MessageItem {
  id: number;
  created_at: string;
  updated_at: string;
  sender_id: number;
  receiver_id: number;
  subject: string;
  content: string;
  read: boolean;
  direction: "incoming" | "outgoing";
}

export interface MessagesResponse {
  success: boolean;
  data: {
    messages: MessageItem[];
    meta: {
      total: number;
      page: number;
      limit: number;
    };
  };
  message: string;
}

export interface MessageResponse {
  success: boolean;
  data: MessageItem;
  message: string;
}

export interface CreateMessagePayload {
  receiver_id: number;
  subject: string;
  content: string;
}

export interface MessageContactItem {
  user_id: number;
  name: string;
  last_message: string;
  unread: number;
}

export interface MessageContactsResponse {
  success: boolean;
  data: MessageContactItem[];
  message: string;
}

// ─── Calendar Events ─────────────────────────────────────────────────────────

export interface CalendarEventItem {
  id: number;
  created_at: string;
  updated_at: string;
  user_id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  link: string;
  color: string;
  reminder: boolean;
  type: string;
}

export interface CalendarEventsResponse {
  success: boolean;
  data: CalendarEventItem[];
  message: string;
}

export interface CalendarEventResponse {
  success: boolean;
  data: CalendarEventItem;
  message: string;
}

export interface CreateEventPayload {
  title: string;
  description?: string;
  start_date: string;
  end_date?: string;
  location?: string;
  link?: string;
  color?: string;
  reminder?: boolean;
  type?: string;
}

export interface UpdateEventPayload {
  title?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  location?: string;
  link?: string;
  color?: string;
  reminder?: boolean;
  type?: string;
}

// ─── Invites ─────────────────────────────────────────────────────────────────

export interface InviteItem {
  id: number;
  user_id: number;
  institution_id: number;
  title: string;
  message: string;
  status: "pending" | "accepted" | "declined" | "saved";
  type: string;
  created_at: string;
  updated_at: string;
}

export interface InvitesResponse {
  success: boolean;
  data: {
    invites: InviteItem[];
    meta: {
      total: number;
      page: number;
      limit: number;
    };
  };
  message: string;
}

// ─── Profile ─────────────────────────────────────────────────────────────────

export interface ProfileData {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  image_url: string;
  phone: string;
  alternate_phone?: string;
  date_of_birth: string;
  gender: string;
  nationality: string;
  address: string;
  bio: string;
  role: string;
  preferences?: {
    id: number;
    role: string;
    preference_flow: string;
    preferences: Record<string, any>;
    onboarding_completed: boolean;
    completed_at: string;
  };
}

export interface ProfileResponse {
  success: boolean;
  data: ProfileData;
  message: string;
}

export interface UpdateProfilePayload {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  phone?: string;
  alternate_phone?: string;
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  address?: string;
  bio?: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

// ─── Education Entries ───────────────────────────────────────────────────────

export interface EducationEntryItem {
  id: number;
  level: string;
  institution_name: string;
  board_university: string;
  country: string;
  stream: string;
  start_year: string;
  end_year: string;
  grading_system: string;
  grade: string;
}

export interface EducationEntryPayload {
  level: string;
  institution_name: string;
  board_university: string;
  country: string;
  stream?: string;
  start_year: string;
  end_year: string;
  grading_system?: string;
  grade?: string;
}

export interface EducationEntriesResponse {
  success: boolean;
  data: EducationEntryItem[];
  message: string;
}

export interface EducationEntryResponse {
  success: boolean;
  data: EducationEntryItem;
  message: string;
}

// ─── Institution Dashboard ───────────────────────────────────────────────────

export interface InstitutionDashboardData {
  total_programs: number;
  total_students: number;
  active_students: number;
  active_entrances: number;
  pending_bookings: number;
  unread_messages: number;
  active_programs: number;
  pending_applications?: number;
  profile_views_week?: number;
  profile_views_prev_week?: number;
}

export interface InstitutionDashboardOverview {
  pipeline: { stage: string; count: number }[];
  top_programs: { program: string; count: number }[];
  upcoming: { kind: string; title: string; at: string }[];
}

export interface InstitutionAnalyticsProgramStat {
  id: number;
  name: string;
  status: string;
  entrances: number;
}

export interface InstitutionAnalyticsData {
  program_stats: InstitutionAnalyticsProgramStat[];
  total_applicants: number;
}

export interface InstitutionProfileData {
  id: number;
  institution_name: string;
  email: string;
  registration_number: string;
  role: string;
  location: string;
  website: string;
  logo_url: string;
  banner_url: string;
  about: string;
  vision: string;
  mission: string;
  videos: any;
  overview_data: any;
  leadership_data: any;
  courses_data: any;
  programs_data: any;
  facilities_data: any;
  alumni_data: any;
  downloads_data: any;
  whats_new_data: any;
  eligibility_data: any;
  admission_process_data: any;
  scholarships_data: any;
  faqs_data: any;
  contact_persons_data: any;
  brochure_data: any;
}

// ─── Sphere AI ───────────────────────────────────────────────────────────────

export type SphereAIRole = "user" | "assistant" | "system";

export interface SphereAIMessage {
  role: SphereAIRole;
  content: string;
}

/** One cited source, rendered as a link chip under an answer. */
export interface SphereAISource {
  label: string;
  url: string;
  type: string;
}

export interface SphereAIStreamHandlers {
  onToken: (token: string) => void;
  /** Progress line from the backend, e.g. while it searches the database. */
  onStatus: (status: string) => void;
  /** Final text when validation changed what was streamed. */
  onReplace: (text: string) => void;
  /** Pages backing the answer's citations, sent before done. */
  onSources: (sources: SphereAISource[]) => void;
  onDone: () => void;
  onError: (error: string) => void;
}

export interface SphereAIModelInfo {
  id: string;
  owned_by?: string;
}

export interface SphereAIModelsResponse {
  models: SphereAIModelInfo[];
  active_model: string;
  base_url: string;
}

// ─── Careers (re-export from careers.api) ────────────────────────────────────
export type { Job, JobApplication, PaginatedJobs, PaginatedApplications } from "./careers.api";

// ─── API Request Options ─────────────────────────────────────────────────────

export type ApiRequestOptions = RequestInit & {
  suppressAuthExpired?: boolean;
  authToken?: string;
};
