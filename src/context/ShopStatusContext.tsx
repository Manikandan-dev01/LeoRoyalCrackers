import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { fetchShopStatus } from "../modules/products/services/productsApi";

interface ShopStatusContextType {
  isShopOpen: boolean | null;
  shopId: number | null;
  setShopOpenLocal: (open: boolean, id?: number | null) => void;
  refreshShopStatus: () => Promise<void>;
}

const ShopStatusContext = createContext<ShopStatusContextType>({
  isShopOpen: null,
  shopId: null,
  setShopOpenLocal: () => {},
  refreshShopStatus: async () => {},
});

const CHANNEL_NAME = "leo_shop_status_channel";
const STORAGE_SYNC_KEY = "leo_shop_status_sync";
const POLL_INTERVAL_MS = 5000;

export const ShopStatusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isShopOpen, setIsShopOpen] = useState<boolean | null>(null);
  const [shopId, setShopId] = useState<number | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const refreshShopStatus = useCallback(async () => {
    try {
      const data = await fetchShopStatus();
      if (data && data.length > 0) {
        const flag = Number(data[0].ShopFlag);
        const nextOpen = flag === 1;
        setShopId(data[0].id ?? null);
        setIsShopOpen((prev) => (prev === nextOpen ? prev : nextOpen));
      } else {
        setIsShopOpen((prev) => (prev === true ? prev : true));
      }
    } catch {
      // Keep current known status on transient network hiccups; default open if never loaded
      setIsShopOpen((prev) => (prev === null ? true : prev));
    }
  }, []);

  const setShopOpenLocal = useCallback((open: boolean, id?: number | null) => {
    setIsShopOpen(open);
    if (typeof id === "number") {
      setShopId(id);
    }

    const payload = { isOpen: open, shopId: id ?? null, ts: Date.now() };
    // Instant cross-tab sync via BroadcastChannel
    try {
      channelRef.current?.postMessage(payload);
    } catch {
      // Ignore if BroadcastChannel is unavailable
    }
    // Fallback cross-tab sync via localStorage event
    try {
      localStorage.setItem(STORAGE_SYNC_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    refreshShopStatus();

    // Cross-tab instant listener (BroadcastChannel)
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (event) => {
        const msg = event?.data;
        if (msg && typeof msg.isOpen === "boolean") {
          setIsShopOpen(msg.isOpen);
          if (typeof msg.shopId === "number") setShopId(msg.shopId);
        }
      };
    }

    // Fallback cross-tab listener (storage event)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_SYNC_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (typeof parsed?.isOpen === "boolean") {
            setIsShopOpen(parsed.isOpen);
            if (typeof parsed.shopId === "number") setShopId(parsed.shopId);
          }
        } catch {
          // Ignore malformed payloads
        }
      }
    };
    window.addEventListener("storage", onStorage);

    // Light periodic sync for separate devices/browsers
    const timer = setInterval(refreshShopStatus, POLL_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, [refreshShopStatus]);

  return (
    <ShopStatusContext.Provider
      value={{ isShopOpen, shopId, setShopOpenLocal, refreshShopStatus }}
    >
      {children}
    </ShopStatusContext.Provider>
  );
};

export const useShopStatus = () => useContext(ShopStatusContext);
