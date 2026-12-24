"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/services/AuthContext";
import { apiService } from "@/services/api";

const faces = [
  { value: 5, color: "#1fc354", label: "Love" },
  { value: 4, color: "#8ee034", label: "Happy" },
  { value: 3, color: "#ffda3b", label: "Neutral" },
  { value: 2, color: "#f88b30", label: "Sad" },
  { value: 1, color: "#eb3323", label: "Hate" },
];

const FaceIcon = ({
  face,
  selected,
}: {
  face: (typeof faces)[0];
  selected: boolean;
}) => {
  const basePath = "M 26 58 Q 50 88 74 58 Z";
  const sadPath = "M 30 70 Q 50 50 70 70";
  const hatePath = "M 26 76 Q 50 48 74 76 Z";
  const neutralLine = (
    <line
      x1="30"
      y1="64"
      x2="70"
      y2="64"
      stroke="#000"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
  );
  const happySmile = (
    <path
      d="M 28 62 Q 50 80 72 62"
      stroke="#000"
      strokeWidth="4.5"
      strokeLinecap="round"
      fill="none"
    />
  );

  return (
    <svg
      viewBox="0 0 100 100"
      className={`w-10 h-10 transition-all duration-200 ${selected ? "scale-115 drop-" : ""}`}
    >
      <circle cx="50" cy="50" r="50" fill={face.color} />
      <circle cx="33" cy="42" r="5.5" fill="#000" />
      <circle cx="67" cy="42" r="5.5" fill="#000" />
      {face.value === 5 && <path d={basePath} fill="#000" />}
      {face.value === 4 && happySmile}
      {face.value === 3 && neutralLine}
      {face.value === 2 && (
        <path
          d={sadPath}
          stroke="#000"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {face.value === 1 && <path d={hatePath} fill="#000" />}
    </svg>
  );
};

export default function FeedbackWidget() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [rating, setRating] = useState<number | null>(null);
  const [experience, setExperience] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const checkSubmitted = async () => {
      setChecking(true);
      try {
        const API_BASE =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
        const token =
          localStorage.getItem("token") || sessionStorage.getItem("token");
        const res = await fetch(`${API_BASE}/api/v1/feedback/status`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.data?.submitted) {
            setAlreadySubmitted(true);
          }
        }
      } catch {
        // silently fail — widget remains visible
      } finally {
        setChecking(false);
      }
    };
    checkSubmitted();
  }, [isAuthenticated]);

  const handleRating = (value: number) => {
    setRating(value);
  };

  const nextStep = () => {
    if (step === 1 && !rating) {
      return;
    }
    setStep(step + 1);
  };

  const reviewValid =
    experience.trim().length >= 20 && experience.length <= 500;

  const submitFeedback = async (contactEmail: string) => {
    if (!rating || !reviewValid) return;
    setError("");
    setSubmitting(true);
    try {
      await apiService.submitTestimonial({
        name: "",
        designation: designation || "Student",
        rating,
        review: experience,
        email: contactEmail,
      });
      setStep(4);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  const closeWidget = () => {
    setIsOpen(false);
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="flex flex-col justify-between h-full flex-grow">
            <h2 className="text-[#202124] text-[15px] font-semibold mb-2 tracking-tight">
              How would you rate your experience?
            </h2>
            <div className="w-full mb-2">
              <div className="flex justify-between items-center px-1 mb-1">
                {faces.map((face) => (
                  <button
                    key={face.value}
                    onClick={() => handleRating(face.value)}
                    className={`transition-all duration-200 ${rating === face.value ? "scale-115 drop-" : rating ? "opacity-40 grayscale-[80%] scale-95" : ""}`}
                    aria-label={face.label}
                  >
                    <FaceIcon face={face} selected={rating === face.value} />
                  </button>
                ))}
              </div>
              <div className="flex justify-between w-full text-[12px] text-[#9aa0a6] font-medium px-2">
                <span>Love</span>
                <span>Hate</span>
              </div>
            </div>
            <div className="flex justify-end mt-auto pt-1">
              <button
                onClick={nextStep}
                disabled={!rating}
                className="bg-brand-blue hover:bg-brand-hover disabled:bg-blue-300 text-white px-4 py-1.5 rounded-md font-medium text-[14px] transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="flex flex-col h-full flex-grow">
            <h2 className="text-[#202124] text-[13px] font-semibold mb-2 tracking-tight">
              Tell us about your experience...
            </h2>
            <input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="w-full border border-gray-200 rounded-md p-2 text-[13px] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 mb-2"
              placeholder="Your designation (optional)..."
            />
            <textarea
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="w-full border border-gray-200 rounded-md p-2 text-[13px] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none h-[60px] mb-2"
              placeholder="Share your experience..."
              maxLength={500}
              aria-label="Your review"
            />
            <div className="flex justify-between items-center mt-auto">
              <span className="text-[11px] text-[#70757a]">
                {experience.length}/500 — minimum 20
              </span>
              <button
                onClick={nextStep}
                disabled={!reviewValid}
                className="bg-brand-blue hover:bg-brand-hover disabled:bg-blue-300 text-white px-4 py-1.5 rounded-md font-medium text-[14px] transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="flex flex-col h-full flex-grow">
            <h2 className="text-[#202124] text-[13px] font-semibold mb-2 tracking-tight leading-snug">
              We may wish to follow up. Enter your email if you&apos;re happy
              for us to contact you.
            </h2>
            <textarea
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-200 rounded-md p-2 text-[13px] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none h-[60px] mb-2"
              placeholder="Enter your email (optional)..."
            />
            {error && (
              <p role="alert" className="text-[12px] text-red-500 mb-1">
                {error}
              </p>
            )}
            <div className="flex justify-end items-center gap-4 mt-auto">
              <button
                onClick={() => submitFeedback("")}
                disabled={submitting}
                className="text-[#70757a] hover:text-gray-900 font-medium text-[13px] transition-colors"
              >
                Skip
              </button>
              <button
                onClick={() => submitFeedback(email)}
                disabled={submitting}
                className="bg-brand-blue hover:bg-brand-hover text-white px-4 py-1.5 rounded-md font-medium text-[14px] transition-colors disabled:opacity-50"
              >
                {submitting ? "Sending..." : "Submit"}
              </button>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="flex flex-col justify-center items-center h-full flex-grow py-2">
            <h2 className="text-[#202124] text-[14px] font-semibold mb-4 tracking-tight text-center px-4">
              Thank you for sharing your feedback with us!
            </h2>
            <button
              onClick={closeWidget}
              className="bg-brand-blue hover:bg-brand-hover text-white w-full py-2 rounded-md font-medium text-[14px] transition-colors mt-auto"
            >
              Close
            </button>
          </div>
        );
    }
  };

  if (!isAuthenticated || alreadySubmitted || checking) {
    return null;
  }

  return (
    <div className="hidden md:block absolute left-0 top-1/2 z-50 -translate-y-1/2 scale-75 sm:scale-90 xl:scale-100 origin-left">
      <div className="flex items-stretch">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative z-20 flex w-[30px] flex-col items-center justify-center rounded-r-md bg-brand-blue py-2 text-white cursor-pointer transition-colors shadow-[4px_0_15px_rgba(0,0,0,0.1)] hover:bg-brand-hover focus:outline-none sm:w-[36px] sm:py-3 xl:w-[42px] xl:py-4"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`w-4 h-4 mb-1 transition-transform duration-300 sm:w-5 sm:h-5 sm:mb-2 ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
          <span
            className="vertical-text mt-1 text-[11px] font-medium tracking-wide sm:text-[13px] xl:text-[15px]"
            style={{
              writingMode: "vertical-rl",
              textOrientation: "mixed",
              transform: "rotate(180deg)",
            }}
          >
            Feedback
          </span>
        </button>

        <div
          className={`relative z-10 -ml-[2px] flex items-stretch overflow-hidden rounded-r-lg bg-white shadow-xl transition-all duration-300 ease-in-out ${
            isOpen
              ? "w-[220px] opacity-100 sm:w-[280px] xl:w-[340px]"
              : "w-0 opacity-0"
          }`}
        >
          <div className="flex h-full w-[220px] min-w-[220px] flex-col px-3 py-2 sm:w-[280px] sm:min-w-[280px] sm:px-4 sm:py-2.5 xl:w-[340px] xl:min-w-[340px] xl:px-5 xl:py-3">
            {renderStep()}
          </div>
        </div>
      </div>
    </div>
  );
}
