import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Panel,
  PullToRefresh,
  Div,
  Spinner,
  Placeholder,
  FormItem,
  Select,
  Button,
  ButtonGroup,
} from "@vkontakte/vkui";
import {
  Icon56ClockCircleDashedOutline,
  Icon56GhostOutline,
} from "@vkontakte/icons";
import { Preferences } from "@capacitor/preferences";
import { authFetch, useAuth } from "../utils/auth";
import {
  ScheduleHeader,
  dayKey,
  dayNameFromKey,
  type CalendarDay,
} from "../components/ScheduleHeader";
import { useLoad } from "../hooks/useLoad";
import { DayLessons, type ClassSchedule } from "../components/DayLessons";
import { Header } from "../components/Header";
import { TABBAR_SPACING } from "./News";

const CLASSES = Array.from({ length: 11 }, (_, i) =>
  ["А", "Б", "В", "Г"].map((l) => `${i + 1}${l}`),
).flat();

const CHANGES_KEY = "show_changes";

type TeacherSchedule = {
  teacher: string;
  data: {
    day: string;
    day_data: { number: number; lesson_and_class: string; classroom: string }[];
  }[];
};

const dayIsEmpty = (dayData: ClassSchedule["data"][number]["day_data"]) =>
  dayData.every((s) => !s.display || s.display === "—");

const adaptTeacher = (raw: TeacherSchedule): ClassSchedule => ({
  class: raw.teacher,
  data: raw.data.map((d) => ({
    day: d.day,
    day_data: d.day_data.map((s) => ({
      number: s.number,
      display: s.lesson_and_class
        ? s.classroom
          ? `${s.lesson_and_class} — каб. ${s.classroom}`
          : s.lesson_and_class
        : "—",
      teacher: "",
    })),
  })),
});

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const stripIsms = (s: string) => s.replace(/\s*\(изм\.\)/g, "").trim();

function parseDisplay(display: string) {
  const [lessonsPart, roomsPart = ""] = display.split(" — каб. ");
  const lessons = stripIsms(lessonsPart)
    .split("/")
    .map((s) => s.trim());
  const rooms = roomsPart
    ? stripIsms(roomsPart)
        .replace(/^каб\.\s*/, "")
        .split("/")
        .map((s) => s.trim())
    : [];
  return { lessons, rooms };
}

type TeacherCand = {
  teacher: string;
  room: string;
  day: string;
  number: number;
};

function collectCandidates(
  teachers: TeacherSchedule[],
  subject: string,
  className: string,
): TeacherCand[] {
  const subj = subject.toLowerCase();
  if (!subj || subj === "-") return [];

  const clsLower = className.toLowerCase();
  const classRegex = new RegExp(
    `(?<![0-9а-яё])${escapeRe(clsLower)}(?![0-9а-яё])`,
    "i",
  );
  const subjectRegex = new RegExp(`(?<![0-9а-яё])${escapeRe(subj)}`, "i");

  const candidates: TeacherCand[] = [];
  for (const t of teachers) {
    for (const dayBlock of t.data) {
      for (const slot of dayBlock.day_data) {
        const lac = slot.lesson_and_class.toLowerCase();
        if (!lac || !classRegex.test(lac)) continue;
        if (!subjectRegex.test(lac)) continue;
        candidates.push({
          teacher: t.teacher,
          room: slot.classroom.toLowerCase(),
          day: dayBlock.day,
          number: slot.number,
        });
      }
    }
  }
  return candidates;
}

function matchTeachers(
  teachers: TeacherSchedule[],
  display: string,
  className: string,
  day: string,
  number: number,
): string {
  const { lessons, rooms } = parseDisplay(display);
  const taken = new Set<string>();
  const result: string[] = [];

  lessons.forEach((lesson, i) => {
    if (!lesson || lesson === "-") {
      result.push("-");
      return;
    }
    const room = (rooms[i] ?? "").toLowerCase();

    const cands = collectCandidates(teachers, lesson, className);
    if (cands.length === 0) {
      result.push("");
      return;
    }

    const score = (c: TeacherCand) => {
      if (c.day === day && c.number === number) return 0;
      if (c.day === day) return 1;
      if (room && c.room && c.room === room) return 2;
      return 3;
    };
    cands.sort((a, b) => score(a) - score(b));

    const best = cands.find((c) => !taken.has(c.teacher)) ?? cands[0];
    taken.add(best.teacher);
    result.push(best.teacher);
  });

  return result.join("/");
}

function applyChanges(
  base: ClassSchedule,
  changes: ClassSchedule | null,
  teachers: TeacherSchedule[],
): ClassSchedule {
  if (!changes) return base;

  const chByDay = new Map(changes.data.map((d) => [d.day, d]));
  const cls = base.class;

  return {
    ...base,
    data: base.data.map((day) => {
      const chDay = chByDay.get(day.day);
      if (!chDay) return day;

      const chByNum = new Map(chDay.day_data.map((s) => [s.number, s]));

      return {
        ...day,
        needs_fix: chDay.needs_fix, // ← сохраняем для конкретного дня
        day_data: day.day_data.map((slot) => {
          const ch = chByNum.get(slot.number);
          if (!ch || ch.display === slot.display) return slot;

          const isNew = ch.display && ch.display !== "—";

          return {
            ...slot,
            display: isNew ? ch.display : "Отмена",
            oldDisplay: slot.display,
            changed: true,
            split: ch.split ?? slot.split,
            manual: ch.manual,
            note: ch.note,
            teacher: isNew
              ? matchTeachers(teachers, ch.display, cls, day.day, slot.number)
              : "",
          };
        }),
      };
    }),
  };
}

export function Schedule({ id }: { id: string }) {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const userClass = (user?.class ?? "").toLowerCase();
  const teacherName = user?.teacher_name ?? "";

  const [adminClass, setAdminClass] = useState(CLASSES[0].toLowerCase());
  const [teachers, setTeachers] = useState<TeacherSchedule[]>([]);

  const [withChanges, setWithChanges] = useState(false);
  const [loaded, setLoaded] = useState(false); // ← добавили

  // Чтение при монтировании
  useEffect(() => {
    Preferences.get({ key: CHANGES_KEY })
      .then((result) => {
        if (result.value !== null) {
          setWithChanges(result.value === "true");
        }
      })
      .finally(() => setLoaded(true)); // ← флаг после чтения
  }, []);

  // Сохранение только после загрузки
  useEffect(() => {
    if (!loaded) return; // ← не сохраняем до чтения
    Preferences.set({ key: CHANGES_KEY, value: String(withChanges) }).catch(
      () => {},
    );
  }, [withChanges, loaded]); // ← loaded в зависимостях

  useEffect(() => {
    authFetch("/teachers")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((list: TeacherSchedule[]) => setTeachers(list))
      .catch(() => {});
  }, []);

  const canUseChanges = role !== "teacher";

  const makeLoader = useCallback(async () => {
    if (role === "teacher") {
      if (!teacherName) throw new Error("У учителя не указано ФИО");
      const res = await authFetch(
        `/teachers/${encodeURIComponent(teacherName)}`,
      );
      if (!res.ok) throw new Error("Не удалось загрузить расписание");
      return { ...adaptTeacher(await res.json()), needsFix: false };
    }

    const cls = role === "student" ? userClass : adminClass;
    if (role === "student" && !cls)
      throw new Error("У ученика не указан класс");

    const baseRes = await authFetch(`/all/${encodeURIComponent(cls)}`);
    if (!baseRes.ok) throw new Error("Не удалось загрузить расписание");
    const base = (await baseRes.json()) as ClassSchedule;

    // Если изменения не включены — возвращаем базовое расписание с явным needsFix: false
    if (!withChanges || !cls) {
      return { ...base, needsFix: false };
    }

    let changes: ClassSchedule | null = null;
    try {
      const chRes = await authFetch(`/changes/${encodeURIComponent(cls)}`);
      if (chRes.ok) changes = await chRes.json();
    } catch {
      changes = null;
    }

    if (teachers.length === 0) {
      try {
        const tRes = await authFetch("/teachers");
        if (tRes.ok) {
          const tList = await tRes.json();
          setTeachers(tList);
          return applyChanges(base, changes, tList);
        }
      } catch {}
      return { ...applyChanges(base, changes, []), needsFix: false };
    }

    return applyChanges(base, changes, teachers);
  }, [role, userClass, teacherName, adminClass, withChanges, teachers]);

  const { data, loading, refreshing, error, load } = useLoad(makeLoader);

  const initialKey = useMemo(() => {
    const d = new Date();
    if (d.getDay() !== 0) return dayKey(d);
    const m = new Date(d);
    m.setDate(d.getDate() - 6);
    return dayKey(m);
  }, []);

  const [selectedKey, setSelectedKey] = useState(initialKey);
  const selectedDayName = dayNameFromKey(selectedKey);

  const daySchedule = useMemo(() => {
    if (!data || !selectedDayName) return null;
    const day = data.data.find((d) => d.day === selectedDayName);
    if (!day) return null;
    return {
      class: data.class,
      data: [day],
      needsFix: day.needs_fix, // ← уровень дня, не класса
    };
  }, [data, selectedDayName]);

  const handleShowOldSchedule = () => {
    setWithChanges(false);
    load(true);
  };

  return (
    <Panel id={id}>
      <Header title="Расписание" />
      <PullToRefresh isFetching={refreshing} onRefresh={() => load(true)}>
        <ScheduleHeader
          selectedKey={selectedKey}
          onSelect={(d: CalendarDay) => setSelectedKey(d.key)}
          withChanges={withChanges}
          onToggleChanges={(v) => {
            setWithChanges(v);
            load(true);
          }}
          showChangesSwitch={canUseChanges}
        />

        {role === "admin" && (
          <FormItem top="Класс">
            <Select
              value={adminClass}
              onChange={(e) => setAdminClass(e.target.value.toLowerCase())}
              options={CLASSES.map((c) => ({
                label: c.toUpperCase(),
                value: c.toLowerCase(),
              }))}
              searchable
            />
          </FormItem>
        )}

        {loading && (
          <Div>
            <Spinner size="l" />
          </Div>
        )}
        {error && <Div>{error}</Div>}

        {/* key форсирует перемонтирование при переключении режима */}
        {!loading && !error && (
          <div key={withChanges ? "changes" : "base"}>
            {(() => {
              const dayData = daySchedule?.data[0]?.day_data;

              if (daySchedule?.needsFix) {
                return (
                  <Placeholder.Container>
                    <Placeholder.Icon>
                      <Icon56ClockCircleDashedOutline />
                    </Placeholder.Icon>
                    <Placeholder.Title>
                      Изменения подгружаются
                    </Placeholder.Title>
                    <Placeholder.Description>
                      Скоро здесь будут отображаться изменения в расписании.
                      Повторите попытку позже.
                    </Placeholder.Description>
                    <Placeholder.Actions>
                      <ButtonGroup mode="vertical" align="center">
                        <Button size="m" onClick={() => load(true)}>
                          Обновить
                        </Button>
                        <Button
                          size="m"
                          mode="tertiary"
                          onClick={handleShowOldSchedule}
                        >
                          Старое расписание
                        </Button>
                      </ButtonGroup>
                    </Placeholder.Actions>
                  </Placeholder.Container>
                );
              }

              if (!dayData || dayIsEmpty(dayData)) {
                return (
                  <Placeholder.Container>
                    <Placeholder.Icon>
                      <Icon56GhostOutline />
                    </Placeholder.Icon>
                    <Placeholder.Title>Уроков нет</Placeholder.Title>
                    <Placeholder.Description>
                      В этот день уроков нет. Если это не так - сообщите в форме
                      ниже.
                    </Placeholder.Description>
                    <Placeholder.Actions>
                      <Button size="m" mode="tertiary">
                        Сообщить об ошибке
                      </Button>
                    </Placeholder.Actions>
                  </Placeholder.Container>
                );
              }
              return <DayLessons schedule={[daySchedule!]} />;
            })()}
          </div>
        )}

        <Div style={{ paddingBottom: TABBAR_SPACING }} />
      </PullToRefresh>
    </Panel>
  );
}
