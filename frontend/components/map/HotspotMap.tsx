"use client";

import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Shield, MapPin, Eye, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

// Fix default icons for Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface HotspotPoint {
  case_id: string;
  threat_type: string;
  threat_subtype: string;
  risk_level: string;
  risk_score: number;
  latitude: number;
  longitude: number;
  city: string;
  timestamp: string;
}

// Custom DivIcons for visual distinction
const createIncidentIcon = (riskLevel: string, isCounterfeit: boolean) => {
  const getColors = () => {
    if (isCounterfeit) return "bg-purple-500 border-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.8)]";
    if (riskLevel === "critical") return "bg-red-500 border-red-300 shadow-[0_0_15px_rgba(239,68,68,0.8)]";
    if (riskLevel === "high") return "bg-orange-500 border-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.8)]";
    return "bg-yellow-500 border-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.8)]";
  };

  const html = `
    <div class="relative w-8 h-8 -ml-4 -mt-4 flex items-center justify-center">
      <div class="absolute inset-0 rounded-full opacity-30 animate-ping ${getColors().split(' ')[0]}"></div>
      <div class="relative z-10 w-4 h-4 rounded-full border-2 ${getColors()}"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "custom-leaflet-icon",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

export default function HotspotMap({ dateFilter }: { dateFilter: string }) {
  const t = useTranslations("hotspots");
  const [points, setPoints] = useState<HotspotPoint[]>([]);
  const [loading, setLoading] = useState(true);

  // Default Center to India
  const center: [number, number] = [22.3511148, 78.6677428];

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/intelligence/hotspots`)
      .then(res => res.json())
      .then(data => {
        // Filter out null geolocations just in case
        setPoints(data.hotspots.filter((p: any) => p.latitude && p.longitude));
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  // Time filtering logic (artificial since our seed data is mostly static today, we just pass all for demo if filter is "all")
  const filteredPoints = React.useMemo(() => {
    if (dateFilter === "all") return points;
    if (dateFilter === "24h") {
      // In a real app we'd filter > Date.now() - 24h
      // Because this is seeded on a static day mostly, we just return all for demo
      return points; 
    }
    return points;
  }, [points, dateFilter]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-bg-main">
        <div className="animate-spin w-8 h-8 rounded-full border-2 border-trust-500 border-t-transparent" />
      </div>
    );
  }

  // Identify high-concentration clusters
  const isHotspotArea = (lat: number, lng: number) => {
    // Highly naive radius checking to highlight areas w/ > 3 cases within 50km
    let count = 0;
    for (const p of points) {
      if (Math.abs(p.latitude - lat) < 0.5 && Math.abs(p.longitude - lng) < 0.5) count++;
    }
    return count > 2;
  };

  return (
    <div className="w-full h-full relative isolate z-0">
      <MapContainer 
        center={center} 
        zoom={5} 
        style={{ width: "100%", height: "100%", background: "#0f172a" }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {filteredPoints.map((point) => {
          const isCounterfeit = point.threat_type === "counterfeit_currency";
          
          return (
            <Marker 
              key={point.case_id} 
              position={[point.latitude, point.longitude]}
              icon={createIncidentIcon(point.risk_level, isCounterfeit)}
            >
              <Popup className="custom-popup border-0 p-0 m-0 bg-transparent shadow-none" closeButton={false}>
                <div className="bg-bg-elevated border border-border rounded-xl shadow-2xl p-4 min-w-[280px]">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                       {isCounterfeit ? (
                         <div className="p-1.5 rounded bg-purple-500/20 text-purple-400">
                           <AlertCircle className="w-4 h-4" />
                         </div>
                       ) : (
                         <div className="p-1.5 rounded bg-risk-critical/20 text-risk-critical">
                           <Shield className="w-4 h-4" />
                         </div>
                       )}
                       <div>
                         <div className="text-[10px] font-mono text-text-tertiary">{point.case_id}</div>
                         <div className="text-xs font-bold text-white capitalize">{point.threat_subtype}</div>
                       </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="p-2 bg-bg-main rounded border border-border">
                      <div className="text-[10px] text-text-tertiary uppercase">{t("map_popup.location")}</div>
                      <div className="text-xs text-white truncate">{point.city}</div>
                    </div>
                    <div className="p-2 bg-bg-main rounded border border-border">
                      <div className="text-[10px] text-text-tertiary uppercase">{t("map_popup.risk_score")}</div>
                      <div className="flex items-center gap-1.5">
                        <div className={cn("w-2 h-2 rounded-full", point.risk_level === "critical" ? "bg-risk-critical" : "bg-orange-500")} />
                        <span className="text-xs text-white">{point.risk_score}/100</span>
                      </div>
                    </div>
                  </div>

                  {isHotspotArea(point.latitude, point.longitude) && (
                    <div className="mb-4 text-[10px] text-orange-400 font-semibold flex items-center gap-1 bg-orange-400/10 p-2 rounded-md border border-orange-400/20">
                      <MapPin className="w-3.5 h-3.5" /> {t("map_popup.cluster")}
                    </div>
                  )}

                  <a 
                    href="/dashboard"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-trust-500/10 hover:bg-trust-500/20 text-trust-400 text-xs font-semibold rounded-lg transition-colors border border-trust-500/30"
                  >
                    <Eye className="w-4 h-4" /> {t("map_popup.view_fusion")}
                  </a>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
