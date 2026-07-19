"use client";

import React, { useState, useEffect, useRef } from "react";
import Navbar from "@/components/layout/Navbar";
import { Mic, MicOff, AlertOctagon, ShieldCheck, Activity, BrainCircuit } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

// Make TypeScript happy for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function LiveProtectionPage() {
  const t = useTranslations("live-protection");
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<string>("");
  const [riskData, setRiskData] = useState<{ risk_level: string; risk_score: number; flags: string[]; escalated: boolean } | null>(null);
  const [sessionId, setSessionId] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  
  const recognitionRef = useRef<any>(null);

  // Init session
  useEffect(() => {
    setSessionId(Math.random().toString(36).substring(7));
  }, []);

  // Polling logic for transcript to evaluate risk
  useEffect(() => {
    if (!isListening || !transcript.trim()) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/live-protection/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript, session_id: sessionId })
        });
        const data = await res.json();
        setRiskData(data);
        
        if (data.escalated) {
          // Keep it running or stop on escalate? We let it keep running for dramatic effect
        }
      } catch (err) {
        console.error("Polling error", err);
      }
    }, 7000); // Check every 7 seconds

    return () => clearInterval(interval);
  }, [transcript, isListening, sessionId]);

  const initAudioVisualizer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioContext();
      analyserRef.current = audioCtxRef.current.createAnalyser();
      
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      
      analyserRef.current.fftSize = 256;
      drawWaveform();
    } catch (err) {
      console.error("Mic access denied", err);
      alert("Microphone access is required for live protection.");
    }
  };

  const drawWaveform = () => {
    if (!analyserRef.current || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      analyserRef.current!.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = dataArray[i];
        
        ctx.fillStyle = riskData?.escalated ? `rgb(${barHeight + 100}, 50, 50)` : `rgb(50, ${barHeight + 100}, 200)`;
        ctx.fillRect(x, canvas.height - barHeight / 2, barWidth, barHeight / 2);
        x += barWidth + 1;
      }
    };
    draw();
  };

  const startListening = async () => {
    setTranscript("");
    setRiskData(null);
    setSessionId(Math.random().toString(36).substring(7));
    
    // Web Audio Canvas
    await initAudioVisualizer();

    // Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser. Try Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Indian English to capture accents properly

    recognition.onresult = (event: any) => {
      let currentTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript + " ";
      }
      setTranscript(currentTranscript);
    };

    recognition.onerror = (event: any) => {
       console.error("Speech recognition error", event.error);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
    cancelAnimationFrame(rafRef.current);
    
    // clear canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    setIsListening(false);
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-28 pb-10 bg-bg-base flex flex-col items-center px-4">
        
        <div className="w-full max-w-4xl">
          
          <div className="mb-8 text-center space-y-4">
            <h1 className="text-4xl font-display font-bold text-white tracking-tight">{t("header.title")}</h1>
            <p className="text-text-secondary text-lg max-w-2xl mx-auto">
              {t("header.desc")}
            </p>
          </div>

          {/* Alert Banner / Escalation Moment */}
          <div className={cn(
            "w-full rounded-2xl border-2 overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] mb-8",
            riskData?.escalated 
              ? "bg-red-500/10 border-red-500/50 shadow-[0_0_50px_rgba(239,68,68,0.25)]" 
              : isListening ? "bg-trust-500/10 border-trust-500/50" : "bg-bg-elevated border-border"
          )}>
            
            <div className="p-6 md:p-8 flex flex-col md:flex-row items-center gap-8">
              
              {/* Mic / Core Monitor Control */}
              <div className="flex flex-col items-center gap-4 shrink-0">
                 <button
                   onClick={isListening ? stopListening : startListening}
                   className={cn(
                     "w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 hover:scale-105 active:scale-95 shadow-xl relative group z-20",
                     isListening 
                       ? riskData?.escalated ? "bg-red-500" : "bg-trust-500" 
                       : "bg-surface border border-border"
                   )}
                 >
                    {isListening && (
                      <div className="absolute inset-0 rounded-full animate-ping opacity-30 bg-current pointer-events-none" />
                    )}
                    
                    {isListening ? (
                       <MicOff className="w-10 h-10 text-white" />
                    ) : (
                       <Mic className="w-10 h-10 text-text-primary" />
                    )}
                 </button>
                 <span className={cn(
                   "text-sm font-bold tracking-widest uppercase",
                   isListening ? riskData?.escalated ? "text-red-400" : "text-trust-400" : "text-text-secondary"
                 )}>
                   {isListening ? t("controls.monitoring") : t("controls.start")}
                 </span>
              </div>

              <div className="flex-1 w-full space-y-4">
                
                {/* Dynamic Status Badges */}
                <div className="flex items-center gap-3">
                  {riskData?.escalated ? (
                    <div className="flex items-center gap-2 bg-red-500/20 text-red-400 px-4 py-1.5 rounded-full font-bold text-sm border border-red-500/30 animate-pulse">
                      <AlertOctagon className="w-4 h-4" />
                      {t("status.critical")}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-trust-500/20 text-trust-400 px-4 py-1.5 rounded-full font-bold text-sm border border-trust-500/30">
                      <ShieldCheck className="w-4 h-4" />
                      {isListening ? t("status.active") : t("status.awaiting")}
                    </div>
                  )}

                  {isListening && (
                    <div className="flex items-center gap-1.5 text-text-secondary text-xs font-mono ml-auto">
                       <Activity className="w-3.5 h-3.5" /> {t("status.polling")}
                    </div>
                  )}
                </div>

                {/* The Waveform Canvas */}
                <div className="w-full h-24 bg-black/40 rounded-xl overflow-hidden border border-white/5 relative">
                  {!isListening && (
                    <div className="absolute inset-0 flex items-center justify-center text-text-tertiary text-sm">
                      {t("canvas.press_mic")}
                    </div>
                  )}
                  <canvas ref={canvasRef} width="600" height="96" className="w-full h-full object-cover mix-blend-screen" />
                </div>

              </div>
            </div>

            {/* Escalation Warning Explainer */}
            {riskData?.escalated && (
               <div className="bg-red-500 px-6 py-4 flex items-center justify-between animate-in slide-in-from-top-4">
                 <div>
                   <h3 className="text-white font-bold text-lg leading-tight">{t("escalation.title")}</h3>
                   <p className="text-red-100 text-sm">{t("escalation.desc")}</p>
                 </div>
                 <div className="px-4 py-2 bg-black/30 rounded-lg text-white font-bold tracking-widest text-sm">
                   {t("escalation.action")}
                 </div>
               </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-6 w-full">
            
            {/* Live Transcript Log */}
            <div className="bg-bg-elevated border border-border rounded-xl p-6 h-[400px] flex flex-col">
              <div className="flex items-center gap-2 mb-4 text-text-secondary border-b border-border pb-3">
                <BrainCircuit className="w-5 h-5 text-trust-400" />
                <h3 className="font-semibold text-white">{t("transcript.title")}</h3>
              </div>
              <div className="flex-1 overflow-y-auto font-mono text-sm leading-relaxed text-text-primary whitespace-pre-wrap">
                {transcript || <span className="text-text-tertiary italic">{t("transcript.awaiting")}</span>}
              </div>
            </div>

            {/* Threat Assessment Panel */}
            <div className="bg-bg-elevated border border-border rounded-xl p-6 h-[400px] flex flex-col">
              <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                <h3 className="font-semibold text-white flex items-center gap-2">
                   {t("assessment.title")}
                </h3>
                <span className="text-2xl font-black font-display text-text-primary">
                  {riskData?.risk_score ?? 0}<span className="text-sm text-text-tertiary">/100</span>
                </span>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-4">
                {riskData?.flags && riskData.flags.length > 0 ? (
                  riskData.flags.map((flag, idx) => (
                    <div key={idx} className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-start gap-3">
                      <AlertOctagon className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <p className="text-sm text-red-200">{flag}</p>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex items-center justify-center flex-col gap-2 text-text-tertiary opacity-50">
                     <ShieldCheck className="w-12 h-12" />
                     <p className="text-sm">{t("assessment.no_threat")}</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

      </main>
    </>
  );
}
