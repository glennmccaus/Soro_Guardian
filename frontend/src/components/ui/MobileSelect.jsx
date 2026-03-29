import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Check, X } from "lucide-react";

/**
 * MobileSelect — on mobile (≤768px) opens as a bottom-sheet drawer;
 * on desktop falls back to a styled native <select>.
 *
 * Props:
 *   value        – current selected value
 *   onValueChange(value) – callback
 *   options      – [{ value, label }]
 *   placeholder  – placeholder text
 *   className    – extra classes for the trigger
 */
export default function MobileSelect({
  value,
  onValueChange,
  options = [],
  placeholder = "Select…",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const selected = options.find((o) => o.value === value);

  const handleSelect = (val) => {
    onValueChange(val);
    setOpen(false);
  };

  if (!isMobile) {
    // Desktop: native styled select
    return (
      <select
        value={value || ""}
        onChange={(e) => onValueChange(e.target.value)}
        className={`min-h-[44px] px-3 py-2 rounded-lg text-white cursor-pointer ${className}`}
        style={{
          background: "rgba(15,23,42,0.8)",
          border: "1px solid rgba(212,175,55,0.3)",
          minWidth: 140,
        }}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  }

  return (
    <>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center justify-between gap-2 min-h-[44px] px-4 py-2 rounded-lg text-white ${className}`}
        style={{
          background: "rgba(15,23,42,0.8)",
          border: "1px solid rgba(212,175,55,0.3)",
          minWidth: 140,
        }}
      >
        <span style={{ color: selected ? "white" : "rgba(255,255,255,0.5)" }}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 opacity-60 flex-shrink-0" />
      </button>

      {/* Bottom Sheet */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.55)",
                zIndex: 9998,
              }}
            />

            {/* Sheet */}
            <motion.div
              key="sheet"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              style={{
                position: "fixed",
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 9999,
                background: "rgb(15,23,42)",
                borderTop: "2px solid rgba(212,175,55,0.3)",
                borderRadius: "20px 20px 0 0",
                paddingBottom: "env(safe-area-inset-bottom, 16px)",
                maxHeight: "70vh",
                overflowY: "auto",
              }}
            >
              {/* Handle + header */}
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <div
                  style={{
                    width: 40,
                    height: 4,
                    borderRadius: 2,
                    background: "rgba(255,255,255,0.2)",
                    margin: "0 auto",
                    position: "absolute",
                    left: "50%",
                    transform: "translateX(-50%)",
                    top: 10,
                  }}
                />
                <span style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.85rem" }}>{placeholder}</span>
                <button
                  onClick={() => setOpen(false)}
                  style={{ padding: 8, minHeight: 44, minWidth: 44, display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <X className="w-5 h-5 text-white opacity-60" />
                </button>
              </div>

              {/* Options */}
              <div className="px-2 pb-4">
                {options.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => handleSelect(o.value)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      minHeight: 52,
                      padding: "0 16px",
                      borderRadius: 12,
                      marginBottom: 4,
                      background: o.value === value ? "rgba(212,175,55,0.15)" : "transparent",
                      border: o.value === value ? "1px solid rgba(212,175,55,0.4)" : "1px solid transparent",
                      color: "white",
                      textAlign: "left",
                      fontSize: "1rem",
                    }}
                  >
                    <span>{o.label}</span>
                    {o.value === value && <Check className="w-5 h-5" style={{ color: "rgb(212,175,55)" }} />}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}