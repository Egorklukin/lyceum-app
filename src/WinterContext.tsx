import { createContext, useContext, useState, type ReactNode } from "react";

interface WinterContextType {
  isWinter: boolean;
  setIsWinter: (value: boolean) => void;
}

const WinterContext = createContext<WinterContextType | undefined>(undefined);

export function WinterProvider({ children }: { children: ReactNode }) {
  const [isWinter, setIsWinter] = useState(false);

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
