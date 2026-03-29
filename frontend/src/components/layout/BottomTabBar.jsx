import React, { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  LayoutDashboard,
  Heart,
  Siren,
  BellRing,
  User
} from "lucide-react";

const TABS = [
  { label: "Home",    icon: LayoutDashboard, page: "Dashboard",     stackKey: "tab_home" },
  { label: "Wellness",  icon: Heart,            page: "HealthSummary", stackKey: "tab_health" },
  { label: "SOS",     icon: Siren,            page: "EmergencyMode", stackKey: "tab_sos", emergency: true },
  { label: "Alerts",  icon: BellRing,         page: "ActionCenter",  stackKey: "tab_alerts" },
  { label: "Profile", icon: User,             page: "MedicalProfile", stackKey: "tab_profile" },
];

// Which tab root does the current path belong to?
function getActiveTab(pathname) {
  // Check saved stack positions first (deepest match wins)
  for (const tab of TABS) {
    const saved = sessionStorage.getItem(tab.stackKey);
    if (saved && pathname === saved) return tab.stackKey;
  }
  // Fall back to root page match
  for (const tab of TABS) {
    if (pathname === createPageUrl(tab.page)) return tab.stackKey;
  }
  return null;
}

export default function BottomTabBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTabKey = getActiveTab(location.pathname);

  // Persist current page into the active tab's stack
  useEffect(() => {
    if (activeTabKey) {
      sessionStorage.setItem(activeTabKey, location.pathname + location.search);
    }
  }, [location.pathname, location.search, activeTabKey]);

  const handleTabPress = (tab) => {
    const rootHref = createPageUrl(tab.page);
    const savedHref = sessionStorage.getItem(tab.stackKey);

    // If already on this tab's active page → navigate to root (reset stack)
    if (activeTabKey === tab.stackKey) {
      if (location.pathname !== rootHref) {
        sessionStorage.setItem(tab.stackKey, rootHref);
        navigate(rootHref);
      }
      return;
    }

    // Switch to tab: restore last position or go to root
    navigate(savedHref && savedHref !== rootHref ? savedHref : rootHref);
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex items-stretch"
      style={{
        background: "rgb(10, 14, 39)",
        borderTop: "1px solid rgba(212,175,55,0.25)",
        paddingBottom: "max(env(safe-area-inset-bottom, 0px), 8px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
        WebkitUserSelect: "none",
        userSelect: "none",
      }}
    >
      {TABS.map((tab) => {
        const isActive = activeTabKey === tab.stackKey;
        const Icon = tab.icon;

        if (tab.emergency) {
          return (
            <button
              key={tab.page}
              onClick={() => handleTabPress(tab)}
              className="flex-1 flex flex-col items-center justify-center py-2 relative"
              style={{ WebkitTapHighlightColor: "transparent", background: "transparent", border: "none" }}
            >
              <div
                className="flex items-center justify-center w-14 h-14 rounded-full mb-0.5"
                style={{
                  background: "rgb(220,38,38)",
                  boxShadow: "0 0 20px rgba(220,38,38,0.6)",
                  marginTop: "-28px",
                  border: "3px solid rgb(10,14,39)",
                }}
              >
                <Icon className="w-7 h-7" style={{ color: "white" }} />
              </div>
              <span className="text-[10px] font-semibold" style={{ color: "rgba(255,255,255,0.7)" }}>
                {tab.label}
              </span>
            </button>
          );
        }

        return (
          <button
            key={tab.page}
            onClick={() => handleTabPress(tab)}
            className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-opacity"
            style={{
              WebkitTapHighlightColor: "transparent",
              background: "transparent",
              border: "none",
              opacity: isActive ? 1 : 0.55,
            }}
          >
            <Icon
              className="w-6 h-6"
              style={{
                color: isActive ? "rgb(212,175,55)" : "white",
                filter: isActive ? "drop-shadow(0 0 6px rgba(212,175,55,0.7))" : "none",
                transition: "color 0.2s, filter 0.2s",
              }}
            />
            <span
              className="text-[10px] font-medium"
              style={{ color: isActive ? "rgb(212,175,55)" : "rgba(255,255,255,0.7)" }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}