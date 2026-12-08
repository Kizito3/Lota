import Reveal from "@/components/ui/Reveal";
import SectionHeading from "./SectionHeading";

const STEPS = [
  {
    title: "Create your account",
    body: "Sign up with your email. You get 14 days of the Growth plan free, and no card is needed.",
  },
  {
    title: "Add your business and products",
    body: "Tell us your business name and add the products you sell, with their prices and how many you have.",
  },
  {
    title: "Start selling",
    body: "Record sales from your phone or laptop. Your stock, customer balances and reports update on their own.",
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="bg-secondary/50">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHeading
          id="how-heading"
          eyebrow="How it works"
          title={
            <>
              Up and running in <em className="italic text-primary">minutes</em>
            </>
          }
          description="No training, no installation. If you can use WhatsApp, you can use NaijaBiz."
        />
        <ol className="mt-14 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} as="li" delay={index * 0.12} className="rounded-3xl bg-card p-6 sm:p-8">
              <span aria-hidden="true" className="font-display text-6xl italic text-primary">
                {index + 1}.
              </span>
              <h3 className="mt-4 font-display text-2xl leading-tight">{step.title}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default HowItWorks;
