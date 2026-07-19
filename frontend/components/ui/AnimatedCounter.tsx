"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  duration?: number;
}

export function AnimatedCounter({ value, duration = 2 }: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          const start = Date.now();
          const end = start + duration * 1000;
          
          const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
          
          const tick = () => {
            const now = Date.now();
            const progress = Math.min((now - start) / (end - start), 1);
            const easedProgress = easeOut(progress);
            setCount(Math.round(easedProgress * value));
            if (progress < 1) requestAnimationFrame(tick);
          };
          
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value, duration, hasAnimated]);

  return <span ref={ref}>{count.toLocaleString("en-IN")}</span>;
}
