"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Shield } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslations } from "next-intl";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";

export default function Navbar({ className }: { className?: string }) {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("common.nav");

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
      scrolled 
        ? "bg-[#0B1221]/90 backdrop-blur-lg border-b border-white/5 py-4 shadow-xl" 
        : "bg-transparent py-6"
    } ${className || ""}`}>
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between">
          
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-trust-500 to-trust-400 flex items-center justify-center shadow-[0_0_20px_rgba(45,130,220,0.4)] group-hover:shadow-[0_0_30px_rgba(45,130,220,0.6)] transition-all">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-white to-text-secondary bg-clip-text text-transparent">
                {t("app_name")}
              </span>
              <span className="block text-[10px] uppercase tracking-widest text-trust-500 font-semibold -mt-1">
                {t("subtitle")}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-6">
            
            {/* Law Enforcement Tools */}
            <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/10 hidden lg:flex">
              <span className="px-3 text-[10px] uppercase font-bold text-text-tertiary mr-2">{t("analysts_badge")}</span>
              <Link href="/dashboard" className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${pathname === '/dashboard' ? 'bg-trust-500/20 text-trust-400' : 'text-text-secondary hover:text-white'}`}>
                {t("command_center")}
              </Link>
              <Link href="/network" className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${pathname === '/network' ? 'bg-trust-500/20 text-trust-400' : 'text-text-secondary hover:text-white'}`}>
                {t("network_map")}
              </Link>
              <Link href="/hotspots" className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${pathname === '/hotspots' ? 'bg-trust-500/20 text-trust-400' : 'text-text-secondary hover:text-white'}`}>
                {t("hotspots")}
              </Link>
            </div>

            {/* divider */}
            <div className="w-px h-8 bg-border hidden lg:block" />

            {/* Citizen Tools */}
            <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/10 hidden md:flex">
              <span className="px-3 text-[10px] uppercase font-bold text-text-tertiary mr-2">{t("citizens_badge")}</span>
              <Link href="/citizen" className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${pathname === '/citizen' ? 'bg-[#00a884]/20 text-[#00a884]' : 'text-text-secondary hover:text-white'}`}>
                {t("whatsapp_shield")}
              </Link>
              <Link href="/verify-currency" className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${pathname === '/verify-currency' ? 'bg-purple-500/20 text-purple-400' : 'text-text-secondary hover:text-white'}`}>
                {t("currency_scanner")}
              </Link>
              <Link href="/live-protection" className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${pathname === '/live-protection' ? 'bg-red-500/20 text-red-400' : 'text-text-secondary hover:text-white'}`}>
                {t("live_protection")}
              </Link>
            </div>

            {/* Language Switcher */}
            <LanguageSwitcher />

            {/* CTA */}
            <Button variant="primary" size="sm" asChild className="hidden sm:flex">
              <Link href="/analyze">
                <Shield className="w-3.5 h-3.5" />
                {t("analyze_now")}
              </Link>
            </Button>

          </div>

        </div>
      </div>
    </nav>
  );
}
