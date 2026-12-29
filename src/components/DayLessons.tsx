import { Group, Header, Placeholder } from "@vkontakte/vkui";
import { CardLesson } from "./CardLesson";

export type Subgroup = {
  mark: string;
  lesson: string;
  room: string;
  teacher?: string;
};
type Slot = {
  number: number;
  display: string;
  split?: boolean;
  teacher?: string;
  groups?: Subgroup[];
  changed?: boolean;
  oldDisplay?: string;
  manual?: boolean;
  note?: string;
};
export type DayEntry = {
  day: string;
  day_data: Slot[];
  needs_fix?: boolean;
};

export type ClassSchedule = {
  class: string;
  data: DayEntry[];
  needsFix?: boolean;
};
const DAY_ORDER = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];

type Card = {
  subject: string;
  teacher: string;
  room: string;
};

const parseDisplay = (display: string): [string, string] => {
  // убираем суффикс « (изм.)», который добавляет сервер
  const clean = (s: string) => s.replace(/\s*\(изм\.\)/g, "");

  const idx = display.indexOf(" — каб. ");
  if (idx === -1) return [clean(display), ""];
  return [
    clean(display.slice(0, idx)),
    clean(display.slice(idx + " — каб. ".length)),
  ];
};

const cleanParts = (s: string) =>
  s
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);

function slotToCards(slot: Slot): Card[] {
  const [subjectRaw, roomRaw] = parseDisplay(slot.display);
  const subjects = cleanParts(subjectRaw);

  if (subjects.length < 2) {
    return [
      {
        subject: subjectRaw,
        teacher: slot.teacher ?? "",
        room: roomRaw,
      },
    ];
  }

  const rooms = cleanParts(roomRaw);
  const teachers = cleanParts(slot.teacher ?? "");

  const pick = (arr: string[], i: number) =>
    arr.length === subjects.length ? (arr[i] ?? "") : arr.join("/");

  return subjects.map((subject, i) => ({
    subject,
    teacher: pick(teachers, i),
    room: pick(rooms, i),
  }));
}

export function DayLessons({ schedule }: { schedule: ClassSchedule[] }) {
  if (schedule.length === 0) {
    return <Placeholder>Расписание не найдено</Placeholder>;
  }

  return (
    <>
      {schedule[0].data
        .slice()
        .sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day))
        .map((day) => {
          const lessons = day.day_data.filter((l) => l.display.trim() !== "—");
          if (lessons.length === 0) return null;

          const isToday = day.day === DAY_ORDER[new Date().getDay() - 1];

          return (
            <Group
              key={day.day}
              header={
                <Header
                  size="s"
                  style={
                    isToday
                      ? { color: "var(--vkui--color_text_accent)" }
                      : undefined
                  }
                >
                  {day.day}
                  {isToday ? " · сегодня" : ""}
                </Header>
              }
            >
              {lessons.map((l) => {
                // изменённый слот: одна карточка с зачёркнутым старым значением
                // В DayLessons, в блоке изменённого слота:
                if (l.changed && l.oldDisplay) {
                  const [oldSubject, oldRoom] = parseDisplay(l.oldDisplay);
                  const [, newRoom] = parseDisplay(l.display);
                  const cards = slotToCards(l);
                  const isSplit = cards.length > 1;

                  const roomChanged = oldRoom !== newRoom;

                  return (
                    <CardLesson
                      key={l.number}
                      day={day.day}
                      number={l.number}
                      changed
                      oldLine={oldSubject}
                      oldRoom={roomChanged ? oldRoom : undefined}
                      manual={l.manual} // ← добавили
                      note={l.note} // ← добавили
                      subgroups={
                        isSplit
                          ? cards.map((c, i) => ({
                              label: `${i + 1} подгруппа`,
                              subject: c.subject,
                              teacher: c.teacher,
                              room: c.room,
                            }))
                          : undefined
                      }
                      subject={!isSplit ? cards[0].subject : undefined}
                      teacher={!isSplit ? cards[0].teacher : undefined}
                      room={!isSplit ? cards[0].room : undefined}
                    />
                  );
                }
                if (l.split && l.groups) {
                  return (
                    <CardLesson
                      key={l.number}
                      day={day.day}
                      number={l.number}
                      subgroups={l.groups.map((g, i) => ({
                        label: `${i + 1} подгруппа`,
                        subject: g.lesson,

                        teacher: g.teacher ?? "",
                        room: g.room,
                      }))}
                    />
                  );
                }
                const cards = slotToCards(l);
                const isSplit = cards.length > 1;
                return (
                  <CardLesson
                    key={l.number}
                    day={day.day}
                    number={l.number}
                    subgroups={
                      isSplit
                        ? cards.map((c, i) => ({
                            label: `${i + 1} подгруппа`,
                            subject: c.subject,
                            teacher: c.teacher,
                            room: c.room,
                          }))
                        : undefined
                    }
                    subject={!isSplit ? cards[0].subject : undefined}
                    teacher={!isSplit ? cards[0].teacher : undefined}
                    room={!isSplit ? cards[0].room : undefined}
                  />
                );
              })}
            </Group>
          );
        })}
    </>
  );
}
