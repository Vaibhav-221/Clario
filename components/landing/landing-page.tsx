import { LandingNav } from "./landing-nav";
import {
  FeaturesSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  LandingFooter,
  ProblemSection,
  TechnologySection,
  WelcomeSection,
  WhatSection,
} from "./landing-sections";

export function LandingPage() {
  return (
    <div className="landing-theme">
      <LandingNav />
      <main>
        <HeroSection />
        <WelcomeSection />
        <WhatSection />
        <ProblemSection />
        <HowItWorksSection />
        <FeaturesSection />
        <TechnologySection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
