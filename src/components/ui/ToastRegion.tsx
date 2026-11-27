"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAerisStore } from "@/lib/store/aeris-store";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";

export function ToastRegion() {
  const { toast, dismissToast } = useAerisStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-[calc(84px+env(safe-area-inset-bottom,0px))] md:bottom-6 right-4 md:right-6 z-50 pointer-events-none flex justify-end max-w-sm w-full pl-8 md:pl-0"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className="pointer-events-auto w-full atmosphere-card rounded-2xl px-4 py-3 border border-white/[0.14] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.tone === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              ) : toast.tone === "error" ? (
                <AlertCircle className="w-4 h-4 text-aeris-danger shrink-0" aria-hidden="true" />
              ) : (
                <Info className="w-4 h-4 text-foreground-secondary shrink-0" aria-hidden="true" />
              )}
              <span className="text-xs font-medium text-foreground truncate">{toast.message}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  {...liquidPointerProps}
                  onClick={() => {
                    toast.onAction?.();
                    dismissToast();
                  }}
                  className="lg-btn lg-btn-glass text-xs font-semibold text-accent px-3 min-h-[34px] rounded-full"
                >
                  <span>{toast.actionLabel}</span>
                </button>
              )}
              <button
                type="button"
                {...liquidPointerProps}
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="lg-btn lg-btn-icon w-8 h-8 rounded-full flex items-center justify-center text-foreground-muted hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
