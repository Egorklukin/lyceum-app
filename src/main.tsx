import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route, Navigate } from "react-router";
import "@vkontakte/vkui/dist/vkui.css";
import "./main.css";
import App from "./App.tsx";
import { AdaptivityProvider, AppRoot, ConfigProvider } from "@vkontakte/vkui";
import { AuthProvider } from "./utils/auth.tsx";
import { ProtectedRoute } from "./utils/ProtectedRoute.tsx";
import { AuthForm } from "./components/AuthForm.tsx";
import { WinterProvider } from "./WinterContext.tsx";
import { Snowfall } from "./components/Snowfall.tsx";
import { OfflineProvider } from "./OfflineContext.tsx";
import { OfflineOverlay } from "./OfflineOverlay.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConfigProvider>
      <AdaptivityProvider>
        <AppRoot>
          <HashRouter>
            <AuthProvider>
              <WinterProvider>
                <OfflineProvider>
                  <OfflineOverlay />
                  <Snowfall />
                  <Routes>
                    {/* публичный маршрут — виден без авторизации */}
                    <Route path="/login" element={<AuthForm />} />
                    {/* защита вешается на все остальные пути */}

                    <Route
                      path="*"
                      element={
                        <ProtectedRoute>
                          <Routes>
                            <Route path="/schedule" element={<App />} />
                            <Route path="/news" element={<App />} />
                            <Route path="/news/detail" element={<App />} />
                            <Route path="/profile" element={<App />} />
                            <Route
                              path="/"
                              element={<Navigate to="/schedule" replace />}
                            />
                          </Routes>
                        </ProtectedRoute>
                      }
                    />
                  </Routes>
                </OfflineProvider>
              </WinterProvider>
            </AuthProvider>
          </HashRouter>
        </AppRoot>
      </AdaptivityProvider>
    </ConfigProvider>
  </StrictMode>,
);
