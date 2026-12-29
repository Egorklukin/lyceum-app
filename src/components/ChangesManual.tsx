import { useEffect, useState } from "react";
import {
  Button,
  ChipsSelect,
  Div,
  FormItem,
  FormLayoutGroup,
  FormStatus,
  Group,
  Header,
  Input,
  Placeholder,
  Select,
  SimpleCell,
  Spinner,
  Textarea,
} from "@vkontakte/vkui";
import { authFetch } from "../utils/auth";
import { DAY_NAMES } from "./ScheduleHeader";

const CLASSES = Array.from({ length: 11 }, (_, i) =>
  ["А", "Б", "В", "Г"].map((l) => `${i + 1}${l}`),
).flat();

const LESSON_OPTIONS = Array.from({ length: 9 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} урок`,
}));

const DAY_OPTIONS = DAY_NAMES.map((d) => ({ label: d, value: d }));

type ManualChange = {
  class: string;
  day: string;
  number: number;
  display: string;
  note?: string;
};

type NeedsFixDay = {
  class: string;
  day: string;
};

export function ManualChanges() {
  const [changes, setChanges] = useState<ManualChange[]>([]);
  const [needsFix, setNeedsFix] = useState<NeedsFixDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Форма
  const [className, setClassName] = useState(CLASSES[0]);
  const [day, setDay] = useState(DAY_NAMES[0]);
  // Массив выбранных уроков (value — строка "1".."9")
  const [numbers, setNumbers] = useState<{ value: string; label: string }[]>(
    [],
  );
  const [display, setDisplay] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    mode: "error" | "default";
    text: string;
  } | null>(null);

  // Удаление
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const changesRes = await authFetch("/changes/manual");
      if (!changesRes.ok) throw new Error("Не удалось загрузить изменения");
      setChanges(await changesRes.json());

      try {
        const allChangesRes = await authFetch("/changes");
        if (allChangesRes.ok) {
          const all: {
            class: string;
            data: { day: string; needs_fix?: boolean }[];
          }[] = await allChangesRes.json();
          const fixDays: NeedsFixDay[] = [];
          for (const c of all) {
            for (const d of c.data) {
              if (d.needs_fix) fixDays.push({ class: c.class, day: d.day });
            }
          }
          setNeedsFix(fixDays);
        }
      } catch {
        setNeedsFix([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numbers.length === 0) return;

    setSubmitting(true);
    setSubmitStatus(null);

    try {
      // Последовательно: каждый следующий запрос читает уже обновлённый файл
      const errors: string[] = [];
      for (const n of numbers) {
        const res = await authFetch("/changes/manual", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            class_name: className,
            day,
            number: Number(n.value),
            display,
            note: note.trim() || undefined,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          errors.push(`Урок ${n.value}: ${data?.detail ?? "ошибка"}`);
        }
      }
      if (errors.length > 0) {
        throw new Error(errors.join("; "));
      }
      setSubmitStatus({
        mode: "default",
        text: `Добавлено изменений: ${numbers.length}`,
      });
      setDisplay("");
      setNote("");
      setNumbers([]);
      await load();
    } catch (err) {
      setSubmitStatus({
        mode: "error",
        text: err instanceof Error ? err.message : "Ошибка",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c: ManualChange) => {
    const key = `${c.class}|${c.day}|${c.number}`;
    setDeletingKey(key);
    try {
      const res = await authFetch(
        `/changes/manual/${encodeURIComponent(c.class)}/${encodeURIComponent(
          c.day,
        )}/${c.number}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail ?? "Не удалось удалить");
      }
      setChanges((prev) =>
        prev.filter(
          (x) =>
            !(x.class === c.class && x.day === c.day && x.number === c.number),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    } finally {
      setDeletingKey(null);
    }
  };

  // Группировка по классу/дню
  const grouped = changes.reduce<
    Record<string, Record<string, ManualChange[]>>
  >((acc, c) => {
    (acc[c.class] ??= {})[c.day] ??= [];
    acc[c.class][c.day].push(c);
    return acc;
  }, {});

  const needsFixByClass = needsFix.reduce<Record<string, string[]>>(
    (acc, n) => {
      (acc[n.class] ??= []).push(n.day);
      return acc;
    },
    {},
  );

  return (
    <Group header={<Header size="s">Ручные изменения расписания</Header>}>
      {loading && (
        <Div>
          <Spinner size="l" />
        </Div>
      )}

      {!loading && error && (
        <Div style={{ color: "var(--vkui--color_text_negative)" }}>{error}</Div>
      )}

      {/* Дни, требующие правки */}
      {!loading && Object.keys(needsFixByClass).length > 0 && (
        <>
          <Div>
            <Header size="s">Требуют правки</Header>
          </Div>
          {Object.entries(needsFixByClass).map(([cls, days]) => (
            <SimpleCell
              key={`fix-${cls}`}
              subtitle={`Класс ${cls}`}
              after={
                <Button
                  mode="tertiary"
                  size="s"
                  appearance="accent"
                  onClick={() => {
                    setClassName(cls);
                    setDay(days[0]);
                  }}
                >
                  Исправить
                </Button>
              }
            >
              {days.join(", ")}
            </SimpleCell>
          ))}
        </>
      )}

      {/* Форма добавления */}
      <Div>
        <form onSubmit={handleSubmit}>
          <FormLayoutGroup mode="vertical">
            <FormItem top="Класс">
              <Select
                value={className}
                onChange={(e: any) => setClassName(e.target.value)}
                options={CLASSES.map((c) => ({ label: c, value: c }))}
                searchable
              />
            </FormItem>
            <FormItem top="День">
              <Select
                value={day}
                onChange={(e: any) => setDay(e.target.value)}
                options={DAY_OPTIONS}
              />
            </FormItem>
            <FormItem
              top="Номера уроков"
              bottom="Выберите один или несколько уроков — лекция может занимать 2-3 урока подряд"
            >
              <ChipsSelect
                value={numbers}
                onChange={(v) =>
                  setNumbers(v as { value: string; label: string }[])
                }
                options={LESSON_OPTIONS}
                placeholder="Например: 3, 4, 5"
                mode="default"
              />
            </FormItem>
            <FormItem top="Текст изменения">
              <Input
                value={display}
                onChange={(e) => setDisplay(e.target.value)}
                placeholder="Лекция по профориентации, актовый зал"
              />
            </FormItem>
            <FormItem top="Заметка (опционально)">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Комментарий для учителя/ученика"
              />
            </FormItem>
          </FormLayoutGroup>
          {submitStatus && (
            <FormStatus mode={submitStatus.mode}>
              {submitStatus.text}
            </FormStatus>
          )}
          <Button
            size="l"
            stretched
            type="submit"
            loading={submitting}
            disabled={!display.trim() || numbers.length === 0}
            style={{ marginTop: 8 }}
          >
            {numbers.length > 1
              ? `Добавить на ${numbers.length} уроков`
              : "Добавить изменение"}
          </Button>
        </form>
      </Div>

      {/* Список существующих изменений */}
      {!loading && changes.length > 0 && (
        <>
          <Div>
            <Header size="s">Добавленные изменения ({changes.length})</Header>
          </Div>
          {Object.entries(grouped)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([cls, daysMap]) => (
              <div key={`cls-${cls}`}>
                {Object.entries(daysMap)
                  .sort(([a], [b]) => {
                    const ai = DAY_NAMES.indexOf(a);
                    const bi = DAY_NAMES.indexOf(b);
                    return ai - bi;
                  })
                  .map(([d, items]) => (
                    <div key={`day-${cls}-${d}`}>
                      {items
                        .slice()
                        .sort((a, b) => a.number - b.number)
                        .map((c) => (
                          <SimpleCell
                            key={`${c.class}|${c.day}|${c.number}`}
                            subtitle={`${c.class} · ${c.day} · ${c.number} урок`}
                            after={
                              <Button
                                mode="outline"
                                size="s"
                                appearance="negative"
                                loading={
                                  deletingKey ===
                                  `${c.class}|${c.day}|${c.number}`
                                }
                                onClick={() => handleDelete(c)}
                              >
                                Удалить
                              </Button>
                            }
                          >
                            <div>
                              <div>{c.display}</div>
                              {c.note && (
                                <div
                                  style={{
                                    fontSize: 13,
                                    color: "var(--vkui--color_text_secondary)",
                                    marginTop: 2,
                                  }}
                                >
                                  {c.note}
                                </div>
                              )}
                            </div>
                          </SimpleCell>
                        ))}
                    </div>
                  ))}
              </div>
            ))}
        </>
      )}

      {!loading && changes.length === 0 && (
        <Placeholder>Ручных изменений пока нет</Placeholder>
      )}
    </Group>
  );
}
