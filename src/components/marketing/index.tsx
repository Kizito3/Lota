import Faq from "./Faq";
import Features from "./Features";
import FinalCta from "./FinalCta";
import Hero from "./Hero";
import HowItWorks from "./HowItWorks";
import Pricing from "./Pricing";
import Problems from "./Problems";

interface Props {
  plans: Plan[];
}

/** The home page: hero, problems, features, how it works, pricing, FAQ and a closing call to action. */
const HomePage = ({ plans }: Props) => {
  return (
    <>
      <Hero />
      <Problems />
      <Features />
      <HowItWorks />
      <Pricing plans={plans} />
      <Faq />
      <FinalCta />
    </>
  );
};

export default HomePage;
