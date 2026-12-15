"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Navigation, Loader2 } from "lucide-react";
import { Expert } from "@/data/experts";
import DynamicMap from "@/components/sections/map/DynamicMap";
import { BottomSheet } from "@/components/sections/map/BottomSheet";
import { calculateDistance } from "@/lib/locationUtils";

type LocationState = "idle" | "requesting" | "granted" | "denied";

export default function NearbyHelpPage() {
  const [locState, setLocState] = useState<LocationState>("idle");
  const [userLoc, setUserLoc] = useState<[number, number] | null>(null);
  const [activeExpert, setActiveExpert] = useState<Expert | null>(null);
  const [expertSheetDismissed, setExpertSheetDismissed] = useState(false);
  const [experts, setExperts] = useState<Expert[]>([]);
  const [expertsError, setExpertsError] = useState("");
  const [expertsLoaded, setExpertsLoaded] = useState(false);
  const [requestNumber, setRequestNumber] = useState(0);

  // Base location fallback (Lahore, Punjab)
  const FALLBACK_LOC: [number, number] = [31.5204, 74.3587];

  // Request browser geolocation
  const handleEnableLocation = () => {
    setLocState("requesting");

    if (!navigator.geolocation) {
      handleLocationError();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setExperts([]);
        setExpertsError("");
        setExpertsLoaded(false);
        setActiveExpert(null);
        setExpertSheetDismissed(false);
        setUserLoc([latitude, longitude]);
        setLocState("granted");
      },
      (error) => {
        console.warn("Location error:", error.message);
        handleLocationError();
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleLocationError = () => {
    // Fallback to Lahore
    setExperts([]);
    setExpertsError("");
    setExpertsLoaded(false);
    setActiveExpert(null);
    setExpertSheetDismissed(false);
    setUserLoc(FALLBACK_LOC);
    setLocState("denied");
  };

  useEffect(() => {
    if (!userLoc) return;
    let active = true;
    const params = new URLSearchParams({ lat: String(userLoc[0]), lng: String(userLoc[1]) });

    void fetch(`/api/experts?${params}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load nearby experts.");
        if (!Array.isArray(data.experts)) throw new Error("The experts API returned invalid data.");
        if (active) {
          setExperts(data.experts);
          setExpertsError("");
          setExpertsLoaded(true);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setExperts([]);
          setExpertsError(error instanceof Error ? error.message : "Unable to load nearby experts.");
          setExpertsLoaded(true);
        }
      });

    return () => { active = false; };
  }, [userLoc, requestNumber]);

  const dynamicExperts = experts;

  const nearestExpert = useMemo(() => {
    if (!userLoc || dynamicExperts.length === 0) return null;
    return dynamicExperts.reduce((nearest, expert) => (
      calculateDistance(userLoc[0], userLoc[1], expert.lat, expert.lng) <
      calculateDistance(userLoc[0], userLoc[1], nearest.lat, nearest.lng)
        ? expert
        : nearest
    ));
  }, [userLoc, dynamicExperts]);
  const displayedExpert = activeExpert ?? (expertSheetDismissed ? null : nearestExpert);
  const activeDistance = displayedExpert?.distance ?? null;


  // 1️⃣ PERMISSION EXPERIENCE UI (FIRST LOAD)
  if (locState === "idle" || locState === "requesting") {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Ambient Map Blur Background Effect */}
        <div className="absolute inset-0 bg-[url('https://maps.wikimedia.org/osm-intl/13/5766/3342.png')] bg-cover bg-center opacity-10 blur-xl pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-50 via-zinc-50/80 to-transparent pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 flex flex-col items-center text-center max-w-md w-full bg-white/70 backdrop-blur-3xl p-10 rounded-[3rem] shadow-2xl border border-zinc-200"
        >
          <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mb-6 shadow-inner border border-green-100">
            {locState === "requesting" ? (
              <Loader2 className="w-10 h-10 text-[#4CAF50] animate-spin" />
            ) : (
              <MapPin className="w-10 h-10 text-[#4CAF50] animate-bounce" />
            )}
          </div>

          <h1 className="text-3xl font-black text-foreground mb-3 tracking-tight">Find Experts Near Your Farm</h1>
          <p className="text-zinc-500 font-medium mb-10 text-lg leading-relaxed">
            Allow location access to instantly connect with trusted crop specialists and verified field officers in your immediate area.
          </p>

          <button
            onClick={handleEnableLocation}
            disabled={locState === "requesting"}
            className="w-full py-4 rounded-2xl bg-[#1B5E20] text-white font-black text-lg shadow-[0_8px_30px_rgba(27,94,32,0.3)] hover:bg-[#4CAF50] transition-colors flex items-center justify-center gap-3 disabled:opacity-70"
          >
            {locState === "requesting" ? "Locating..." : (
              <>
                Enable Location
                <Navigation className="w-5 h-5" />
              </>
            )}
          </button>

          <button
            onClick={handleLocationError}
            className="mt-6 text-sm font-bold text-zinc-400 hover:text-zinc-600 transition-colors uppercase tracking-widest"
          >
            Enter Location Manually
          </button>
        </motion.div>
      </div>
    );
  }

  // 2️⃣ CORE MAP EXPERIENCE
  return (
    <div className="fixed inset-0 pt-20 flex flex-col bg-zinc-50">

      {/* Map Container */}
      <div className="relative flex-1 w-full h-full pb-4 px-4 sm:px-6 z-0">
        <AnimatePresence>
          {userLoc && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1 }}
              className="w-full h-full"
            >
              <DynamicMap
                userLocation={userLoc}
                experts={dynamicExperts}
                activeExpert={displayedExpert}
                onSelectExpert={(expert) => {
                  setExpertSheetDismissed(false);
                  setActiveExpert(expert);
                }}
                isFallback={locState === "denied"}
              />
              {(!expertsLoaded || expertsError || dynamicExperts.length === 0) && (
                <div className="absolute top-4 right-4 z-[500] max-w-xs rounded-xl bg-white/95 p-4 shadow-lg">
                  {!expertsLoaded ? (
                    <p className="flex items-center gap-2 text-sm text-zinc-700"><Loader2 className="h-4 w-4 animate-spin" />Loading nearby experts…</p>
                  ) : expertsError ? (
                    <div role="alert" className="space-y-2 text-sm text-red-700">
                      <p>{expertsError}</p>
                      <button onClick={() => setRequestNumber((number) => number + 1)} className="font-bold underline">Try again</button>
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-700">No experts are currently listed. Please check back later.</p>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3️⃣ FIELD OFFICER INTERACTION BOTTOM SHEET */}
      <BottomSheet
        expert={displayedExpert}
        distanceKm={activeDistance}
        onClose={() => {
          setActiveExpert(null);
          setExpertSheetDismissed(true);
        }}
      />

    </div>
  );
}
