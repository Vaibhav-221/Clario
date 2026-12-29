"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";

const links = [
  { href: "#about", label: "About" },
  { href: "#what", label: "What is Clario?" },
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#technology", label: "Technology" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="landing-nav sticky top-0 z-50 border-b border-white/[0.07]">
      <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="Clario home" className="group flex items-center gap-3">
          <span className="clario-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>
            <span className="block text-[14px] font-semibold tracking-[0.16em] text-[#F5F5F0]">
              CLARIO
            </span>
            <span className="mt-0.5 block text-[9px] tracking-[0.13em] text-[#A3A3A3]">
              CLARITY BEFORE CREATION
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 rounded-full border border-white/[0.08] bg-white/[0.025] p-1.5 backdrop-blur-md lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 text-[11px] text-[#a3a3a3] transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F0]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-5 sm:flex">
          <Link
            href="/login"
            className="text-[12px] font-medium text-[#d4d4d0] transition-colors hover:text-white"
          >
            Log in
          </Link>
          <Link href="/login" className="button-orange h-10 px-4 text-[11px]">
            Get started <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex size-10 items-center justify-center rounded-lg border border-white/10 text-[#F5F5F0] transition hover:bg-white/5 sm:hidden"
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.07] bg-[#171717] px-5 py-4 sm:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-white/[0.06] py-3 text-sm text-[#c7c7c2] last:border-0"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-4">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-[#d4d4d0]"
            >
              Log in
            </Link>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="button-orange h-10 flex-1 text-xs"
            >
              Get started <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
