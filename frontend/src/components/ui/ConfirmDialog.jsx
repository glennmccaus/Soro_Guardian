import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Drop-in replacement for window.confirm/alert.
 * Usage:
 *   <ConfirmDialog
 *     open={open}
 *     onOpenChange={setOpen}
 *     title="Delete Medication?"
 *     description="This cannot be undone."
 *     confirmLabel="Delete"
 *     destructive
 *     onConfirm={handleDelete}
 *   />
 */
export default function ConfirmDialog({
  open,
  onOpenChange,
  title = "Are you sure?",
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        style={{
          background: "rgb(15,23,42)",
          border: "2px solid rgba(212,175,55,0.3)",
          borderRadius: 16,
          color: "white",
          maxWidth: "90vw",
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle style={{ color: destructive ? "rgb(248,113,113)" : "rgb(212,175,55)" }}>
            {title}
          </AlertDialogTitle>
          {description && (
            <AlertDialogDescription style={{ color: "rgba(255,255,255,0.75)", fontSize: "1rem", lineHeight: 1.6 }}>
              {description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "white",
              minHeight: 44,
            }}
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            style={{
              background: destructive ? "rgb(220,38,38)" : "rgb(37,99,235)",
              color: "white",
              minHeight: 44,
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}