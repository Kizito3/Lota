import Reveal from "@/components/ui/Reveal";
import FaqAccordion from "./FaqAccordion";
import { FAQ_ITEMS } from "./faq-items";
import SectionHeading from "./SectionHeading";

const Faq = () => {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <SectionHeading
          id="faq-heading"
          eyebrow="FAQ"
          align="left"
          title={
            <>
              Questions, <em className="italic text-primary">answered</em>
            </>
          }
          description="Can't find what you're looking for? Start the free trial and look around. Nothing is charged."
        />
        <Reveal delay={0.1}>
          <FaqAccordion items={FAQ_ITEMS} />
        </Reveal>
      </div>
    </section>
  );
};

export default Faq;
