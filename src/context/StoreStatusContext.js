import React, { createContext, useContext, useEffect, useState } from "react";

const POLL_INTERVAL_MS = 30 * 1000;
const REQUEST_TIMEOUT_MS = 5000;

const initialStatus = {
  loading: true,
  isOpen: null,
  mode: "auto",
  expiresAt: null,
  updatedAt: null,
  source: null,
  nextOpenAt: null,
  closesAt: null,
  timezone: "America/Argentina/Buenos_Aires",
  error: null,
};

const StoreStatusContext = createContext({ status: initialStatus });

export function StoreStatusProvider({ children }) {
  const [status, setStatus] = useState(initialStatus);

  useEffect(() => {
    const apiUrl = String(process.env.GATSBY_API_URL || "")
      .trim()
      .replace(/\/+$/, "");
    if (!apiUrl) {
      setStatus({
        ...initialStatus,
        loading: false,
        error: "GATSBY_API_URL no configurada",
      });
      return undefined;
    }

    let cancelled = false;
    let activeController = null;
    let timeoutId = null;

    async function fetchStatus() {
      const controller = new AbortController();
      activeController = controller;
      timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const response = await fetch(`${apiUrl}/status`, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (cancelled) return;

        setStatus({
          loading: false,
          isOpen: typeof data.isOpen === "boolean" ? data.isOpen : null,
          mode: data.mode || "auto",
          expiresAt: data.expiresAt ?? null,
          updatedAt: data.updatedAt ?? null,
          source: data.source ?? null,
          nextOpenAt: data.nextOpenAt ?? null,
          closesAt: data.closesAt ?? null,
          timezone: data.timezone || initialStatus.timezone,
          error: null,
        });
      } catch (error) {
        if (cancelled) return;
        // Si ya teníamos un estado válido, se conserva el último conocido.
        setStatus((previous) => ({
          ...previous,
          loading: false,
          error: error.name === "AbortError" ? "timeout" : error.message,
        }));
      } finally {
        clearTimeout(timeoutId);
        if (activeController === controller) activeController = null;
      }
    }

    fetchStatus();
    const intervalId = setInterval(fetchStatus, POLL_INTERVAL_MS);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") fetchStatus();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      clearTimeout(timeoutId);
      if (activeController) activeController.abort();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <StoreStatusContext.Provider value={{ status }}>
      {children}
    </StoreStatusContext.Provider>
  );
}

export function useStoreStatus() {
  return useContext(StoreStatusContext);
}
