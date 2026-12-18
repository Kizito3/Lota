export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  points?: string[];
}

interface Props {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  /** Where to write. The contact section is left out until one is configured. */
  contactEmail?: string;
}

/** A plain, readable legal page: used by the Terms and the Privacy Policy. */
const LegalDocument = ({ title, updated, intro, sections, contactEmail }: Props) => (
  <article className="mx-auto grid max-w-2xl gap-8 px-5 py-14 sm:px-8 sm:py-20">
    <header className="grid gap-3">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="text-sm text-muted-foreground">Last updated {updated}</p>
      <p>{intro}</p>
    </header>

    {sections.map((section) => (
      <section key={section.heading} className="grid gap-3">
        <h2 className="text-xl font-semibold">{section.heading}</h2>
        {section.paragraphs?.map((paragraph) => (
          <p key={paragraph} className="text-muted-foreground">
            {paragraph}
          </p>
        ))}
        {section.points ? (
          <ul className="grid list-disc gap-2 pl-5 text-muted-foreground">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </section>
    ))}

    {contactEmail ? (
      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Contact us</h2>
        <p className="text-muted-foreground">
          Questions or requests:{" "}
          <a href={`mailto:${contactEmail}`} className="font-medium text-primary underline underline-offset-4">
            {contactEmail}
          </a>
        </p>
      </section>
    ) : null}
  </article>
);

export default LegalDocument;
