"use client";

import { useState, useCallback } from 'react';
import { Coordinate, FieldData } from './field.types';

export const useFieldState = () => {
  const [points, setPoints] = useState<Coordinate[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [fieldData, setFieldData] = useState<FieldData | null>(null);

  const addPoint = useCallback((point: Coordinate) => {
    setPoints((prev) => [...prev, point]);
  }, []);

  const clearPoints = useCallback(() => {
    setPoints([]);
    setFieldData(null);
  }, []);

  const calculateArea = useCallback((coords: Coordinate[]) => {
    if (coords.length < 3) return 0;
    
    const meanLatitude = coords.reduce((sum, point) => sum + point.lat, 0) / coords.length;
    const metersPerDegree = Math.PI * 6371000 / 180;
    const projected = coords.map((point) => ({
      x: point.lng * metersPerDegree * Math.cos(meanLatitude * Math.PI / 180),
      y: point.lat * metersPerDegree,
    }));
    let area = 0;
    for (let i = 0; i < coords.length; i++) {
      const j = (i + 1) % coords.length;
      area += projected[i].x * projected[j].y;
      area -= projected[j].x * projected[i].y;
    }
    area = Math.abs(area) / 2;
    return area / 4046.8564224;
  }, []);

  const calculatePerimeter = useCallback((coords: Coordinate[]) => {
    if (coords.length < 2) return 0;
    let perimeter = 0;
    for (let i = 0; i < coords.length; i++) {
      const j = (i + 1) % coords.length;
      const dLat = (coords[j].lat - coords[i].lat) * Math.PI / 180;
      const dLng = (coords[j].lng - coords[i].lng) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(coords[i].lat * Math.PI / 180) * Math.cos(coords[j].lat * Math.PI / 180) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      perimeter += 6371000 * c; // Earth radius in meters
    }
    return perimeter;
  }, []);

  const [saveError, setSaveError] = useState("");

  const saveField = useCallback(async () => {
    if (points.length < 3) return;
    const name = window.prompt("Name this field", `Field ${new Date().toLocaleDateString()}`)?.trim();
    if (!name) return;

    const area = calculateArea(points);
    const perimeter = calculatePerimeter(points);
    setSaveError("");
    try {
      const response = await fetch("/api/fields", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, boundary: points, area, perimeter }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save this field.");
      const saved = result.field;
      const newField: FieldData = {
      id: saved.id,
      name: saved.name,
      boundary: points,
      area: Number(saved.area_acres),
      perimeter: Number(saved.perimeter_meters),
      status: 'saved',
      };
      setFieldData(newField);
      setIsDrawing(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Unable to save this field.");
    }
  }, [points, calculateArea, calculatePerimeter]);

  return {
    points,
    setPoints,
    addPoint,
    clearPoints,
    isDrawing,
    setIsDrawing,
    fieldData,
    saveField,
    saveError
  };
};
