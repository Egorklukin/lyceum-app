import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./auth";
import { useOffline } from "../OfflineContext";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const { isOffline } = useOffline();
  const location = useLocation();

  if (initializing) return null;

  // Если оффлайн и пользователь был авторизован (из кэша) — не редиректим
  // OfflineOverlay сам покажет заглушку
  if (!user && !isOffline) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
