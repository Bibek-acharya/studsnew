import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What information Studsphere collects, why it is used, who receives it and how to contact us about it.",
  alternates: { canonical: "/privacy-policy" },
};

const SECTIONS: LegalSection[] = [
  {
    heading: "Information we collect",
    points: [
      "Account details: name, email address, password (stored as a hash) and, if you sign in with Google, your Google account identifier and picture.",
      "Profile details you choose to add: phone numbers, date of birth, gender, nationality, address, education history and photo.",
      "Applications: the forms and documents you submit for admissions, scholarships, entrance exams or volunteering.",
      "Content: reviews, forum posts, comments, messages, uploaded study materials and questions asked to Sphere AI.",
      "Payment records: what was paid for, the amount and the payment reference. Card and wallet passwords are entered with the payment service, not with us.",
      "Usage: pages visited, the referring page and, when you are signed in, your account. Your browser also stores what is needed to keep you signed in and remember choices.",
    ],
  },
  {
    heading: "Why we use it",
    points: [
      "To run your account and the features you use.",
      "To send your inquiries and applications to the institution or provider you choose.",
      "To recommend colleges, courses and scholarships.",
      "To send verification codes, notifications and, if you subscribe, newsletters.",
      "To keep the service secure and see which parts of it are used.",
    ],
  },
  {
    heading: "Who receives it",
    points: [
      "Institutions and scholarship providers you apply to or contact receive the details in that application or inquiry.",
      "Services that run parts of Studsphere for us, including hosting, file storage, email delivery, AI answering, maps and sign-in with Google.",
      "Payment services such as eSewa and Khalti, when you pay.",
      "Authorities, where the law requires it.",
    ],
    paragraphs: [
      "Reviews, forum posts and other content you publish are visible to the public with your name. We do not sell your personal information.",
    ],
  },
  {
    heading: "Keeping it safe",
    paragraphs: [
      "We limit access to personal information to what running the service requires. No system is completely secure, so use a strong password that you do not use elsewhere.",
    ],
  },
  {
    heading: "Your choices",
    paragraphs: [
      "You can view and change your profile from your account. To ask for a copy of your information, a correction or deletion of your account, email support@studsphere.com. Some records, such as payments and submitted applications, may need to be kept for legal or accounting reasons.",
    ],
  },
  {
    heading: "Students under 18",
    paragraphs: [
      "Studsphere is used by school students. If you are under 18, ask a parent or guardian before creating an account or submitting an application.",
    ],
  },
  {
    heading: "Changes and contact",
    paragraphs: [
      "We may update this policy, and the date above shows the latest version. Questions: support@studsphere.com.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="25 December 2026"
      intro="This policy explains what information Studsphere collects when you use studsphere.com, and what happens to it."
      sections={SECTIONS}
    />
  );
}
