/**
 * What each earn task is called and where it is done. Amounts, progress and
 * limits come from GET /coins/summary, never from here.
 */
import {
  Award,
  CalendarCheck,
  CircleHelp,
  ClipboardList,
  FileText,
  Flame,
  IdCard,
  MessageSquare,
  PlayCircle,
  Star,
  Upload,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { EarnTaskStatus } from "@/services/coinsApi";
import { UPLOAD_RESOURCE_HREF } from "./earnLinks";

export type EarnCategory = "Daily" | "One time" | "Contribute";

export interface EarnTaskCopy {
  title: string;
  body: string;
  category: EarnCategory;
  Icon: LucideIcon;
  cta: string;
  /** No href means the card acts on this page (check-in, ID upload). */
  href?: string;
  cap: (limit: number) => string;
}

const daily = (limit: number) => (limit === 1 ? "Once a day" : `${limit} a day`);
const weekly = (limit: number) => (limit === 1 ? "Once a week" : `${limit} a week`);
const once = () => "One time";

export const EARN_TASKS: Record<string, EarnTaskCopy> = {
  checkin: { title: "Daily check-in", body: "Open the app and claim your coins.", category: "Daily", Icon: CalendarCheck, cta: "Check in", cap: daily },
  streak: { title: "Seven-day streak bonus", body: "Check in seven days in a row. Missing a day starts again.", category: "Daily", Icon: Flame, cta: "Check in", cap: weekly },
  profile: { title: "Complete your profile", body: "Fill in your details and education history.", category: "One time", Icon: User, cta: "Open profile", href: "/user/dashboard/profile", cap: once },
  verify: { title: "Verify your college ID", body: "Upload your admission slip or college ID so we can confirm you are a student.", category: "One time", Icon: IdCard, cta: "Upload ID", cap: once },
  notes: { title: "Upload study notes", body: "Coins arrive once a moderator approves your upload.", category: "Contribute", Icon: Upload, cta: "Upload", href: UPLOAD_RESOURCE_HREF, cap: weekly },
  paper: { title: "Upload a past paper", body: "Coins arrive once a moderator approves your upload.", category: "Contribute", Icon: FileText, cta: "Upload", href: UPLOAD_RESOURCE_HREF, cap: weekly },
  post: { title: "Post on the campus feed", body: "Share a question or a tip with other students.", category: "Contribute", Icon: MessageSquare, cta: "Write a post", href: "/campus-forum", cap: daily },
  answer: { title: "Answer a question", body: "Give a clear answer that the asker accepts.", category: "Contribute", Icon: CircleHelp, cta: "Find questions", href: "/campus-forum", cap: daily },
  review: { title: "Write a college review", body: "Tell others what studying there is really like.", category: "Contribute", Icon: Star, cta: "Write review", href: "/write-review", cap: () => "One per college" },
  // The limit here is the referral programme's own ceiling, which the summary does not carry.
  invite: { title: "Invite a friend who joins", body: "Coins arrive once their joining is confirmed.", category: "Contribute", Icon: UserPlus, cta: "Invite", href: "/user/dashboard/referral", cap: () => "Up to 10" },
  mock: { title: "Finish a mock test", body: "Answer at least half the questions and submit.", category: "Daily", Icon: ClipboardList, cta: "Take a test", href: "/user/dashboard/mock-tests", cap: daily },
  score: { title: "Score above 80%", body: "In any mock test.", category: "Daily", Icon: Award, cta: "Take a test", href: "/user/dashboard/mock-tests", cap: daily },
  video: { title: "Watch a full video lecture", body: "Watch it through to the end.", category: "Daily", Icon: PlayCircle, cta: "Watch", href: "/user/dashboard/video-lectures", cap: daily },
};

export const isDone = (task: EarnTaskStatus) => task.limit > 0 && task.progress >= task.limit;
