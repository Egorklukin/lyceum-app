import { useCallback, useMemo, useState } from "react";
import {
  Panel,
  PanelHeader,
  PullToRefresh,
  Div,
  Spinner,
  Placeholder,
  FormItem,
  Select,
} from "@vkontakte/vkui";
import { authFetch, useAuth } from "../utils/auth";
import {
  ScheduleHeader,
  buildCalendar,
  type CalendarDay,
} from "../components/ScheduleHeader";
import { useLoad } from "../hooks/useLoad";
import { DayLessons, type ClassSchedule } from "../components/DayLessons";
import { Header } from "../components/Header";

const CLASSES = Array.from({ length: 11 }, (_, i) =>
  ["А", "Б", "В", "Г"].map((l) => `${i + 1}${l}`),
).flat();

type TeacherSchedule = {
  teacher: string;
  data: {
    day: string;
    day_data: { number: number; lesson_and_class: string; classroom: string }[];
  }[];
};
// день пуст, если во всех слотах нет полезного текста
const dayIsEmpty = (dayData: ClassSchedule["data"][number]["day_data"]) =>
  dayData.every((s) => !s.display || s.display === "—");

// /teachers/{name} -> формат ClassSchedule для DayLessons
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
      teacher: "", // имя учителя и так очевидно — это его расписание
    })),
  })),
});

export function Schedule({ id }: { id: string }) {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const userClass = (user?.class ?? "").toLowerCase();
  const teacherName = user?.teacher_name ?? "";

  // админ выбирает класс сам
  const [adminClass, setAdminClass] = useState(CLASSES[0].toLowerCase());

  const makeLoader = useCallback(async () => {
    if (role === "student") {
      if (!userClass) throw new Error("У ученика не указан класс");
      const res = await authFetch(`/all/${encodeURIComponent(userClass)}`);
      if (!res.ok) throw new Error("Не удалось загрузить расписание");
      return res.json() as Promise<ClassSchedule>;
    }
    if (role === "teacher") {
      if (!teacherName) throw new Error("У учителя не указано ФИО");
      const res = await authFetch(
        `/teachers/${encodeURIComponent(teacherName)}`,
      );
      if (!res.ok) throw new Error("Не удалось загрузить расписание");
      return adaptTeacher(await res.json());
    }
    // admin
    const res = await authFetch(`/all/${encodeURIComponent(adminClass)}`);
    if (!res.ok) throw new Error("Не удалось загрузить расписание");
    return res.json() as Promise<ClassSchedule>;
  }, [role, userClass, teacherName, adminClass]);

  const { data, loading, refreshing, error, load } = useLoad(makeLoader);

  const days = useMemo(() => buildCalendar(), []);
  const [selectedKey, setSelectedKey] = useState(
    () =>
      days.find((d) => d.isToday && d.dayName)?.key ??
      days.find((d) => d.dayName === "Понедельник")!.key,
  );
  const selectedDay = days.find((d) => d.key === selectedKey)!;

  const daySchedule = useMemo(() => {
    if (!data || !selectedDay.dayName) return null;
    return {
      class: data.class,
      data: [data.data.find((d) => d.day === selectedDay.dayName)!],
    };
  }, [data, selectedDay]);

  return (
    <Panel id={id}>
      <Header title="Расписание" />
      <PullToRefresh isFetching={refreshing} onRefresh={() => load(true)}>
        <ScheduleHeader
          days={days}
          selectedKey={selectedKey}
          onSelect={(d: CalendarDay) => setSelectedKey(d.key)}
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

        {!loading &&
          !error &&
          (() => {
            const dayData = daySchedule?.data[0]?.day_data;
            if (!dayData || dayIsEmpty(dayData)) {
              return (
                <Placeholder title="Уроков нет">
                  В этот день занятий не запланировано
                </Placeholder>
              );
            }
            return <DayLessons schedule={[daySchedule!]} />;
          })()}

        <Div style={{ paddingBottom: 16 }} />
      </PullToRefresh>
    </Panel>
  );
}
