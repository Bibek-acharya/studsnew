"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, Globe, MapPin } from "lucide-react";
import ContactInfoRow from "@/app/find-college/[id]/components/ContactInfoRow";
import { entityPath } from "@/lib/seo/entityPath";

function getMapEmbedUrl(mapUrl?: string, address?: string): string {
  if (!mapUrl && !address) return "";
  if (!mapUrl) {
    return `https://www.google.com/maps?q=${encodeURIComponent(address || "")}&output=embed`;
  }
  if (mapUrl.includes("/maps/embed") || mapUrl.includes("output=embed")) {
    return mapUrl;
  }
  const iframeMatch = mapUrl.match(/src=["']([^"']+)["']/);
  if (iframeMatch) {
    return iframeMatch[1];
  }
  const coordMatch = mapUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return `https://www.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&output=embed`;
  }
  const queryMatch = mapUrl.match(/[?&]q=([^&]+)/);
  if (queryMatch) {
    return `https://www.google.com/maps?q=${queryMatch[1]}&output=embed`;
  }
  const gooGlMatch = mapUrl.match(/maps\.app\.goo\.gl|goo\.gl\/maps/);
  if (gooGlMatch) {
    return mapUrl;
  }
  return `https://www.google.com/maps?q=${encodeURIComponent(mapUrl)}&output=embed`;
}

interface UniversitySidebarProps {
  contactData: Record<string, any>;
  aboutData: Record<string, any>;
  sponsoredInsts: any[];
}

export default function UniversitySidebar({
  contactData,
  aboutData,
  sponsoredInsts,
}: UniversitySidebarProps) {
  const fullAddress = [contactData?.state, contactData?.district, contactData?.municipality].filter(Boolean).join(" / ");
  const displayAddress = fullAddress || contactData?.address || "";
  const hasAddress = !!displayAddress;
  const hasPhone = !!contactData?.phone;
  const hasEmail = !!contactData?.email;
  const hasWebsite = !!(contactData?.website || aboutData?.website);
  const hasSocial = !!(contactData?.social ||
    contactData?.facebook ||
    contactData?.twitter ||
    contactData?.instagram ||
    contactData?.youtube ||
    contactData?.linkedin);
  const hasMap = !!(contactData?.map_embed || contactData?.mapUrl || contactData?.address);
  const hasAny = hasAddress || hasPhone || hasEmail || hasWebsite || hasSocial || hasMap;

  if (!hasAny && sponsoredInsts.length === 0) return null;

  return (
    <div className="space-y-6 lg:col-span-1 lg:w-full lg:max-w-[400px] lg:ml-8 xl:ml-12">
      {hasAny && (
        <div className="w-full rounded-md border border-gray-100 bg-white p-5">
          <h3 className="mb-5 text-[18px] font-bold text-gray-900">
            Contact Information
          </h3>
          <div className="space-y-4">
            {hasAddress && (
              <ContactInfoRow
                icon="fa-solid fa-location-dot"
                title="Address"
                value={displayAddress}
                badge="bg-brand-blue/5 text-[#0000FF]"
              />
            )}
            {hasPhone && (
              <ContactInfoRow
                icon="fa-solid fa-phone"
                title="Phone"
                value={contactData?.phone as string}
                badge="bg-emerald-50 text-emerald-600"
              />
            )}
            {hasEmail && (
              <ContactInfoRow
                icon="fa-solid fa-envelope"
                title="Email"
                value={contactData?.email as string}
                badge="bg-red-50 text-red-500"
                link
                linkHref={`mailto:${contactData?.email || ""}`}
              />
            )}
            {hasWebsite && (
              <ContactInfoRow
                icon="fa-solid fa-globe"
                title="Website"
                value={(contactData?.website as string) || (aboutData?.website as string) || ""}
                badge="bg-purple-50 text-purple-600"
                link
                linkHref={(contactData?.website as string) || (aboutData?.website as string) || "#"}
              />
            )}
            {hasSocial && (
              <div className="w-full">
                <h3 className="text-[15px] font-bold text-gray-900">
                  Social Media
                </h3>
                <div className="mt-3 flex gap-5 text-[26px]">
                  {(contactData?.facebook as string) && (
                    <a
                      href={contactData.facebook as string}
                      className="text-[#1877F2] transition-transform hover:scale-110"
                      title="Facebook"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-brands fa-facebook"></i>
                    </a>
                  )}
                  {(contactData?.instagram as string) && (
                    <a
                      href={contactData.instagram as string}
                      className="text-[#E4405F] transition-transform hover:scale-110"
                      title="Instagram"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-brands fa-instagram"></i>
                    </a>
                  )}
                  {(contactData?.tiktok as string) && (
                    <a
                      href={contactData.tiktok as string}
                      className="text-black transition-transform hover:scale-110"
                      title="TikTok"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-brands fa-tiktok"></i>
                    </a>
                  )}
                  {(contactData?.youtube as string) && (
                    <a
                      href={contactData.youtube as string}
                      className="text-[#FF0000] transition-transform hover:scale-110"
                      title="YouTube"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-brands fa-youtube"></i>
                    </a>
                  )}
                  {(contactData?.linkedin as string) && (
                    <a
                      href={contactData.linkedin as string}
                      className="text-[#0A66C2] transition-transform hover:scale-110"
                      title="LinkedIn"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-brands fa-linkedin"></i>
                    </a>
                  )}
                </div>
              </div>
            )}
            {hasMap && (
              <div className="mt-8 h-40 w-full overflow-hidden rounded-md">
                <iframe
                  src={getMapEmbedUrl(contactData?.map_embed || contactData?.mapUrl as string, contactData?.address as string)}
                  width="100%"
                  height="100%"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="border-0 rounded-md"
                ></iframe>
              </div>
            )}
          </div>
        </div>
      )}

      {sponsoredInsts.length > 0 && (
        <aside aria-label="Sponsored College Directory">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-[20px] font-bold text-gray-900">Sponsored College Directory</h3>
            <span className="text-[11px] font-bold text-gray-400 tracking-wider">AD</span>
          </div>
          <div className="space-y-4">
            {sponsoredInsts.map((inst: any) => {
              const href = entityPath("/find-college", `inst_${inst.id}`, inst.institution_name);
              const programs: string[] = inst.programs || [];
              return (
                <div key={inst.id} className="relative bg-white border border-gray-200 rounded-[14px] p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
                  <div className="w-[60px] h-[60px] rounded-lg bg-white border border-gray-100 flex items-center justify-center shrink-0 p-1">
                    {inst.logo_url ? (
                      <Image src={inst.logo_url} alt={inst.institution_name} width={60} height={60} className="w-full h-full object-contain rounded" />
                    ) : (
                      <div className="w-full h-full bg-brand-blue rounded" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      {/* after: stretches this link over the whole card */}
                      <Link href={href} className="min-w-0 after:absolute after:inset-0">
                        <h4 className="text-[17px] font-bold text-gray-900 truncate" title={inst.institution_name}>{inst.institution_name}</h4>
                      </Link>
                      {inst.verified && <BadgeCheck className="h-4 w-4 shrink-0 fill-blue-500 text-white" />}
                    </div>
                    {inst.district && (
                      <div className="flex items-center gap-1.5 text-gray-500 text-[13px] mb-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{inst.district}</span>
                      </div>
                    )}
                    {programs.length > 0 && (
                      <p className="text-[13px] text-gray-600 mb-1.5 line-clamp-2">
                        {programs.slice(0, 2).join(", ")}
                        {programs.length > 2 && ` +${programs.length - 2} more`}
                      </p>
                    )}
                    {inst.website_url && (
                      <a
                        href={inst.website_url.startsWith("http") ? inst.website_url : `https://${inst.website_url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative z-10 flex w-fit max-w-full items-center gap-1 text-brand-blue text-[13px] font-medium hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{inst.website_url.replace(/^https?:\/\//, "")}</span>
                      </a>
                    )}
                    <span className="mt-1.5 flex items-center gap-1 text-[13px] font-semibold text-blue-600">
                      View Details <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      )}
    </div>
  );
}
