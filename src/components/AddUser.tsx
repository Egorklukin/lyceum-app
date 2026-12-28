import { useEffect, useState } from "react";
import {
  Button,
  FormItem,
  FormLayoutGroup,
  FormStatus,
  Group,
  Header,
  IconButton,
  Input,
  Select,
  Spacing,
} from "@vkontakte/vkui";
import { authFetch, useAuth } from "../utils/auth";
import { Icon12EyeSlashOutline, Icon12View } from "@vkontakte/icons";

const ROLE_OPTIONS = [
  { label: "Ученик", value: "student" },
  { label: "Учитель", value: "teacher" },
  { label: "Админ", value: "admin" },
];

const CLASSES = Array.from({ length: 11 }, (_, i) =>
  ["А", "Б", "В", "Г"].map((l) => `${i + 1}${l}`),
).flat();

// VKUI v5 шлёт событие, v6 — строку; приводим к строке в обоих случаях
const selectValue = (v: any): string =>
  typeof v === "string" ? v : (v?.target?.value ?? "");

export function AddUser({ onCreated }: { onCreated?: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [role, setRole] = useState("student");
  const [className, setClassName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [teachers, setTeachers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { register } = useAuth();

  useEffect(() => {
    if (role !== "teacher" || teachers.length > 0) return;
    authFetch("/teachers")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((list: { teacher: string }[]) =>
        setTeachers(list.map((t) => t.teacher)),
      )
      .catch(() => {});
  }, [role, teachers.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      // пятый аргумент обязателен — иначе teacher_name уйдёт пустым
      const created = await register(
        username,
        password,
        role,
        className,
        teacherName,
      );
      setSuccess(`Пользователь ${created.username} создан`);
      setUsername("");
      setPassword("");
      setRole("student");
      setClassName("");
      setTeacherName("");
      onCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Group header={<Header size="s">Добавить пользователя</Header>}>
      <form onSubmit={handleSubmit}>
        <FormLayoutGroup mode="vertical">
          <FormItem top="Имя пользователя">
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </FormItem>
          <FormItem top="Пароль">
            <Input
              type={visible ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              after={
                <IconButton
                  aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
                  onClick={() => setVisible((v) => !v)}
                >
                  {visible ? <Icon12EyeSlashOutline /> : <Icon12View />}
                </IconButton>
              }
            />
          </FormItem>

          <FormItem top="Роль">
            <Select
              value={role}
              onChange={(v: any) => {
                const newRole = selectValue(v);
                setRole(newRole);
                setClassName(""); // очистка скрытых полей при смене роли
                setTeacherName("");
              }}
              options={ROLE_OPTIONS}
            />
          </FormItem>

          {role === "teacher" && (
            <FormItem top="ФИО учителя">
              <Select
                value={teacherName || undefined}
                placeholder="Выберите учителя"
                onChange={(v: any) => setTeacherName(selectValue(v))}
                options={teachers.map((t) => ({ label: t, value: t }))}
                searchable
              />
            </FormItem>
          )}

          {role === "student" && (
            <FormItem top="Класс">
              <Select
                value={className || undefined}
                placeholder="Выберите класс"
                onChange={(v: any) => setClassName(selectValue(v))}
                options={CLASSES.map((c) => ({ label: c, value: c }))}
                searchable
              />
            </FormItem>
          )}
        </FormLayoutGroup>
        {error && <FormStatus mode="error">{error}</FormStatus>}
        {success && <FormStatus mode="default">{success}</FormStatus>}
        <FormItem>
          <Button
            size="l"
            stretched
            type="submit"
            loading={loading}
            disabled={
              !username ||
              !password ||
              (role === "student" && !className) ||
              (role === "teacher" && !teacherName)
            }
          >
            Создать
          </Button>
        </FormItem>
      </form>
      <Spacing size="4xl" />
    </Group>
  );
}
