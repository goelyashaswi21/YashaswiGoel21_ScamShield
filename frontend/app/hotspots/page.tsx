"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import { MapPin, Filter, Activity, Clock } from "lucide-react";
import { useTranslations } from "next-intl";

// Disable SSR for mapping component since it relies on window
const MapWithNoSSR = dynamic(() => import("@/components/map/HotspotMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-bg-main">
      <div className="animate-spin w-8 h-8 rounded-full border-2 border-trust-500 border-t-transparent" />
    </div>
  )
});

export default function HotspotsPage() {
  const t = useTranslations("hotspots");
  const [dateFilter, setDateFilter] = useState("all");

  return (
    <>
      <Navbar />
      <style dangerouslySetInnerHTML={{__html: `
        .custom-popup .leaflet-popup-content-wrapper {
          background: transparent !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .custom-popup .leaflet-popup-tip-container {
          display: none !important;
        }
        .custom-popup .leaflet-popup-content {
          margin: 0 !important;
        }
        .custom-leaflet-icon {
          background: transparent;
          border: none;
        }
      `}} />
      <main className="h-screen pt-16 flex flex-col bg-bg-main relative">
        {/* Header Ribbon */}
        <div className="relative z-10 px-6 py-4 flex items-center justify-between border-b border-border bg-bg-elevated/50 backdrop-blur-md shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-body-md font-bold text-text-primary">{t("header.title")}</h1>
              <p className="text-[10px] text-text-tertiary font-mono flex items-center gap-1.5 mt-0.5">
                <Activity className="w-3 h-3 text-trust-500" /> {t("header.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-bg-main border border-border p-1 rounded-lg">
            <div className="pl-3 pr-2 flex items-center gap-1.5 text-[10px] uppercase font-mono text-text-tertiary border-r border-border">
              <Clock className="w-3.5 h-3.5" /> {t("filters.timeline")}
            </div>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => setDateFilter("24h")}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${dateFilter === "24h" ? "bg-bg-elevated text-white shadow-sm" : "text-text-secondary hover:text-white"}`}
              >
                {t("filters.24h")}
              </button>
              <button 
                onClick={() => setDateFilter("7d")}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${dateFilter === "7d" ? "bg-bg-elevated text-white shadow-sm" : "text-text-secondary hover:text-white"}`}
              >
                {t("filters.7d")}
              </button>
              <button 
                onClick={() => setDateFilter("all")}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${dateFilter === "all" ? "bg-bg-elevated text-white shadow-sm" : "text-text-secondary hover:text-white"}`}
              >
                {t("filters.all")}
              </button>
            </div>
          </div>
        </div>

        {/* Map Container */}
        <div className="flex-1 relative w-full isolate">
          <div className="absolute top-4 left-4 z-[400] flex flex-col gap-2">
            <div className="bg-bg-elevated/90 backdrop-blur border border-border p-3 rounded-xl shadow-lg w-56">
              <div className="flex items-center gap-2 mb-3 text-xs font-bold text-text-primary uppercase tracking-wider">
                <Filter className="w-3.5 h-3.5 text-trust-500" /> {t("legend.title")}
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500 border border-red-300 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                  <span className="text-xs text-text-secondary">{t("legend.critical")}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-orange-500 border border-orange-300 shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
                  <span className="text-xs text-text-secondary">{t("legend.high")}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-yellow-500 border border-yellow-300 shadow-[0_0_8px_rgba(234,179,8,0.5)]" />
                  <span className="text-xs text-text-secondary">{t("legend.medium")}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-purple-500 border border-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                  <span className="text-xs text-text-secondary">{t("legend.counterfeit")}</span>
                </div>
              </div>
            </div>
          </div>
          <MapWithNoSSR dateFilter={dateFilter} />
        </div>
      </main>
    </>
  );
}
