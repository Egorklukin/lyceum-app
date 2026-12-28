import { Card, CardScroll } from "@vkontakte/vkui";

const WD_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DAY_NAMES = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];

export type CalendarDay = {
  key: string; // уникальный ключ дня (дата) — для выделения
  wd: string; // "Пн"…"Вс"
  num: number; // число месяца
  dayName: string | null; // имя дня из расписания, null для воскресенья
  isToday: boolean;
};

// 21 день: прошлая неделя + текущая + следующая, начиная с понедельника
export function buildCalendar(): CalendarDay[] {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 7); // пн прошлой недели

  const days: CalendarDay[] = [];
  for (let i = 0; i < 21; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const jsDay = d.getDay(); // 0 = воскресенье
    days.push({
      key: d.toISOString().slice(0, 10),
      wd: WD_SHORT[jsDay === 0 ? 6 : jsDay - 1],
      num: d.getDate(),
      dayName: jsDay === 0 ? null : DAY_NAMES[jsDay - 1],
      isToday: d.toDateString() === today.toDateString(),
    });
  }
  return days;
}

export function ScheduleHeader({
  days,
  selectedKey,
  onSelect,
}: {
  days: CalendarDay[];
  selectedKey: string;
  onSelect: (day: CalendarDay) => void;
}) {
  return (
    <CardScroll style={{ padding: "8px 0" }}>
      {days.map((d) => {
        const selected = d.key === selectedKey;
        return (
          <Card
            key={d.key}
            mode="plain"
            style={{
              flex: "0 0 auto",
              width: 64,
              height: 92,
              marginRight: 8,
              borderRadius: 32,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              cursor: "pointer",
              backgroundColor: selected
                ? "var(--vkui--color_background_accent)"
                : "var(--vkui--color_background_secondary)",
              color: selected ? "#fff" : "var(--vkui--color_text_primary)",
              border:
                d.isToday && !selected
                  ? "1.5px solid var(--vkui--color_background_accent)"
                  : "none",
            }}
            onClick={() => onSelect(d)}
          >
            <span style={{ fontSize: 14, opacity: selected ? 0.9 : 0.6 }}>
              {d.wd}
            </span>
            <span style={{ fontSize: 20, fontWeight: 600 }}>{d.num}</span>
            <span
              style={{
                width: 20,
                height: 4,
                borderRadius: 2,
                marginTop: 2,
                background: d.isToday
                  ? "var(--vkui--color_background_accent)"
                  : "transparent",
              }}
            />
          </Card>
        );
      })}
    </CardScroll>
  );
}
