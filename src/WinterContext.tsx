import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Preferences } from "@capacitor/preferences";

const WINTER_KEY = "winter_mode";

interface WinterContextType {
  isWinter: boolean;
  setIsWinter: (value: boolean) => void;
}

const WinterContext = createContext<WinterContextType | undefined>(undefined);

export function WinterProvider({ children }: { children: ReactNode }) {
  const [isWinter, setIsWinter] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Загружаем при монтировании
  useEffect(() => {
    Preferences.get({ key: WINTER_KEY })
      .then((result) => {
        if (result.value !== null) {
          setIsWinter(result.value === "true");
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  // Сохраняем при изменении
  useEffect(() => {
    if (!loaded) return;
    Preferences.set({ key: WINTER_KEY, value: String(isWinter) }).catch(
      () => {},
    );
  }, [isWinter, loaded]);

  return (
    <WinterContext.Provider value={{ isWinter, setIsWinter }}>
      {children}
    </WinterContext.Provider>
  );
}

export function useWinter() {
  const context = useContext(WinterContext);
  if (!context) {
    throw new Error("useWinter must be used within a WinterProvider");
  }
  return context;
}
