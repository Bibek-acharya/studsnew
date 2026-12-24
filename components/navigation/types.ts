export interface EducationNavbarProps {
  onNavigate?: (view: string, data?: { level?: string }) => void;
  user?: {
    /**
     * Optional because some call sites pass a narrowed object, but present on
     * the real session: `CoinBalanceChip` tags its balance read with `user.id`,
     * and a session without one resolves to an unattributable wallet, which it
     * renders as undetermined rather than as zero.
     */
    id?: number;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
    current_status?: string;
    image_url?: string;
  } | null;
  onLogout?: () => void;
}

export type ViewKey =
  | "educationPage"
  | "findCollege"
  | "compareColleges"
  | "courseFinder"
  | "bookCounselling"
  | "scholarshipProviderZone"
  | "scholarshipMain"
  | "scholarshipFinderTool"
  | "collegeRecommenderTool"
  | "campusForum"
  | "admissionsDiscovery"
  | "entranceDiscovery"
  | "newsPage"
  | "blogPage"
  | "eventsPage"
  | "contact"
  | "institutionZone"
  | "studentDashboard"
  | "userDashboard"
  | "writeReview"
  | "login"
  | "signup"
  | "scholarshipRecommenderTool"
  | "myApplications"
  | "savedColleges"
  | "notificationSettings"
  | "userSettings"
  | "volunteer"
  | "nepaliUniversities"
  | "foreignUniversities"
  | "scholarshipResultCheck"
  ;

export type NotificationTab = "all" | "following" | "system" | "archive";

export interface NavSection {
  key: string;
  label: string;
  items: Array<{
    title: string;
    desc: string;
    href: string;
    icon: React.ElementType;
    color: string;
  }>;
}

