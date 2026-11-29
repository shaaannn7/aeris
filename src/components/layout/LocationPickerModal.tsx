"use client";

import React, { useState, useEffect } from "react";
import { Search, MapPin, X, Check, Loader2, Compass } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAerisStore, INDIAN_CITY_PRESETS } from "@/lib/store/aeris-store";
import { LocationInfo } from "@/types/environment";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { getErrorMessage } from "@/lib/errors";

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LocationPickerModal({ isOpen, onClose }: LocationPickerModalProps) {
  const { location, setLocation } = useAerisStore();
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationInfo[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setSearchError("");

    try {
      const res = await fetch(`/api/v1/geocoding?name=${encodeURIComponent(query.trim())}`);
      if (!res.ok) throw new Error("Search request failed");
      const data = await res.json();
      setSearchResults(data.results || []);
      if (!data.results || data.results.length === 0) {
        setSearchError("No cities matched your search. Try another city or pick a preset below.");
      }
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Couldn't search cities right now"));
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelect = (loc: LocationInfo) => {
    setLocation(loc);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="station-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="atmosphere-card w-full max-w-lg rounded-3xl overflow-hidden flex flex-col max-h-[80dvh]"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-accent" aria-hidden="true" />
                <h2 id="station-modal-title" className="text-sm font-semibold text-foreground">
                  Choose your city
                </h2>
              </div>
              <button
                type="button"
                {...liquidPointerProps}
                onClick={onClose}
                aria-label="Close city picker"
                className="lg-btn lg-btn-icon w-10 h-10 rounded-full flex items-center justify-center text-foreground-secondary hover:text-foreground"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-5 border-b border-white/[0.07]">
              <form onSubmit={handleSearch} className="relative">
                <label htmlFor="station-search-input" className="sr-only">
                  Search any Indian or global city
                </label>
                <Search
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted"
                  aria-hidden="true"
                />
                <input
                  id="station-search-input"
                  name="city-search"
                  type="text"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search any city or neighborhood…"
                  className="w-full pl-10 pr-24 py-3 glass-input text-sm text-foreground placeholder:text-foreground-muted"
                />
                <button
                  type="submit"
                  {...liquidPointerProps}
                  disabled={isSearching || !query.trim()}
                  className="lg-btn lg-btn-prominent absolute right-1.5 top-1/2 -translate-y-1/2 px-4 min-h-[36px] rounded-full text-xs font-semibold disabled:opacity-50"
                >
                  {isSearching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-label="Searching" />
                  ) : (
                    <span>Find</span>
                  )}
                </button>
              </form>

              {searchError && (
                <p role="alert" className="mt-2.5 text-xs text-aeris-warning">
                  {searchError}
                </p>
              )}
            </div>

            {/* Results & City Presets */}
            <div className="p-5 overflow-y-auto overscroll-contain space-y-5">
              {searchResults.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-foreground-muted mb-2.5">
                    Search results
                  </div>
                  <div className="space-y-2">
                    {searchResults.map((item, idx) => (
                      <button
                        type="button"
                        {...liquidPointerProps}
                        key={`${item.name}-${idx}`}
                        onClick={() => handleSelect(item)}
                        className="lg-btn lg-btn-glass w-full text-left p-3.5 rounded-2xl flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MapPin className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-foreground truncate">
                              {item.name}
                            </div>
                            <div className="text-xs text-foreground-muted truncate">
                              {item.region ? `${item.region}, ` : ""}
                              {item.country}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-foreground-muted mb-2.5">
                  Popular Indian cities
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {INDIAN_CITY_PRESETS.map((city) => {
                    const isSelected = location.name.toLowerCase() === city.name.toLowerCase();
                    return (
                      <button
                        type="button"
                        {...liquidPointerProps}
                        key={city.name}
                        onClick={() => handleSelect(city)}
                        className={`lg-btn p-3.5 min-h-[54px] rounded-2xl text-left flex items-center justify-between ${
                          isSelected ? "lg-btn-glass border-accent/50" : "lg-btn-glass"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-foreground truncate">
                            {city.name}
                          </div>
                          <div className="text-xs text-foreground-muted truncate">
                            {city.region}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
