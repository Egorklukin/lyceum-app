import { useState } from "react";
import {
  Button,
  FormItem,
  FormLayoutGroup,
  FormStatus,
  Group,
  Input,
} from "@vkontakte/vkui";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../utils/auth";

export function AuthForm() {
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const location = useLocation();
  // путь, с которого пользователь пришёл на логин (или /schedule по умолчанию)
  const from = (location.state as any)?.from?.pathname ?? "/schedule";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(userName, password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof TypeError && err.message === "Failed to fetch") {
        setError("Нет подключения к серверу");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Неизвестная ошибка");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Group>
      <form onSubmit={handleSubmit}>
        <FormLayoutGroup mode="vertical">
          <FormItem top="Имя пользователя" htmlFor="userName">
            <Input
              type="text"
              name="username"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
          </FormItem>
          <FormItem top="Пароль" htmlFor="password">
            <Input
              type="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormItem>
        </FormLayoutGroup>
        {error && (
          <FormItem>
            <FormStatus mode="error">{error}</FormStatus>
          </FormItem>
        )}
        <FormItem>
          <Button
            size="l"
            type="submit"
            disabled={!userName || !password}
            stretched
            loading={loading}
          >
            Войти
          </Button>
        </FormItem>
      </form>
    </Group>
  );
}
