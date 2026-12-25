export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  points?: string[];
}

export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 text-gray-800 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: {updated}</p>
      <p className="mt-6 leading-relaxed">{intro}</p>
      {sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="mb-3 text-xl font-bold text-gray-900">{section.heading}</h2>
          {section.paragraphs?.map((text) => (
            <p key={text} className="mb-3 leading-relaxed">{text}</p>
          ))}
          {section.points && (
            <ul className="list-disc space-y-2 pl-5 leading-relaxed">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
