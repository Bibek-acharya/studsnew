import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The rules for using Studsphere to find colleges, courses and scholarships in Nepal.",
  alternates: { canonical: "/terms" },
};

const SECTIONS: LegalSection[] = [
  {
    heading: "What Studsphere does",
    paragraphs: [
      "Studsphere helps students find and compare colleges, courses, scholarships, entrance exams and study resources, and send inquiries and applications to institutions and scholarship providers.",
      "Studsphere is not itself a college, university or examination board. Admission and scholarship decisions are made by the institution or provider concerned.",
    ],
  },
  {
    heading: "Accuracy of information",
    paragraphs: [
      "Information such as fees, seats, dates and eligibility comes from institutions, providers, public notices and users, and can change or contain mistakes. Confirm anything you rely on with the institution or the official notice.",
      "Answers from Sphere AI are generated automatically and can be wrong. Do not treat them as official advice.",
    ],
  },
  {
    heading: "Your account",
    points: [
      "Give accurate information and keep it up to date.",
      "Keep your password private. You are responsible for activity on your account.",
      "If you are under 18, use Studsphere with the permission of a parent or guardian.",
    ],
  },
  {
    heading: "What you post and upload",
    paragraphs: [
      "You keep ownership of your reviews, forum posts, documents and study materials. By posting content publicly you allow Studsphere to display it on the service. Upload only what you have the right to share.",
    ],
    points: [
      "No false, abusive, unlawful or misleading content.",
      "No impersonating a person or an institution.",
      "No attempts to disrupt the service, bypass its access limits or collect data from it in bulk.",
    ],
  },
  {
    heading: "StudsToken coins and payments",
    paragraphs: [
      "What coins unlock, what they cost and how long they last are published on the StudsToken coin table at studsphere.com/coins. Payments are handled by third-party payment services, under their own terms.",
    ],
  },
  {
    heading: "Removing content and accounts",
    paragraphs: ["We may remove content or suspend an account that breaks these terms or the law."],
  },
  {
    heading: "Liability and law",
    paragraphs: [
      "The service is provided as it is. To the extent the law allows, Studsphere is not liable for decisions made on the basis of information on the site, or for the acts of institutions, providers or other users. Nothing here limits rights you have under Nepali consumer protection law.",
      "These terms are governed by the laws of Nepal.",
    ],
  },
  {
    heading: "Changes and contact",
    paragraphs: [
      "We may update these terms, and the date above shows the latest version. Questions: support@studsphere.com.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="25 December 2026"
      intro="By using studsphere.com you agree to these terms. If you do not agree, please do not use the service."
      sections={SECTIONS}
    />
  );
}
