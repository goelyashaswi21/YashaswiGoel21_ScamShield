"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Upload,
  Camera,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  TrendingDown,
  RefreshCw,
  Clock,
  Eye,
  FileText
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface AnalysisResult {
  authenticity_verdict: "likely_genuine" | "likely_counterfeit" | "inconclusive_needs_manual_review";
  confidence: number;
  flagged_features: string[];
  disclaimer: string;
  case_id: string;
  serial_number?: string;
  risk_score: number;
}

export default function VerifyCurrencyPage() {
  const t = useTranslations("verify-currency");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stop camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Native HTML5 Webcam implementation
  const startCamera = async () => {
    setError(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setIsCameraActive(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setError("Unable to access camera. Please upload an image instead or grant permissions.");
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const capturedFile = new File([blob], "rs500_captured.jpg", { type: "image/jpeg" });
            setSelectedFile(capturedFile);
            setPreviewUrl(URL.createObjectURL(capturedFile));
            stopCamera();
          }
        }, "image/jpeg", 0.95);
      }
    }
  };

  // Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("image/")) {
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setError("Only image files are supported (JPG, PNG).");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResult(null);
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  // Submit scan to backend API
  const handleVerify = async () => {
    if (!selectedFile) return;

    setIsScanning(true);
    setError(null);
    setResult(null);

    // Dynamic loading text updates for live immersion feeling
    const stages = [
      "Uploading currency capture...",
      "Isolating Rs 500 note regions...",
      "Analyzing Mahatma Gandhi watermark alignment...",
      "Inspecting protective color-shift security thread...",
      "Scanning serial number panels...",
      "Extracting identifiers...",
      "Syncing with Intelligence Fusion Engine..."
    ];

    let currentStage = 0;
    setLoadingStep(stages[0]);
    const stageInterval = setInterval(() => {
      if (currentStage < stages.length - 1) {
        currentStage++;
        setLoadingStep(stages[currentStage]);
      }
    }, 1800);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch(`${API_URL}/analyze-currency`, {
        method: "POST",
        body: formData
      });

      clearInterval(stageInterval);

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Verification failed");
      }

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      clearInterval(stageInterval);
      setError(err.message || "Something went wrong during banknote analysis.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    stopCamera();
  };

  // UI styling helpers
  const getVerdictDetails = (verdict: string) => {
    switch (verdict) {
      case "likely_genuine":
        return {
          title: t("verdicts.genuine_title"),
          icon: CheckCircle2,
          color: "text-risk-low border-risk-low/30 bg-risk-low/10 shadow-glow-green-sm",
          desc: t("verdicts.genuine_desc"),
          ring: "border-risk-low/60 shadow-glow-green"
        };
      case "likely_counterfeit":
        return {
          title: t("verdicts.counterfeit_title"),
          icon: AlertTriangle,
          color: "text-risk-critical border-risk-critical/30 bg-risk-critical/10 shadow-glow-red-sm",
          desc: t("verdicts.counterfeit_desc"),
          ring: "border-risk-critical/60 shadow-glow-red"
        };
      case "inconclusive_needs_manual_review":
      default:
        return {
          title: t("verdicts.inconclusive_title"),
          icon: HelpCircle,
          color: "text-risk-medium border-risk-medium/30 bg-risk-medium/10 shadow-glow-amber-sm",
          desc: t("verdicts.inconclusive_desc"),
          ring: "border-risk-medium/60 shadow-glow-amber"
        };
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-16 px-4 md:px-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-trust-500 to-accent-indigo flex items-center justify-center shadow-glow-trust">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-heading-xl text-text-primary font-display">
                  {t("header.title")}
                </h1>
                <p className="text-body-sm text-text-secondary">
                  {t("header.subtitle")}
                </p>
              </div>
            </div>
          </div>

          {/* Scope Disclaimer Ribbon */}
          <div className="mb-6 p-4 rounded-xl border border-trust-500/20 bg-trust-500/5 text-xs text-text-secondary leading-relaxed">
            <span className="font-semibold text-trust-400">{t("disclaimer.badge")}</span> {t("disclaimer.text")}
          </div>

          <div className="grid md:grid-cols-5 gap-6">
            {/* Left Actions / Upload Container */}
            <div className="md:col-span-3 space-y-4">
              {!previewUrl && !isCameraActive && (
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="glass-elevated border-2 border-dashed border-border hover:border-trust-500/40 rounded-2xl p-10 text-center cursor-pointer transition-all h-80 flex flex-col items-center justify-center group"
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="w-16 h-16 rounded-full bg-bg-elevated flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-trust-400 animate-pulse" />
                  </div>
                  <h3 className="text-heading-sm text-text-primary mb-1">
                    {t("upload.title")}
                  </h3>
                  <p className="text-xs text-text-secondary max-w-xs mx-auto mb-4">
                    {t("upload.desc")}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-text-tertiary">
                    <span className="h-px w-8 bg-border" />
                    <span>{t("upload.or")}</span>
                    <span className="h-px w-8 bg-border" />
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startCamera();
                    }}
                    className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-elevated hover:bg-bg-elevated/80 border border-border text-xs text-text-primary transition-all pointer-events-auto"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {t("upload.launch_camera")}
                  </button>
                </div>
              )}

              {/* Camera Preview */}
              {isCameraActive && (
                <div className="glass-elevated border border-border rounded-2xl overflow-hidden relative h-80 flex flex-col justify-between bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="relative z-10 p-3 bg-gradient-to-b from-black/80 to-transparent flex justify-between items-center">
                    <span className="text-xs font-semibold text-white tracking-wider flex items-center gap-1.5 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-risk-critical" />
                      {t("upload.live_feed")}
                    </span>
                    <button
                      onClick={stopCamera}
                      className="text-xs text-text-secondary hover:text-white px-2 py-1 rounded bg-bg-elevated/80"
                    >
                      {t("upload.cancel")}
                    </button>
                  </div>
                  {/* Capture Button */}
                  <div className="relative z-10 p-4 bg-gradient-to-t from-black/80 to-transparent flex justify-center">
                    <button
                      onClick={capturePhoto}
                      className="w-14 h-14 rounded-full border-4 border-white bg-risk-critical flex items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer"
                      title="Capture Note"
                    />
                  </div>
                </div>
              )}

              {/* Photo Uploaded Preview / Scan Overlay */}
              {previewUrl && !isCameraActive && (
                <div
                  className={cn(
                    "glass-elevated border rounded-2xl p-4 relative overflow-hidden flex items-center justify-center bg-bg-elevated/20 transition-all",
                    result ? getVerdictDetails(result.authenticity_verdict).ring : "border-border",
                    isScanning ? "pointer-events-none" : ""
                  )}
                  style={{ minHeight: "260px" }}
                >
                  <img
                    src={previewUrl}
                    alt="Currency preview"
                    className="max-h-64 object-contain rounded-lg"
                  />

                  {/* Scanning Animation */}
                  {isScanning && (
                    <>
                      <div className="absolute inset-0 bg-transparent flex flex-col items-center justify-center z-10">
                        <div className="p-4 rounded-xl bg-black/80 border border-trust-500/40 text-center max-w-xs shadow-glow-trust">
                          <RefreshCw className="w-6 h-6 text-trust-400 animate-spin mx-auto mb-2" />
                          <p className="text-xs text-white font-medium">{loadingStep}</p>
                        </div>
                      </div>
                      <div className="absolute left-0 w-full h-1.5 bg-gradient-to-r from-trust-500 via-accent-teal to-trust-500 opacity-90 shadow-glow-trust animate-scan"
                        style={{
                          animation: "scan 2.2s infinite ease-in-out",
                          position: "absolute",
                          left: 0,
                          top: 0
                        }}
                      />
                    </>
                  )}
                </div>
              )}

              {/* Actions Footer */}
              {previewUrl && !isScanning && (
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleReset}
                    className="flex-1 px-4 py-2.5 rounded-lg border border-border bg-bg-elevated hover:bg-bg-elevated/80 text-text-primary text-xs font-semibold cursor-pointer transition-all"
                  >
                    {t("upload.clear")}
                  </button>
                  {!result && (
                    <button
                      onClick={handleVerify}
                      className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-trust-500 to-accent-teal text-white text-xs font-semibold shadow-glow-trust cursor-pointer hover:scale-[1.01] transition-all"
                    >
                      {t("upload.authenticate")}
                    </button>
                  )}
                </div>
              )}

              {error && (
                <div className="p-4 border border-risk-critical/30 bg-risk-critical/10 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-risk-critical flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-risk-critical leading-relaxed">{error}</p>
                </div>
              )}
            </div>

            {/* Right Verdict Display Panel */}
            <div className="md:col-span-2 space-y-4">
              <AnimatePresence mode="wait">
                {result ? (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={cn("glass-elevated border rounded-2xl p-5 border-t-4", 
                      result.authenticity_verdict === "likely_genuine" ? "border-t-risk-low" :
                      result.authenticity_verdict === "likely_counterfeit" ? "border-t-risk-critical" :
                      "border-t-risk-medium"
                    )}
                  >
                    {/* Verdict Title */}
                    {(() => {
                      const details = getVerdictDetails(result.authenticity_verdict);
                      const Icon = details.icon;
                      return (
                        <>
                          <div className={cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold mb-4 leading-none", details.color)}>
                            <Icon className="w-4 h-4" />
                            {details.title}
                          </div>
                          <p className="text-xs text-text-secondary leading-relaxed mb-4">
                            {details.desc}
                          </p>
                        </>
                      );
                    })()}

                    {/* Authenticity Index */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center text-[10px] text-text-tertiary uppercase tracking-wider mb-1">
                        <span>{t("results.confidence")}</span>
                        <span className="font-mono">{result.authenticity_verdict === "likely_genuine" ? (result.confidence * 100).toFixed(0) : (result.risk_score).toFixed(0)}%</span>
                      </div>
                      <div className="h-2 w-full bg-bg-elevated rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-800",
                            result.authenticity_verdict === "likely_genuine" ? "bg-risk-low" :
                            result.authenticity_verdict === "likely_counterfeit" ? "bg-risk-critical" :
                            "bg-risk-medium"
                          )}
                          style={{ width: `${result.authenticity_verdict === "likely_genuine" ? result.confidence * 100 : result.risk_score}%` }}
                        />
                      </div>
                    </div>

                    {/* Serial details */}
                    {result.serial_number && (
                      <div className="p-3 bg-bg-elevated/40 border border-border/50 rounded-xl mb-4">
                        <span className="text-[10px] text-text-tertiary uppercase tracking-wider block">{t("results.serial")}</span>
                        <span className="font-mono text-body-sm text-text-primary font-bold">{result.serial_number}</span>
                      </div>
                    )}

                    {/* Checked Features Trail */}
                    <div className="space-y-2 mb-4 pt-3 border-t border-border/50">
                      <span className="text-[10px] text-text-tertiary uppercase tracking-wider block">{t("results.visual_audit")}</span>
                      {result.flagged_features.map((feature, i) => (
                        <div key={i} className="flex gap-2 text-xs">
                          {feature.includes("Verified:") || feature.includes("likely_genuine") ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-risk-low mt-0.5 flex-shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-risk-critical mt-0.5 flex-shrink-0" />
                          )}
                          <span className="text-text-secondary leading-relaxed">{feature}</span>
                        </div>
                      ))}
                    </div>

                    {/* Command Center link */}
                    <a
                      href={`/dashboard`}
                      className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-trust-500/10 to-accent-teal/10 hover:from-trust-500/20 hover:to-accent-teal/20 border border-trust-500/30 text-xs text-trust-400 font-semibold transition-all group"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-trust-400" />
                        <span>Registered Case {result.case_id}</span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>

                    <p className="text-[9px] text-text-tertiary italic leading-relaxed mt-4 pt-2 border-t border-border/30">
                      ⓘ {result.disclaimer}
                    </p>
                  </motion.div>
                ) : (
                  <div className="glass-elevated border border-border rounded-2xl p-6 text-center h-80 flex flex-col items-center justify-center">
                    <Shield className="w-10 h-10 text-text-tertiary mb-3 animate-pulse" />
                    <h4 className="text-body-sm font-semibold text-text-primary mb-1">
                      {t("empty_state.title")}
                    </h4>
                    <p className="text-xs text-text-secondary max-w-xs leading-relaxed">
                      {t("empty_state.desc")}
                    </p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      <style jsx global>{`
        @keyframes scan {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
      `}</style>
    </>
  );
}
