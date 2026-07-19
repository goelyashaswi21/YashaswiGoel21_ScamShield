"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import { Network, Search, AlertCircle, Shield, ArrowRight, Eye, Phone, MonitorSmartphone, Mail, MapPin, SearchCode } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ─── Types ──────────────────────────────────────────────────────────────────

interface GraphNode {
  id: string;
  label: string;
  type: string;
  risk_score: number;
  risk_level: string;
  centrality: number;
  degree: number;
  group_id: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

interface GraphLink {
  source: string;
  target: string;
  type: string;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  clusters_count: number;
  infrastructures_flagged: any[];
}

// ─── Icons Map ──────────────────────────────────────────────────────────────

const getIconForType = (type: string) => {
  switch (type) {
    case "case": return <Shield className="w-4 h-4" />;
    case "phone": return <Phone className="w-3.5 h-3.5" />;
    case "email": return <Mail className="w-3.5 h-3.5" />;
    case "device_fingerprint": return <MonitorSmartphone className="w-3.5 h-3.5" />;
    case "ip_address": return <MapPin className="w-3.5 h-3.5" />;
    case "serial_number": return <SearchCode className="w-3.5 h-3.5" />;
    default: return <AlertCircle className="w-3.5 h-3.5" />;
  }
};

const getColorForType = (type: string, risk_level: string) => {
  if (type === "case") {
    if (risk_level === "critical") return "#f87171"; // red
    if (risk_level === "high") return "#fb923c"; // orange
    if (risk_level === "medium") return "#facc15"; // yellow
    return "#4ade80"; // green
  }
  if (type === "phone") return "#3b82f6"; // blue
  if (type === "upi_id") return "#2dd4bf"; // teal
  if (type === "device_fingerprint") return "#c084fc"; // purple
  if (type === "serial_number") return "#a78bfa"; // violet
  return "#9ca3af"; // gray
};

const getRadiusForNode = (node: GraphNode) => {
  if (node.type === "case") return 14;
  return 8 + Math.min(node.degree * 2, 12); // scale infrastructural nodes up
};

// ─── Component ──────────────────────────────────────────────────────────────

export default function NetworkGraphPage() {
  const t = useTranslations("network");
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const canvasRef = useRef<SVGSVGElement>(null);
  const animationRef = useRef<number>(0);
  const nodesRef = useRef<GraphNode[]>([]);
  const linksRef = useRef<any[]>([]);

  // Simulation parameters
  const ALPHA_DECAY = 0.02;
  const LINK_DISTANCE = 80;
  const REPULSION = 600;
  const CENTER_FORCE = 0.05;

  const [alpha, setAlpha] = useState(1);
  const [nodesRender, setNodesRender] = useState<GraphNode[]>([]);

  useEffect(() => {
    fetchGraphData();
  }, []);

  const fetchGraphData = async () => {
    try {
      const res = await fetch(`${API_URL}/intelligence/graph`);
      if (!res.ok) throw new Error("Failed to load graph data");
      const json: GraphData = await res.json();
      
      // Initialize random positions
      const width = canvasRef.current?.clientWidth ?? 800;
      const height = canvasRef.current?.clientHeight ?? 600;

      json.nodes.forEach(n => {
        n.x = width / 2 + (Math.random() - 0.5) * 50;
        n.y = height / 2 + (Math.random() - 0.5) * 50;
        n.vx = 0;
        n.vy = 0;
      });

      // Map links to node objects for O(1) lookups during simulation
      const nodeMap = new Map<string, GraphNode>();
      json.nodes.forEach(n => nodeMap.set(n.id, n));
      
      const hydratedLinks = json.links.map(l => ({
        source: nodeMap.get(l.source),
        target: nodeMap.get(l.target)
      })).filter(l => l.source && l.target);

      nodesRef.current = json.nodes;
      linksRef.current = hydratedLinks;
      setData(json);
      setLoading(false);
      setAlpha(1);
      
      startSimulation();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const startSimulation = () => {
    const width = canvasRef.current?.clientWidth ?? 800;
    const height = canvasRef.current?.clientHeight ?? 600;
    let currentAlpha = 1;

    const tick = () => {
      if (currentAlpha < 0.001) {
        cancelAnimationFrame(animationRef.current);
        return;
      }

      currentAlpha *= (1 - ALPHA_DECAY);
      const nodes = nodesRef.current;
      const links = linksRef.current;

      // 1. Repulsion (Many-body)
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x! - nodes[j].x!;
          const dy = nodes[i].y! - nodes[j].y!;
          let distSq = dx * dx + dy * dy;
          if (distSq === 0) { distSq = 1; }
          const dist = Math.sqrt(distSq);
          
          let force = (REPULSION / distSq) * currentAlpha;
          // Apply bounds constraint force to keep inner structure readable
          if (dist > 300) force *= 0.1;

          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          nodes[i].vx! += fx;
          nodes[i].vy! += fy;
          nodes[j].vx! -= fx;
          nodes[j].vy! -= fy;
        }
      }

      // 2. Link Attraction
      for (const link of links) {
        const dx = link.target.x! - link.source.x!;
        const dy = link.target.y! - link.source.y!;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (dist - LINK_DISTANCE) * 0.05 * currentAlpha;
        
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        link.source.vx! += fx;
        link.source.vy! += fy;
        link.target.vx! -= fx;
        link.target.vy! -= fy;
      }

      // 3. Center Gravity
      for (const node of nodes) {
        const dx = (width / 2) - node.x!;
        const dy = (height / 2) - node.y!;
        node.vx! += dx * CENTER_FORCE * currentAlpha;
        node.vy! += dy * CENTER_FORCE * currentAlpha;
      }

      // 4. Update Positions & Damping
      for (const node of nodes) {
        node.vx! *= 0.8; // friction
        node.vy! *= 0.8;
        node.x! += node.vx!;
        node.y! += node.vy!;
      }

      setNodesRender([...nodes]); // force re-render trigger
      animationRef.current = requestAnimationFrame(tick);
    };

    tick();
  };

  useEffect(() => {
    return () => cancelAnimationFrame(animationRef.current);
  }, []);


  const filteredNodes = useMemo(() => {
    if (!searchQuery) return nodesRender;
    const q = searchQuery.toLowerCase();
    return nodesRender.filter(n => n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q));
  }, [nodesRender, searchQuery]);

  // Derived panel data
  const getPanelDetails = () => {
    if (!selectedNode || !data) return null;
    
    // If it's an identifier, find all cases connected to it
    if (selectedNode.type !== "case") {
      const connectedCaseIds = data.links
        .filter(l => l.source === selectedNode.id || l.target === selectedNode.id)
        .map(l => l.source === selectedNode.id ? l.target : l.source);
      
      const cases = data.nodes.filter(n => connectedCaseIds.includes(n.id) && n.type === "case");
      return { type: "identifier", cases };
    }

    // If it's a Case, find all identifiers connected to it
    const connectedIdentIds = data.links
      .filter(l => l.source === selectedNode.id || l.target === selectedNode.id)
      .map(l => l.source === selectedNode.id ? l.target : l.source);
      
    const identifiers = data.nodes.filter(n => connectedIdentIds.includes(n.id) && n.type !== "case");
    return { type: "case", identifiers };
  };

  return (
    <>
      <Navbar />
      <main className="h-screen pt-16 flex flex-col overflow-hidden bg-bg-main relative">
        <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
        
        {/* Header Ribbon */}
        <div className="relative z-10 px-6 py-4 flex items-center justify-between border-b border-border bg-bg-elevated/50 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-trust-500 to-accent-indigo flex items-center justify-center">
              <Network className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-body-md font-bold text-text-primary">{t("header.title")}</h1>
              <p className="text-[10px] text-text-tertiary font-mono">{t("header.subtitle")}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {data && (
              <div className="flex gap-4 mr-4 text-xs font-mono">
                <span className="text-text-secondary"><span className="text-trust-400 font-bold">{data.clusters_count}</span> {t("stats.clusters")}</span>
                <span className="text-text-secondary"><span className="text-risk-critical font-bold">{data.infrastructures_flagged.length}</span> {t("stats.flag_nodes")}</span>
              </div>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
              <input
                type="text"
                placeholder={t("search.placeholder")}
                className="pl-8 pr-3 py-1.5 text-xs bg-bg-main border border-border rounded-md text-text-primary focus:outline-none focus:border-trust-500"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-20 bg-bg-main/50">
              <div className="animate-spin w-8 h-8 rounded-full border-b-2 border-trust-500" />
            </div>
          )}
          
          {error && (
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <div className="p-4 bg-risk-critical/10 border border-risk-critical/30 rounded-xl max-w-sm text-center">
                <AlertCircle className="w-6 h-6 text-risk-critical mx-auto mb-2" />
                <p className="text-xs text-risk-critical">{error}</p>
              </div>
            </div>
          )}

          {/* SVG Canvas */}
          <div className="flex-1 relative cursor-move">
            <svg ref={canvasRef} className="w-full h-full absolute inset-0 z-10" viewBox={`0 0 ${canvasRef.current?.clientWidth ?? 800} ${canvasRef.current?.clientHeight ?? 600}`}>
              <g className="links">
                {linksRef.current?.map((link, i) => (
                  <line
                    key={`link-${i}`}
                    x1={link.source.x}
                    y1={link.source.y}
                    x2={link.target.x}
                    y2={link.target.y}
                    stroke="#ffffff"
                    strokeOpacity={0.08}
                    strokeWidth={1.5}
                  />
                ))}
              </g>
              <g className="nodes">
                {filteredNodes.map(node => {
                  const isSelected = selectedNode?.id === node.id;
                  const isMuted = selectedNode && !isSelected;
                  const radius = getRadiusForNode(node);
                  
                  return (
                    <g 
                      key={node.id} 
                      transform={`translate(${node.x || 0},${node.y || 0})`}
                      onClick={() => setSelectedNode(node)}
                      className={cn("cursor-pointer transition-opacity duration-300", isMuted ? "opacity-20" : "opacity-100")}
                    >
                      {/* Aura for high degree nodes */}
                      {node.degree > 1 && node.type !== "case" && (
                        <circle r={radius + 6} fill={getColorForType(node.type, node.risk_level)} fillOpacity={0.15} className="animate-pulse" />
                      )}
                      
                      <circle 
                        r={radius} 
                        fill={getColorForType(node.type, node.risk_level)} 
                        stroke={isSelected ? "#fff" : "transparent"}
                        strokeWidth={2}
                      />
                      
                      {/* Node Text */}
                      {node.type === "case" && radius >= 14 && (
                        <text y={4} textAnchor="middle" fill="#000" fontSize={8} fontWeight="bold" className="pointer-events-none">
                          <tspan alignmentBaseline="middle">{node.id.split('-')[1]}</tspan>
                        </text>
                      )}
                      
                      {/* Label tooltip on hover */}
                      <g className="opacity-0 hover:opacity-100 transition-opacity">
                        <rect x={15} y={-10} width={node.label.length * 6 + 20} height={20} rx={4} fill="#1a1a2e" stroke="#333" />
                        <text x={25} y={3} fill="#fff" fontSize={10} className="pointer-events-none">{node.label}</text>
                      </g>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Right Side Info Panel */}
          {selectedNode && (
            <div className="w-80 bg-bg-elevated border-l border-border h-full flex flex-col z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.5)]">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <h3 className="text-body-sm font-semibold text-text-primary capitalize">
                  {t("panel.details", { type: selectedNode.type.replace('_', ' ') })}
                </h3>
                <button 
                  onClick={() => setSelectedNode(null)}
                  className="text-text-tertiary hover:text-white"
                >
                  &times;
                </button>
              </div>

              <div className="p-5 flex-1 overflow-y-auto">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${getColorForType(selectedNode.type, selectedNode.risk_level)}20`, color: getColorForType(selectedNode.type, selectedNode.risk_level) }}>
                    {getIconForType(selectedNode.type)}
                  </div>
                  <div>
                    <div className="text-body-sm font-bold text-text-primary break-all">{selectedNode.label}</div>
                    <div className="text-[10px] text-text-tertiary font-mono">ID: {selectedNode.id}</div>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 bg-bg-main rounded-lg border border-border">
                      <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-1">{t("panel.risk_assessed")}</div>
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getColorForType("case", selectedNode.risk_level) }} />
                        <span className="text-xs text-white capitalize">{selectedNode.risk_level}</span>
                      </div>
                    </div>
                    <div className="p-3 bg-bg-main rounded-lg border border-border">
                      <div className="text-[10px] text-text-tertiary uppercase tracking-wider mb-1">{t("panel.connections")}</div>
                      <div className="text-xs text-white font-mono">{selectedNode.degree} {t("panel.edges")}</div>
                    </div>
                  </div>

                  {selectedNode.centrality > 0.1 && (
                    <div className="p-3 bg-risk-critical/10 border border-risk-critical/30 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertCircle className="w-3.5 h-3.5 text-risk-critical" />
                        <span className="text-xs font-semibold text-risk-critical">{t("panel.core_infrastructure")}</span>
                      </div>
                      <div className="text-[10px] text-risk-critical/80 leading-relaxed">
                        {t("panel.core_desc", { centrality: selectedNode.centrality.toFixed(3) })}
                      </div>
                    </div>
                  )}

                  <hr className="border-border my-2" />

                  {/* Connected Entities */}
                  <div>
                    <h4 className="text-[10px] text-text-tertiary uppercase tracking-wider mb-3">
                      {selectedNode.type === "case" ? t("panel.extracted_threats") : t("panel.involved_cases")}
                    </h4>
                    
                    <div className="space-y-2">
                      {getPanelDetails()?.type === "case" && getPanelDetails()?.identifiers?.map(ident => (
                        <div key={ident.id} onClick={() => setSelectedNode(ident)} className="p-2.5 rounded-md hover:bg-bg-main border border-transparent hover:border-border cursor-pointer flex items-center justify-between group transition-all">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span style={{ color: getColorForType(ident.type, ident.risk_level) }}>{getIconForType(ident.type)}</span>
                            <span className="text-xs text-text-secondary truncate">{ident.label}</span>
                          </div>
                          <ArrowRight className="w-3 h-3 text-text-tertiary opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      ))}

                      {getPanelDetails()?.type === "identifier" && getPanelDetails()?.cases?.map(c => (
                        <a key={c.id} href={`/dashboard`} className="p-2.5 rounded-md hover:bg-bg-main border border-transparent hover:border-border flex flex-col gap-1.5 group transition-all">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <Shield className="w-3.5 h-3.5" style={{ color: getColorForType("case", c.risk_level) }} />
                              <span className="text-xs font-semibold text-text-primary font-mono">{c.label}</span>
                            </div>
                            <Eye className="w-3.5 h-3.5 text-text-tertiary group-hover:text-trust-400" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
