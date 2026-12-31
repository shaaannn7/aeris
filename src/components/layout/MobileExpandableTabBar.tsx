"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MORPH_SPRING } from "@/config/mobile-navigation";
import { useTabBarState } from "@/hooks/useTabBarState";
import { TabBar } from "./mobile-tab-bar/TabBar";
import { CityCard } from "./mobile-tab-bar/CityCard";
import { FamilyCard } from "./mobile-tab-bar/FamilyCard";
import { MoreGrid } from "./mobile-tab-bar/MoreGrid";

/** Responsive bottom dock with morphing expandable sheets for city telemetry, family status, and secondary sections. */
export function MobileExpandableTabBar({ onOpenCitySearch }: { onOpenCitySearch: () => void }) {
  const {
    pathname,
    prefersReducedMotion,
    location,
    setLocation,
    snapshot,
    aqiStandard,
    setAqiStandard,
    language,
    setLanguage,
    user,
    updateUserPreferences,
    totalSavedKgCO2e,
    t,
    activeSheet,
    setActiveSheet,
    containerRef,
    cityTriggerRef,
    moreTriggerRef,
    familyTriggerRef,
    closeSheet,
    openSheet,
    roundedAqi,
    aqiDetail,
    stdName,
    bestWindow,
    ventAdvice,
    userInitials,
    currentFamilyStatus,
    activeFlags,
    isMoreRouteActive,
    primaryTabs,
    handleDragEnd,
    isExpanded,
    dockHiddenForKeyboard,
  } = useTabBarState();

  return (
    <div
      className={`md:hidden fixed inset-0 z-40 pointer-events-none transition-[opacity,transform] duration-200 ${
        dockHiddenForKeyboard ? "opacity-0 translate-y-6" : "opacity-100 translate-y-0"
      }`}
      aria-hidden={dockHiddenForKeyboard || undefined}
      data-testid="mobile-expandable-dock-root"
      data-keyboard-hidden={dockHiddenForKeyboard ? "true" : "false"}
    >
      {/* Dim Backdrop on Expansion */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            key="mobile-dock-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.1 : 0.18 }}
            onClick={() => closeSheet(true)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px] pointer-events-auto"
            aria-hidden="true"
            data-testid="mobile-dock-backdrop"
          />
        )}
      </AnimatePresence>

      {/* Bottom Anchored Morphing Capsule (12px + safe-area-inset-bottom) */}
      <div
        className="fixed inset-x-0 flex justify-center px-1.5 sm:px-3"
        style={{ bottom: "calc(12px + env(safe-area-inset-bottom, 0px))" }}
      >
        <motion.div
          ref={containerRef}
          layout={!prefersReducedMotion}
          transition={prefersReducedMotion ? { duration: 0.14 } : MORPH_SPRING}
          drag={isExpanded && !prefersReducedMotion ? "y" : false}
          dragConstraints={{ top: 0, bottom: 160 }}
          dragElastic={{ top: 0.04, bottom: 0.42 }}
          onDragEnd={isExpanded ? handleDragEnd : undefined}
          role={isExpanded ? "dialog" : undefined}
          aria-modal={isExpanded ? "true" : undefined}
          aria-labelledby={
            activeSheet === "city"
              ? "mobile-city-card-title"
              : activeSheet === "family"
                ? "mobile-family-card-title"
                : activeSheet === "more"
                  ? "mobile-more-card-title"
                  : undefined
          }
          id={isExpanded ? `mobile-${activeSheet}-sheet` : "mobile-dock-bar"}
          style={{
            originY: 1,
            borderRadius: isExpanded ? 26 : 32,
          }}
          className={`aeris-mobile-dock overflow-hidden ${
            dockHiddenForKeyboard ? "pointer-events-none" : "pointer-events-auto"
          } ${
            isExpanded
              ? "w-[min(420px,calc(100vw-16px))] max-h-[78dvh] flex flex-col"
              : "w-[min(376px,calc(100vw-12px))] p-1"
          }`}
        >
          {!isExpanded ? (
            <TabBar
              pathname={pathname}
              locationName={location.name}
              stdName={stdName}
              roundedAqi={roundedAqi}
              aqiDetail={aqiDetail}
              userName={user.name}
              userInitials={userInitials}
              currentFamilyStatus={currentFamilyStatus}
              activeSheet={activeSheet}
              isMoreRouteActive={isMoreRouteActive}
              dockHiddenForKeyboard={dockHiddenForKeyboard}
              prefersReducedMotion={prefersReducedMotion}
              primaryTabs={primaryTabs}
              t={t}
              cityTriggerRef={cityTriggerRef}
              moreTriggerRef={moreTriggerRef}
              familyTriggerRef={familyTriggerRef}
              onOpenSheet={openSheet}
            />
          ) : (
            <motion.div
              key={`sheet-content-${activeSheet}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.16 }}
              className="flex flex-col overflow-y-auto overscroll-contain max-h-[78dvh]"
            >
              {/* Swipe Down Grabber Bar */}
              <div className="pt-2.5 pb-1 flex justify-center shrink-0 touch-none">
                <span className="w-10 h-1 rounded-full bg-white/25" aria-hidden="true" />
              </div>

              {activeSheet === "city" && (
                <CityCard
                  location={location}
                  snapshot={snapshot}
                  stdName={stdName}
                  roundedAqi={roundedAqi}
                  aqiDetail={aqiDetail}
                  aqiStandard={aqiStandard}
                  bestWindow={bestWindow}
                  ventAdvice={ventAdvice}
                  t={t}
                  onClose={() => closeSheet(true)}
                  onSetAqiStandard={setAqiStandard}
                  onSelectCity={setLocation}
                  onOpenCitySearch={() => {
                    setActiveSheet(null);
                    onOpenCitySearch();
                  }}
                />
              )}

              {activeSheet === "family" && (
                <FamilyCard
                  user={user}
                  userInitials={userInitials}
                  activeFlags={activeFlags}
                  currentFamilyStatus={currentFamilyStatus}
                  language={language}
                  onClose={() => closeSheet(true)}
                  onUpdateStatus={(status) => updateUserPreferences({ familyStatus: status })}
                  onSetLanguage={setLanguage}
                  onNavigateSettings={() => setActiveSheet(null)}
                />
              )}

              {activeSheet === "more" && (
                <MoreGrid
                  pathname={pathname}
                  totalSavedKgCO2e={totalSavedKgCO2e}
                  t={t}
                  onClose={() => closeSheet(true)}
                  onNavigateItem={() => setActiveSheet(null)}
                />
              )}
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
