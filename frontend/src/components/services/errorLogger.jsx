/**
 * Centralised error logger — writes to AppErrorLog entity for Poohbah to study.
 */
import { base44 } from "@/api/base44Client";

export async function logError({ type = "global_error", error, componentStack = null, extra = {} }) {
  const errorId = `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const timestamp = new Date().toISOString();

  const message = error?.message || String(error) || "Unknown error";
  const stack   = error?.stack || null;

  // localStorage backup (survives DB failures)
  try {
    const existing = JSON.parse(localStorage.getItem("soro_error_log") || "[]");
    existing.push({ errorId, timestamp, type, message, url: window.location.href });
    localStorage.setItem("soro_error_log", JSON.stringify(existing.slice(-20)));
  } catch (_) {}

  // Write to AppErrorLog entity for Poohbah
  try {
    let userEmail = null;
    try { userEmail = (await base44.auth.me())?.email; } catch (_) {}

    await base44.entities.AppErrorLog.create({
      error_id:        errorId,
      error_type:      type,
      message:         message.substring(0, 2000),
      stack_trace:     stack?.substring(0, 3000) || null,
      component_stack: componentStack?.substring(0, 2000) || null,
      url:             window.location.href,
      user_agent:      navigator.userAgent,
      timestamp,
      user_email:      userEmail,
      session_context: {
        ...extra,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        online:   navigator.onLine,
      },
      poohbah_reviewed: false,
      recurrence_count: 1,
      resolved:         false,
    });
  } catch (dbErr) {
    console.error("[errorLogger] Failed to write AppErrorLog:", dbErr);
  }

  return errorId;
}