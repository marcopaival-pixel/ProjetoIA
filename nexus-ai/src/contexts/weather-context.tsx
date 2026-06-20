"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { fetchWeather, WeatherData, WeatherCondition } from "@/lib/weather";

interface WeatherContextType {
  weather: WeatherData | null;
  loading: boolean;
  city: string;
  updateCity: (newCity: string) => Promise<void>;
  overrideCondition: WeatherCondition | null;
  setOverrideCondition: (condition: WeatherCondition | null) => void;
  refreshWeather: () => Promise<void>;
}

const WeatherContext = createContext<WeatherContextType | undefined>(undefined);

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [city, setCity] = useState("Brasília");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [overrideCondition, setOverrideConditionState] = useState<WeatherCondition | null>(null);

  const loadWeather = useCallback(async (targetCity: string) => {
    setLoading(true);
    try {
      const data = await fetchWeather(targetCity);
      setWeather(data);
    } catch (e) {
      console.error("Error loading weather", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshWeather = useCallback(async () => {
    await loadWeather(city);
  }, [city, loadWeather]);

  const updateCity = async (newCity: string) => {
    setCity(newCity);
    await loadWeather(newCity);
  };

  // Try to locate user on mount
  useEffect(() => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            // Se obtivermos coordenadas, podemos fazer um reverse geocode ou buscar pelo nome da cidade se tivermos API,
            // mas para simplificar, se obtivermos localização, podemos tentar obter a cidade via API pública de geocoding.
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
            if (res.ok) {
              const data = await res.json();
              const userCity = data.address.city || data.address.town || data.address.village;
              if (userCity) {
                setCity(userCity);
                loadWeather(userCity);
                return;
              }
            }
          } catch (e) {
            console.error("Reverse geocoding failed, fallback to default city", e);
          }
          loadWeather(city);
        },
        () => {
          // Fallback caso recuse geolocalização
          loadWeather(city);
        }
      );
    } else {
      loadWeather(city);
    }
  }, []);

  const setOverrideCondition = (condition: WeatherCondition | null) => {
    setOverrideConditionState(condition);
    if (weather) {
      setWeather({
        ...weather,
        condition: condition || weather.condition,
      });
    }
  };

  // If override condition changes, update current weather object to match that condition
  useEffect(() => {
    if (overrideCondition && weather) {
      setWeather((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          condition: overrideCondition,
        };
      });
    }
  }, [overrideCondition]);

  return (
    <WeatherContext.Provider
      value={{
        weather,
        loading,
        city,
        updateCity,
        overrideCondition,
        setOverrideCondition,
        refreshWeather,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
}

export function useWeather() {
  const context = useContext(WeatherContext);
  if (context === undefined) {
    throw new Error("useWeather must be used within a WeatherProvider");
  }
  return context;
}
