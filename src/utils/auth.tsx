import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { Preferences } from "@capacitor/preferences";

const TOKEN_KEY = "auth_token";
const USER_CACHE_KEY = "user_cache";

export const API_URL = import.meta.env.VITE_API_URL ?? "/api";

type User = {
  id: number;
  username: string;
  role: string;
  class: string;
  teacher_name: string;
};

type NewUser = { id: number; username: string; role: string };

type AuthContextType = {
  user: User | null;
  initializing: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    password: string,
    role: string,
    className?: string,
    teacherName?: string,
  ) => Promise<NewUser>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>(null!);

let onUnauthorized: (() => void) | null = null;
export const setOnUnauthorized = (cb: (() => void) | null) => {
  onUnauthorized = cb;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    setOnUnauthorized(() => setUser(null));
    return () => setOnUnauthorized(null);
  }, []);

  // При старте — проверяем токен
  useEffect(() => {
    (async () => {
      try {
        const { value: token } = await Preferences.get({ key: TOKEN_KEY });
        if (token) {
          const res = await fetch(`http://192.168.3.9:8000/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const userData = await res.json();
            setUser(userData);
            // Кэшируем для оффлайн-режима
            await Preferences.set({
              key: USER_CACHE_KEY,
              value: JSON.stringify(userData),
            });
          } else if (res.status === 401) {
            await Preferences.remove({ key: TOKEN_KEY });
            await Preferences.remove({ key: USER_CACHE_KEY });
          }
          // 500, network error — токен и кэш остаются
        } else {
          // Токена нет — пробуем восстановить из кэша (на случай если оффлайн)
          const { value: cached } = await Preferences.get({
            key: USER_CACHE_KEY,
          });
          if (cached) {
            try {
              setUser(JSON.parse(cached));
            } catch {}
          }
        }
      } catch {
        // Сетевая ошибка — восстанавливаем из кэша
        const { value: cached } = await Preferences.get({
          key: USER_CACHE_KEY,
        });
        if (cached) {
          try {
            setUser(JSON.parse(cached));
          } catch {}
        }
      } finally {
        setInitializing(false);
      }
    })();
  }, []);

  const login = async (username: string, password: string) => {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.detail ?? "Неверное имя пользователя или пароль");
    }
    const data = await res.json();
    await Preferences.set({ key: TOKEN_KEY, value: data.token });
    const userData: User = {
      id: data.id ?? 0,
      username: data.username,
      role: data.role,
      class: data.class ?? "",
      teacher_name: data.teacher_name ?? "",
    };
    setUser(userData);
    await Preferences.set({
      key: USER_CACHE_KEY,
      value: JSON.stringify(userData),
    });
  };

  const register = async (
    username: string,
    password: string,
    role: string,
    className?: string,
    teacherName?: string,
  ): Promise<NewUser> => {
    const res = await authFetch("/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        password,
        role,
        class_name: className ?? "",
        teacher_name: teacherName ?? "",
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.detail ?? "Не удалось создать пользователя");
    }
    return res.json();
  };

  const logout = async () => {
    await Preferences.remove({ key: TOKEN_KEY });
    await Preferences.remove({ key: USER_CACHE_KEY });
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, initializing, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export async function authFetch(path: string, options: RequestInit = {}) {
  const { value: token } = await Preferences.get({ key: TOKEN_KEY });
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.headers ?? {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (res.status === 401) {
      await Preferences.remove({ key: TOKEN_KEY });
      await Preferences.remove({ key: USER_CACHE_KEY });
      onUnauthorized?.();
    }
    return res;
  } catch (err) {
    // Сетевая ошибка — НЕ удаляем токен и кэш
    throw err;
  }
}

export const useAuth = () => useContext(AuthContext);
