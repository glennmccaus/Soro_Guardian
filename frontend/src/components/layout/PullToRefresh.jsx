import React, { useState, useRef, useCallback } from "react";
import { RefreshCw } from "lucide-react";

const THRESHOLD = 72; // px of pull needed to trigger

export default function PullToRefresh({ children, onRefresh }) {
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const scrollRef = useRef(null);

  const handleTouchStart = useCallback((e) => {
    const el = scrollRef.current;
    if (el && el.scrollTop === 0) {
      startY.current = e.touches[0].clientY;
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (startY.current === null || refreshing) return;
    const el = scrollRef.current;
    if (el && el.scrollTop > 0) { startY.current = null; return; }
    const delta = e.touches[0].clientY - startY.current;
    if (delta > 0) {
      e.preventDefault();
      // Apply rubber-band dampening
      setPullY(Math.min(delta * 0.45, THRESHOLD * 1.2));
    }
  }, [refreshing]);

  const handleTouchEnd = useCallback(async () => {
    if (pullY >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPullY(THRESHOLD);
      if (onRefresh) await onRefresh();
      setRefreshing(false);
    }
    setPullY(0);
    startY.current = null;
  }, [pullY, refreshing, onRefresh]);

  const spinProgress = Math.min(pullY / THRESHOLD, 1);
  const showIndicator = pullY > 8 || refreshing;

  return (
    <div
      ref={scrollRef}
      className="flex-1 w-full relative soro-page-scroll"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
    >
      {/* Pull indicator */}
      <div
        className="absolute left-0 right-0 top-0 flex items-center justify-center pointer-events-none z-10 transition-all"
        style={{
          height: refreshing ? THRESHOLD : pullY,
          opacity: showIndicator ? 1 : 0,
          transition: refreshing ? "height 0.2s ease" : "opacity 0.1s",
        }}
      >
        <div
          className="flex items-center justify-center w-10 h-10 rounded-full"
          style={{
            background: "rgb(10,14,39)",
            border: "2px solid rgba(212,175,55,0.4)",
            boxShadow: "0 2px 12px rgba(0,0,0,0.4)",
          }}
        >
          <RefreshCw
            className="w-5 h-5"
            style={{
              color: "rgb(212,175,55)",
              transform: `rotate(${spinProgress * 360}deg)`,
              transition: refreshing ? "transform 0.6s linear" : "none",
              animation: refreshing ? "spin 0.7s linear infinite" : "none",
            }}
          />
        </div>
      </div>

      {/* Shift content down while pulling */}
      <div style={{ transform: `translateY(${refreshing ? THRESHOLD : pullY}px)`, transition: refreshing || pullY === 0 ? "transform 0.25s ease" : "none" }}>
        {children}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}