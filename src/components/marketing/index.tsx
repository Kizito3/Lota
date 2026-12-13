import FinalCta from "@/components/ui/FinalCta";
import Faq from "./Faq";
import Features from "./Features";
import Hero from "./Hero";
import HowItWorks from "./HowItWorks";
import Problems from "./Problems";

/** The home page: hero, problems, features, how it works, FAQ and a closing call to action. */
const HomePage = () => {
  return (
    <>
      <Hero />
      <Problems />
      <Features />
      <HowItWorks />
      <Faq />
      <FinalCta />
    </>
  );
};

export default HomePage;
