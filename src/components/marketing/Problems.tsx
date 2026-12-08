import { BookOpen, PackageX, Wallet } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "./SectionHeading";

const PROBLEMS = [
  {
    icon: BookOpen,
    title: "The sales book never adds up",
    body: "Sales sit in notebooks, WhatsApp chats and POS slips. By month end nobody can say what the shop actually made.",
  },
  {
    icon: PackageX,
    title: "Stock disappears quietly",
    body: "You find out an item has run out when a customer asks for it, and you can't tell what went missing or when.",
  },
  {
    icon: Wallet,
    title: "Money owed is money forgotten",
    body: "“I'll pay you next week” adds up. Without a record of who owes what, debts are hard to chase and easy to lose.",
  },
];

const Problems = () => {
  return (
    <section aria-labelledby="problems-heading" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <SectionHeading
        id="problems-heading"
        eyebrow="Why NaijaBiz"
        title={
          <>
            Running a business is hard. <em className="italic text-primary">Bookkeeping</em>{" "}
            shouldn&apos;t be.
          </>
        }
        description="Most small businesses don't lose money on bad products. They lose it in the gaps between what was sold, what's on the shelf and what's still owed."
      />
      <ul className="mt-14 grid gap-4 md:grid-cols-3">
        {PROBLEMS.map(({ icon: Icon, title, body }, index) => (
          <Reveal key={title} as="li" delay={index * 0.1} className="rounded-3xl border bg-card p-6 sm:p-7">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-display text-2xl leading-tight">{title}</h3>
            <p className="mt-3 text-sm text-muted-foreground">{body}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
};

export default Problems;
