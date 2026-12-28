import { useEffect, useState } from "react";
import {
  Button,
  Div,
  Group,
  Header,
  Placeholder,
  SimpleCell,
  Spinner,
} from "@vkontakte/vkui";
import { authFetch } from "../utils/auth";

type AdminUser = { id: number; username: string; role: string };

const ROLE_LABELS: Record<string, string> = {
  student: "Ученик",
  teacher: "Учитель",
  admin: "Админ",
};

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/users");
      if (res.status === 403) throw new Error("Недостаточно прав");
      if (!res.ok) throw new Error("Не удалось загрузить список");
      setUsers(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await authFetch(`/users/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail ?? "Не удалось удалить");
      }
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Group header={<Header size="s">Пользователи</Header>}>
      {loading && (
        <Div>
          <Spinner size="l" />
        </Div>
      )}
      {error && (
        <Div style={{ color: "var(--vkui--color_text_negative)" }}>{error}</Div>
      )}
      {!loading && !error && users.length === 0 && (
        <Placeholder>Пользователей нет</Placeholder>
      )}
      {!loading &&
        users.map((u) => (
          <SimpleCell
            key={u.id}
            subtitle={ROLE_LABELS[u.role] ?? u.role}
            after={
              <Button
                mode="outline"
                size="s"
                appearance="negative"
                loading={deletingId === u.id}
                onClick={() => handleDelete(u.id)}
              >
                Удалить
              </Button>
            }
          >
            {u.username}
          </SimpleCell>
        ))}
    </Group>
  );
}
