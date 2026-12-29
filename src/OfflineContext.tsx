import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface OfflineContextType {
  isOffline: boolean;
  checkConnection: () => Promise<boolean>;
}

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

export function OfflineProvider({ children }: { children: ReactNode }) {
  const [isOffline, setIsOffline] = useState(false);

  const checkConnection = async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/me", {
        method: "GET",
        cache: "no-store",
      });
      // 401 = токен умер, но сеть есть
      if (res.status === 401) {
        setIsOffline(false);
        return true;
      }
      // Любой другой ответ (200, 500) = сеть есть
      setIsOffline(false);
      return true;
    } catch {
      // Network error = оффлайн
      setIsOffline(true);
      return false;
    }
  };

  useEffect(() => {
    // Проверяем при монтировании
    checkConnection();

    const onOnline = () => checkConnection();
    const onOffline = () => setIsOffline(true);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return (
    <OfflineContext.Provider value={{ isOffline, checkConnection }}>
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error("useOffline must be used within OfflineProvider");
  return ctx;
}
