"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function LanguageSwitcher() {
  const t = useTranslations("language");
  const router = useRouter();
  const [showPrompt, setShowPrompt] = useState(false);
  const [currentLang, setCurrentLang] = useState("en");

  useEffect(() => {
    // Only run on client
    const hasChosen = localStorage.getItem("scamshield_lang_chosen");
    const lang = document.cookie.split("; ").find(row => row.startsWith("NEXT_LOCALE="))?.split("=")[1] || "en";
    setCurrentLang(lang);
    
    // We only show prompt if never chosen
    if (!hasChosen) {
      setShowPrompt(true);
    }
  }, []);

  const switchLang = (lang: string) => {
    localStorage.setItem("scamshield_lang_chosen", "true");
    document.cookie = `NEXT_LOCALE=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    setCurrentLang(lang);
    setShowPrompt(false);
    router.refresh();
  };

  return (
    <>
      {/* Permanent navbar switcher */}
      <div className="flex border border-white/10 rounded-full overflow-hidden p-0.5 bg-black/20">
        <button
          onClick={() => switchLang("en")}
          className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${
            currentLang === "en" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
          }`}
        >
          EN
        </button>
        <button
          onClick={() => switchLang("hi")}
          className={`px-3 py-1 text-xs font-medium font-devanagari rounded-full transition-all ${
            currentLang === "hi" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
          }`}
        >
          हि
        </button>
      </div>

      {/* Manual confirmation modal for first visit */}
      {showPrompt && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-sm border-trust-600/30 p-6 flex flex-col gap-4 animate-in slide-in-from-bottom-5 fade-in duration-300">
            <h3 className="text-lg font-semibold text-center mb-2">Select your language</h3>
            <Button variant="primary" onClick={() => switchLang("hi")} className="w-full font-devanagari text-base py-6">
              Hindi में जारी रखें?
            </Button>
            <Button variant="secondary" onClick={() => switchLang("en")} className="w-full text-base py-6">
              Continue in English
            </Button>
          </Card>
        </div>
      )}
    </>
  );
}
