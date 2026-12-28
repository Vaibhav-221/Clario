import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  FileCheck2,
  FileQuestion,
  GitBranch,
  Layers3,
  ListChecks,
  MessageCircleMore,
  MessageSquareText,
  PanelsTopLeft,
  Sparkles,
  Timer,
  Workflow,
} from "lucide-react";

export function HeroSection() {
  return (
    <section className="hero-grid relative overflow-hidden">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid min-h-[680px] max-w-[1320px] items-center gap-8 px-5 py-20 sm:px-8 lg:min-h-[740px] lg:grid-cols-[1.2fr_0.8fr] lg:py-24">
        <div className="relative z-10 max-w-[820px]">
          <p className="reveal-up mb-7 flex items-center gap-3 text-[10px] font-medium tracking-[0.18em] text-[#b9b9b3] sm:text-[11px]">
            <span className="size-1.5 rounded-full bg-[#F97316]" />
            AI-POWERED PROJECT PLANNING &amp; COLLABORATION
          </p>
          <h1 className="reveal-up delay-1 text-[clamp(3rem,5.8vw,5.5rem)] font-medium leading-[0.99] tracking-[-0.075em] text-[#F5F5F0]">
            <span className="block lg:whitespace-nowrap">From unclear ideas</span>
            <span className="block lg:whitespace-nowrap">
              to <span className="text-[#F97316]">clear execution.</span>
            </span>
          </h1>
          <p className="reveal-up delay-2 mt-7 max-w-[510px] text-[15px] leading-7 text-[#a3a3a3] sm:text-base sm:leading-8">
            Turn scattered client requirements into structured project plans.
            Align expectations, simplify collaboration, and move from the first
            conversation to successful delivery.
          </p>
          <div className="reveal-up delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/login" className="button-orange h-12 px-5 text-[13px]">
              Get started <ArrowRight className="size-4" />
            </Link>
            <a href="#about" className="button-outline h-12 px-5 text-[13px]">
              Explore Clario <ArrowDown className="size-3.5" />
            </a>
          </div>
          <div className="reveal-up delay-3 mt-10 flex items-center gap-3 text-[10px] tracking-wide text-[#858580]">
            <span className="flex -space-x-2">
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-[#111] bg-[#2a2926] text-[9px] text-[#e0dfda]">D</span>
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-[#111] bg-[#33302b] text-[9px] text-[#e0dfda]">C</span>
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-[#111] bg-[#242424] text-[9px] text-[#e0dfda]">✳</span>
            </span>
            <span>One clear plan. Both sides aligned.</span>
          </div>
        </div>

        <div className="hero-visual relative mx-auto flex h-[360px] w-full max-w-[560px] items-center justify-center sm:h-[460px] lg:h-[540px]">
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
          <div className="hero-sphere">
            <div className="sphere-core" />
            <div className="sphere-highlight" />
          </div>
          <div className="orbit-node orbit-node-one"><span /></div>
          <div className="orbit-node orbit-node-two"><span /></div>
          <div className="orbit-node orbit-node-three"><span /></div>
          <div className="visual-caption visual-caption-top">
            <span className="caption-line" />
            <span>SCATTERED INPUT</span>
          </div>
          <div className="visual-caption visual-caption-bottom">
            <span>STRUCTURED OUTCOME</span>
            <span className="caption-line" />
          </div>
          <div className="hero-chip hero-chip-left">
            <FileQuestion className="size-3.5 text-[#F97316]" />
            <span>Raw client brief</span>
          </div>
          <div className="hero-chip hero-chip-right">
            <CheckCircle2 className="size-3.5 text-[#F97316]" />
            <span>Clear project plan</span>
          </div>
        </div>
      </div>
      <a
        href="#about"
        aria-label="Scroll to learn about Clario"
        className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 text-[#777] transition hover:text-[#F97316] lg:block"
      >
        <ArrowDown className="size-4" />
      </a>
    </section>
  );
}

export function WelcomeSection() {
  return (
    <section id="about" className="landing-section border-t border-white/[0.07]">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
        <div>
          <p className="section-eyebrow">A BETTER BEGINNING</p>
          <h2 className="section-heading mt-4 max-w-[400px]">
            Welcome to a clearer way of building.
          </h2>
        </div>
        <div className="lg:pt-9">
          <p className="max-w-[680px] text-[17px] leading-8 text-[#b4b4ae] sm:text-[19px] sm:leading-9">
            Every great project begins with an idea. But turning that idea into
            something developers can build requires clarity, communication, and
            a shared understanding. Clario brings these pieces together in one
            workspace.
          </p>
          <div className="mt-8 flex items-center gap-3 text-[11px] tracking-wide text-[#82827d]">
            <span className="h-px w-10 bg-[#F97316]" />
            LESS GUESSWORK. MORE MOMENTUM.
          </div>
        </div>
      </div>
    </section>
  );
}

export function WhatSection() {
  const steps = [
    { number: "01", title: "Understand", icon: MessageSquareText },
    { number: "02", title: "Align", icon: ClipboardCheck },
    { number: "03", title: "Deliver", icon: CheckCircle2 },
  ];
  return (
    <section id="what" className="landing-section bg-[#171717]">
      <div className="mx-auto grid max-w-[1160px] gap-14 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[1fr_0.9fr] lg:items-center">
        <div>
          <p className="section-eyebrow">A SHARED WORKSPACE</p>
          <h2 className="section-heading mt-4 max-w-[600px]">
            What exactly is <span className="text-[#F97316]">Clario?</span>
          </h2>
          <p className="mt-6 max-w-[600px] text-sm leading-7 text-[#a3a3a3] sm:text-base sm:leading-8">
            Clario is an AI-powered project planning and client–developer
            collaboration platform that transforms vague project requests into
            structured requirements, reviewed proposals, actionable
            development plans, and transparent project progress.
          </p>
          <a
            href="#how"
            className="mt-7 inline-flex items-center gap-2 text-xs font-medium text-[#F5F5F0] transition hover:text-[#F97316]"
          >
            See how it works <ArrowRight className="size-3.5" />
          </a>
        </div>
        <div className="relative rounded-2xl border border-white/[0.08] bg-[#1c1c1c] p-6 sm:p-8">
          <div className="absolute left-[49px] top-[68px] bottom-[68px] hidden w-px bg-[#393632] sm:block" />
          <div className="space-y-5">
            {steps.map(({ number, title, icon: Icon }, index) => (
              <div key={number} className="relative flex items-center gap-4 rounded-xl border border-white/[0.06] bg-[#202020] p-4 sm:gap-5 sm:p-5">
                <span className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#4a3525] bg-[#2b2119] text-[#F97316]">
                  <Icon className="size-4" />
                </span>
                <div className="flex-1">
                  <p className="text-[9px] tracking-[0.13em] text-[#777772]">STAGE {number}</p>
                  <p className="mt-1 text-sm font-medium text-[#e9e9e3]">{title}</p>
                </div>
                {index < 2 ? (
                  <span className="text-[10px] text-[#686862]">NEXT</span>
                ) : (
                  <Check className="size-4 text-[#F97316]" />
                )}
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-5 text-[10px] text-[#858580]">
            <span>One connected project lifecycle</span>
            <Workflow className="size-4 text-[#F97316]" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProblemSection() {
  const problems = [
    "Clients struggle to communicate requirements clearly",
    "Developers inherit incomplete project descriptions",
    "Both sides make different assumptions",
    "Missing information leads to repeated revisions",
    "Scope, costs, and timelines become difficult to manage",
  ];
  const outcomes = [
    "One structured brief",
    "Open questions surfaced early",
    "A plan both sides can follow",
  ];
  return (
    <section className="landing-section border-y border-white/[0.07]">
      <div className="mx-auto max-w-[1160px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="max-w-[640px]">
          <p className="section-eyebrow">THE CLARITY GAP</p>
          <h2 className="section-heading mt-4">
            Good ideas deserve <span className="text-[#F97316]">better execution.</span>
          </h2>
          <p className="mt-5 text-sm leading-7 text-[#a3a3a3] sm:text-base">
            A promising idea can lose momentum when the details never quite
            line up. Clario gives both sides a better place to start.
          </p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
          <div className="rounded-2xl border border-white/[0.07] bg-[#171717] p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.1em] text-[#8a8a84]">
              <CircleHelp className="size-3.5" /> THE UNCLEAR REQUEST
            </div>
            <div className="mt-6 rounded-xl border border-white/[0.06] bg-[#1e1e1e] p-4 sm:p-5">
              <span className="text-[9px] tracking-wide text-[#73736d]">CLIENT MESSAGE</span>
              <p className="mt-3 text-sm leading-6 text-[#d1d1cb]">
                “We need something like a store, but modern. Maybe accounts and
                payments too. Can you share a timeline?”
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Scope unclear", "Open questions", "Hidden assumptions"].map((tag) => (
                  <span key={tag} className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[9px] text-[#8b8b85]">{tag}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center py-2 text-[#F97316] md:px-2">
            <ArrowRight className="hidden size-5 md:block" />
            <ArrowDown className="size-5 md:hidden" />
          </div>
          <div className="rounded-2xl border border-[#6b3b1f]/50 bg-[#1c1a18] p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.1em] text-[#F97316]">
              <ListChecks className="size-3.5" /> A SHARED PROJECT PLAN
            </div>
            <div className="mt-6 rounded-xl border border-[#493324] bg-[#211d19] p-4 sm:p-5">
              <span className="text-[9px] tracking-wide text-[#a7a19a]">AGREED PROJECT SCOPE</span>
              <ul className="mt-3 space-y-3">
                {outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-center gap-2.5 text-xs text-[#deddd7]">
                    <CheckCircle2 className="size-3.5 shrink-0 text-[#F97316]" />
                    {outcome}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center justify-between border-t border-[#42352b] pt-3 text-[9px] text-[#9b938b]">
                <span>Proposal · Plan · Progress</span>
                <span className="flex items-center gap-1 text-[#F97316]">Aligned <Check className="size-3" /></span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[10px] text-[#858580]">
          {problems.map((problem) => <span key={problem}>— {problem}</span>)}
        </div>
      </div>
    </section>
  );
}

const workflow = [
  { title: "Understand the Request", detail: "Gather the idea in the client's own words.", icon: MessageCircleMore },
  { title: "Analyse Requirements with AI", detail: "Shape a scattered brief into clear needs.", icon: Sparkles },
  { title: "Clarify Missing Information", detail: "Surface questions before work begins.", icon: FileQuestion },
  { title: "Create and Approve the Proposal", detail: "Agree on scope, cost, and expectations.", icon: FileCheck2 },
  { title: "Plan Development", detail: "Turn the agreement into phases and tasks.", icon: GitBranch },
  { title: "Track Progress and Collaborate", detail: "Keep decisions and delivery visible.", icon: PanelsTopLeft },
];

export function HowItWorksSection() {
  return (
    <section id="how" className="landing-section bg-[#171717]">
      <div className="mx-auto max-w-[1160px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[650px] text-center">
          <p className="section-eyebrow">FROM FIRST NOTE TO FINISH LINE</p>
          <h2 className="section-heading mt-4">A clearer path, step by step.</h2>
          <p className="mt-5 text-sm leading-7 text-[#a3a3a3] sm:text-base">
            Every conversation moves the project forward—not back to the beginning.
          </p>
        </div>
        <div className="relative mt-14 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflow.map(({ title, detail, icon: Icon }, index) => (
            <article key={title} className="workflow-card group relative rounded-xl border border-white/[0.08] bg-[#1c1c1c] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#6a4026] sm:p-6">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#242424] text-[#F97316] transition group-hover:border-[#67432b] group-hover:bg-[#2a211b]">
                  <Icon className="size-[17px]" />
                </span>
                <span className="text-[10px] tracking-[0.12em] text-[#73736d]">0{index + 1}</span>
              </div>
              <h3 className="mt-5 text-sm font-medium text-[#e9e9e3]">{title}</h3>
              <p className="mt-2 text-xs leading-5 text-[#969690]">{detail}</p>
              {index < workflow.length - 1 && (
                <ArrowUpRight className="absolute right-5 top-[72px] size-3.5 text-[#4f4f49] transition group-hover:text-[#F97316] lg:hidden" />
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const features = [
  { title: "AI Requirement Analyser", detail: "Find structure, gaps, and useful follow-up questions in client briefs.", icon: Sparkles },
  { title: "Client Requirement Collection", detail: "Collect project details in a guided, shared workspace.", icon: ClipboardCheck },
  { title: "Proposal & Approval", detail: "Present scope, costs, and timelines for client review.", icon: FileCheck2 },
  { title: "Developer Cost Calculator", detail: "Build a transparent estimate from the work involved.", icon: Timer },
  { title: "Phase-wise Project Planner", detail: "Break the agreed scope into milestones and tasks.", icon: Layers3 },
  { title: "Smart Dependency Mapping", detail: "Understand what needs to happen before the next step.", icon: GitBranch },
  { title: "Client Progress Dashboard", detail: "Give clients a clear view of what is moving forward.", icon: PanelsTopLeft },
  { title: "Feedback & Scope Changes", detail: "Keep decisions and requested changes in context.", icon: MessageSquareText },
  { title: "AI Coding Prompt Generator", detail: "Turn approved requirements into useful development prompts.", icon: Braces },
];

export function FeaturesSection() {
  return (
    <section id="features" className="landing-section border-t border-white/[0.07]">
      <div className="mx-auto max-w-[1160px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-[600px]">
            <p className="section-eyebrow">THE CLARIO TOOLKIT</p>
            <h2 className="section-heading mt-4">Everything between the idea and done.</h2>
          </div>
          <p className="max-w-[350px] text-xs leading-6 text-[#969690] sm:pb-1">
            One connected flow for the conversations, decisions, and plans
            that make good work possible.
          </p>
        </div>
        <div className="mt-11 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ title, detail, icon: Icon }, index) => (
            <article key={title} className="feature-card rounded-xl border border-white/[0.08] bg-[#171717] p-5 transition-colors hover:border-[#514033] hover:bg-[#1a1917] sm:p-6">
              <div className="flex items-center justify-between">
                <Icon className="size-[18px] text-[#F97316]" strokeWidth={1.7} />
                <span className="text-[9px] tabular-nums text-[#595953]">0{index + 1}</span>
              </div>
              <h3 className="mt-5 text-[13px] font-medium text-[#e9e9e3]">{title}</h3>
              <p className="mt-2 text-[11px] leading-5 text-[#969690]">{detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const technologies = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "Shadcn UI",
  "Google Gemini API",
  "Firebase Authentication",
  "Cloud Firestore",
  "Vercel",
];

export function TechnologySection() {
  return (
    <section id="technology" className="landing-section bg-[#171717]">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div>
          <p className="section-eyebrow">A MODERN FOUNDATION</p>
          <h2 className="section-heading mt-4 max-w-[460px]">
            Built on modern technology.
          </h2>
          <p className="mt-5 max-w-[460px] text-sm leading-7 text-[#a3a3a3]">
            A thoughtful stack for fast, dependable experiences—ready to grow
            with the teams that use it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 lg:justify-end">
          {technologies.map((technology) => (
            <span key={technology} className="rounded-full border border-white/[0.11] bg-[#202020] px-4 py-2.5 text-[11px] text-[#c4c4be] transition hover:border-[#704523] hover:text-[#F5F5F0]">
              {technology}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCtaSection() {
  return (
    <section className="landing-section relative overflow-hidden border-y border-[#50331f] bg-[#201a15]">
      <div className="cta-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-8 px-5 py-20 sm:px-8 sm:py-24 md:flex-row md:items-center">
        <div>
          <p className="section-eyebrow">MAKE THE NEXT STEP CLEAR</p>
          <h2 className="mt-4 max-w-[600px] text-3xl font-medium tracking-[-0.05em] text-[#F5F5F0] sm:text-[42px]">
            Bring clarity to your next project.
          </h2>
          <p className="mt-3 text-sm text-[#aaa9a3]">Start with an idea. Move forward with a plan.</p>
        </div>
        <Link href="/login" className="button-orange h-12 shrink-0 px-5 text-[12px]">
          Get started with Clario <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="bg-[#111]">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="clario-mark scale-[0.82]" aria-hidden="true"><span /><span /><span /></span>
            <span className="text-xs font-semibold tracking-[0.15em] text-[#F5F5F0]">CLARIO</span>
          </Link>
          <p className="mt-4 max-w-[340px] text-[11px] leading-5 text-[#858580]">
            Helping clients and developers turn early ideas into clear plans
            and better project outcomes.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 md:justify-end">
          {[["About", "#about"], ["How it works", "#how"], ["Features", "#features"], ["Log in", "/login"]].map(([label, href]) => (
            <a key={label} href={href} className="text-[11px] text-[#a3a3a3] transition hover:text-[#F97316]">{label}</a>
          ))}
        </nav>
      </div>
      <div className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-2 px-5 py-4 text-[9px] text-[#70706b] sm:px-8 sm:flex-row sm:items-center sm:justify-between">
          <span>© Clario. All rights reserved.</span>
          <span>Built for BuildX / HackTheFuture</span>
        </div>
      </div>
    </footer>
  );
}
