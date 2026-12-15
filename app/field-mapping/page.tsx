"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trash2, 
  Save, 
  Navigation, 
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFieldState } from "./useFieldState";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

// Dynamically import MapView to avoid SSR issues with Leaflet
const MapView = dynamic(() => import("./MapView"), { 
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full"
      />
    </div>
  )
});

export default function FieldMappingPage() {
  const { 
    points, 
    addPoint, 
    clearPoints, 
    isDrawing, 
    setIsDrawing, 
    fieldData, 
    saveField,
    saveError
  } = useFieldState();

  const [mapCenter, setMapCenter] = useState<[number, number]>([31.5204, 74.3587]); // Default: Lahore
  const [isLocating, setIsLocating] = useState(false);

  // Handle GPS Auto-Location
  const handleGPS = () => {
    setIsLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMapCenter([pos.coords.latitude, pos.coords.longitude]);
          setIsLocating(false);
        },
        (err) => {
          console.warn("Geolocation error:", err);
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setMapCenter([pos.coords.latitude, pos.coords.longitude]),
      (err) => console.warn("Geolocation error:", err),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }, []);

  return (
    <div className="fixed inset-0 pt-20 bg-black overflow-hidden flex flex-col">
      {/* 🛰️ IMMERSIVE MAP LAYER */}
      <div className="flex-1 relative">
        <MapView 
          center={mapCenter}
          points={points}
          onAddPoint={addPoint}
          isDrawing={isDrawing}
        />

        {/* ── TOP HUD (STATUS) ── */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
          <motion.div 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="px-6 py-2 bg-black/60 backdrop-blur-xl border border-white/10 rounded-full flex items-center gap-4 shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-black text-white uppercase tracking-widest">System Active</span>
            </div>
            <div className="w-px h-4 bg-white/20" />
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
              {points.length} Coordinates Linked
            </span>
          </motion.div>
        </div>

        {/* ── LEFT CONTROLS (TOOLS) ── */}
        <div className="absolute top-6 left-6 z-[1000] flex flex-col gap-4">
          <motion.div 
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="p-2 bg-black/60 backdrop-blur-3xl border border-white/10 rounded-3xl flex flex-col gap-2 shadow-2xl"
          >
            <TooltipButton 
              icon={isLocating ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}><Navigation size={20} /></motion.div> : <Navigation size={20} />} 
              label={isLocating ? "Locating..." : "My Location"} 
              onClick={handleGPS}
              disabled={isLocating}
            />
            <TooltipButton 
              icon={isDrawing ? <CheckCircle2 size={20} className="text-white" /> : <Plus size={20} />} 
              label={isDrawing ? "Finish Drawing" : "Draw Boundary"} 
              active={isDrawing}
              onClick={() => setIsDrawing(!isDrawing)}
            />
            <TooltipButton 
              icon={<Trash2 size={20} />} 
              label="Clear Map" 
              onClick={clearPoints}
            />
            <div className="h-px w-full bg-white/10 mx-auto" />
            <TooltipButton 
              icon={<Save size={20} />} 
              label="Save Field" 
              onClick={saveField}
              disabled={points.length < 3}
            />
          </motion.div>
          {saveError && (
            <div role="alert" className="max-w-56 rounded-xl bg-black/80 p-3 text-xs text-red-200">
              {saveError}
              {saveError.toLowerCase().includes("sign in") && <> <Link href="/login" className="underline">Sign in</Link>.</>}
            </div>
          )}
        </div>

        {/* ── RIGHT PANEL (AI ANALYSIS) ── */}
        <AnimatePresence>
          {fieldData && (
            <motion.div
              initial={{ x: 400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 400, opacity: 0 }}
              className="absolute top-6 right-6 bottom-6 w-80 z-[1000] pointer-events-auto"
            >
              <div className="h-full bg-black/60 backdrop-blur-3xl border border-white/10 rounded-[40px] flex flex-col overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="p-8 border-b border-white/10">
                  <Badge className="mb-4 bg-green-500/20 text-green-400 border-green-500/30">Field saved</Badge>
                  <h2 className="text-2xl font-black text-white tracking-tighter uppercase">{fieldData.name}</h2>
                  <p className="text-[10px] text-zinc-400 font-bold tracking-[0.15em] mt-1">BOUNDARY DATA SAVED TO YOUR ACCOUNT</p>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide">
                  <div className="rounded-3xl bg-white/5 border border-white/10 p-5 space-y-4">
                    <h4 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Field measurements</h4>
                    <div className="flex justify-between"><span className="text-sm text-zinc-400">Area</span><span className="text-sm font-bold text-white">{fieldData.area.toFixed(2)} acres</span></div>
                    <div className="flex justify-between"><span className="text-sm text-zinc-400">Perimeter</span><span className="text-sm font-bold text-white">{(fieldData.perimeter / 1000).toFixed(2)} km</span></div>
                    <p className="text-xs leading-relaxed text-zinc-400">Crop-health, moisture, and satellite analysis are not connected in this project.</p>
                  </div>
                </div>

                <div className="p-8 bg-white/5 border-t border-white/10">
                  <Button onClick={() => window.print()} className="w-full h-14 rounded-2xl bg-green-600 hover:bg-green-500 text-white font-black uppercase tracking-widest text-xs">
                    Print Field Details
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── BOTTOM DRAWER (MOBILE ONLY) ── */}
        <div className="md:hidden absolute bottom-6 left-6 right-6 z-[1000]">
           {/* Mobile UI can be simplified version of analysis panel or tool selector */}
        </div>
      </div>
    </div>
  );
}
interface TooltipButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

function TooltipButton({ icon, label, onClick, active = false, disabled = false }: TooltipButtonProps) {
  return (
    <div className="relative group">
      <button
        onClick={onClick}
        disabled={disabled}
        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
          active 
          ? "bg-green-600 text-white shadow-[0_0_20px_rgba(76,175,80,0.4)]" 
          : "text-zinc-400 hover:bg-white/10 hover:text-white"
        } disabled:opacity-20`}
      >
        {icon}
      </button>
      <div className="absolute left-16 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[2000]">
        {label}
      </div>
    </div>
  );
}
