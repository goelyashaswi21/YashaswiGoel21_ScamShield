"use client";

import React, { useState, useRef, useEffect } from "react";
import Navbar from "@/components/layout/Navbar";
import { Send, ShieldCheck, User, CheckCheck, Loader2, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  risk_level?: string;
}

export default function CitizenChatPage() {
  const t = useTranslations("citizen");
  
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: "welcome-1",
    sender: "bot",
    text: t("welcome"),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }]);
  
  const [inputValue, setInputValue] = useState("");
  const [language, setLanguage] = useState<"en" | "hi" | "bn">("en");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: inputValue,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/citizen/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg.text, language })
      });
      
      const data = await response.json();
      
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: data.translated_response || t("errors.process"),
        risk_level: data.risk_level,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: t("errors.network"),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      <Navbar />
      <main className="h-screen pt-16 bg-bg-main flex items-center justify-center p-4">
        
        {/* Mobile Mock Container */}
        <div className="w-full max-w-sm h-full max-h-[800px] bg-[#0b141a] border border-border shadow-2xl rounded-3xl overflow-hidden flex flex-col relative">
          
          {/* WhatsApp Style Header */}
          <header className="bg-[#202c33] px-4 py-3 flex items-center justify-between border-b border-border/50 z-10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-trust-600 flex items-center justify-center shadow">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#202c33]" />
              </div>
              <div>
                <h1 className="text-white font-semibold text-[15px]">{t("header.title")}</h1>
                <p className="text-[11px] text-[#8696a0]">{t("header.subtitle")}</p>
              </div>
            </div>
            
            {/* Language Switcher */}
            <div className="relative group">
              <button className="p-2 text-[#8696a0] hover:text-white transition-colors flex items-center gap-1 bg-[#2a3942] rounded-full">
                <Globe className="w-4 h-4" />
                <span className="text-xs uppercase font-bold">{language}</span>
              </button>
              <div className="absolute right-0 top-full mt-2 w-32 bg-[#2a3942] border border-border rounded-xl shadow-lg overflow-hidden py-1 hidden group-hover:block z-50">
                <button onClick={() => setLanguage("en")} className={cn("w-full text-left px-4 py-2 text-sm text-white hover:bg-[#202c33]", language === "en" && "font-bold text-trust-400")}>English</button>
                <button onClick={() => setLanguage("hi")} className={cn("w-full text-left px-4 py-2 text-sm text-white hover:bg-[#202c33]", language === "hi" && "font-bold text-trust-400")}>हिन्दी</button>
                <button onClick={() => setLanguage("bn")} className={cn("w-full text-left px-4 py-2 text-sm text-white hover:bg-[#202c33]", language === "bn" && "font-bold text-trust-400")}>বাংলা</button>
              </div>
            </div>
          </header>

          {/* Chat Canvas */}
          <div 
            className="flex-1 overflow-y-auto p-4 space-y-4"
            style={{ backgroundImage: "var(--wa-bg)", backgroundSize: "cover" }}
          >
            {/* Native WhatsApp Background Mock via CSS gradient or just color */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
                backgroundImage: 'url("https://web.whatsapp.com/img/bg-chat-tile-dark_a4be512e7195b6b733d9110b408f075d.png")',
                backgroundRepeat: 'repeat',
            }} />

            {/* Tiny Encryption Notice */}
            <div className="flex justify-center mb-6 relative z-10">
              <div className="bg-[#182229] border border-trust-500/30 px-3 py-1.5 rounded-lg text-center shadow-sm">
                <p className="text-[10px] text-[#ffeecd] flex items-center justify-center gap-1.5 opacity-90">
                  <ShieldCheck className="w-3 h-3 text-trust-400" />
                  {t("chat.encryption_notice")}
                </p>
              </div>
            </div>

            {/* Messages */}
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex w-full relative z-10", msg.sender === "user" ? "justify-end" : "justify-start")}>
                <div 
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-[14.5px] leading-relaxed shadow-sm relative",
                    msg.sender === "user" 
                      ? "bg-[#005c4b] text-[#e9edef] rounded-tr-sm" 
                      : "bg-[#202c33] text-[#e9edef] rounded-tl-sm border border-border/50"
                  )}
                >
                  <p className="whitespace-pre-wrap word-break">{msg.text}</p>
                  
                  {/* Footer Row (Timestamp + Read Receipts) */}
                  <div className="flex items-center justify-end gap-1 mt-1 shrink-0 h-4">
                    <span className="text-[10px] text-[#8696a0] leading-none mb-[2px]">{msg.timestamp}</span>
                    {msg.sender === "user" && (
                      <CheckCheck className="w-[14px] h-[14px] text-[#53bdeb]" />
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {/* Typing indicator */}
            {isTyping && (
              <div className="flex justify-start relative z-10">
                <div className="bg-[#202c33] rounded-2xl px-4 py-3 rounded-tl-sm border border-border/50 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-[#8696a0] animate-spin" />
                  <span className="text-[13px] text-[#8696a0]">{t("chat.analyzing")}</span>
                </div>
              </div>
            )}
            
            {/* Scroll Anchor */}
            <div ref={bottomRef} className="h-2 w-full shrink-0" />
          </div>

          {/* Input Area */}
          <footer className="bg-[#202c33] px-3 py-3 border-t border-border/50 z-10 shrink-0 flex items-end gap-2">
            <div className="flex-1 bg-[#2a3942] rounded-2xl min-h-[44px] flex items-center px-4 overflow-hidden">
              <textarea 
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t("chat.placeholder")}
                className="w-full bg-transparent text-[#e9edef] text-[15px] placeholder:text-[#8696a0] resize-none outline-none max-h-24 py-3"
                rows={1}
                style={{ height: inputValue.split("\n").length * 24 + 16 }}
              />
            </div>
            <button 
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isTyping}
              className="w-[44px] h-[44px] shrink-0 rounded-full bg-[#00a884] disabled:bg-[#00a884]/50 flex items-center justify-center text-white transition-opacity hover:opacity-90"
            >
              <Send className="w-5 h-5 ml-1" />
            </button>
          </footer>
        </div>
      </main>
    </>
  );
}
