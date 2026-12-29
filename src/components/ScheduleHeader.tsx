import { useMemo, useRef, useState } from "react";
import {
  Icon20ArrowLeftOutline,
  Icon20ArrowRightOutline,
  Icon20GearOutline,
  Icon24ArrowLeftOutline,
} from "@vkontakte/icons";
import "./SheduleHeader.css";
import {
  ActionSheet,
  ActionSheetItem,
  Div,
  Switch,
  Title,
} from "@vkontakte/vkui";

const WD_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const DAY_NAMES = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];
const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

export type CalendarDay = {
  key: string;
  wd: string;
  num: number;
  dayName: string | null;
  isToday: boolean;
};

const mondayOf = (d: Date) => {
  const m = new Date(d);
  m.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  m.setHours(0, 0, 0, 0);
  return m;
};

export const dayKey = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** Неделя (7 дней) со смещением offset в неделях от текущей */
export function buildWeek(offset: number, today = new Date()): CalendarDay[] {
  const start = mondayOf(today);
  start.setDate(start.getDate() + offset * 7);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const jsDay = d.getDay(); // 0 = воскресенье
    return {
      key: dayKey(d),
      wd: WD_SHORT[jsDay === 0 ? 6 : jsDay - 1],
      num: d.getDate(),
      dayName: jsDay === 0 ? null : DAY_NAMES[jsDay - 1],
      isToday: d.toDateString() === today.toDateString(),
    };
  });
}

/** Имя дня расписания по ключу "YYYY-MM-DD" (null для воскресенья) */
export function dayNameFromKey(key: string): string | null {
  const js = new Date(key + "T00:00:00").getDay();
  return js === 0 ? null : DAY_NAMES[js - 1];
}

export function ScheduleHeader({
  selectedKey,
  onSelect,
  withChanges,
  onToggleChanges,
  showChangesSwitch = true,
}: {
  selectedKey: string;
  onSelect: (day: CalendarDay) => void;
  withChanges: boolean;
  onToggleChanges: (v: boolean) => void;
  showChangesSwitch?: boolean;
}) {
  const gearRef = useRef<HTMLButtonElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const today = useMemo(() => new Date(), []);

  const initialOffset = useMemo(() => {
    const diff =
      (mondayOf(new Date(selectedKey + "T00:00:00")).getTime() -
        mondayOf(today).getTime()) /
      (7 * 24 * 3600 * 1000);
    return Math.round(diff);
  }, [selectedKey, today]);

  const [offset, setOffset] = useState(initialOffset);
  const days = useMemo(() => buildWeek(offset, today), [offset, today]);

  const monthLabel = useMemo(() => {
    const first = new Date(days[0].key + "T00:00:00");
    const last = new Date(days[6].key + "T00:00:00");
    return first.getMonth() === last.getMonth()
      ? MONTHS[first.getMonth()]
      : `${MONTHS[first.getMonth()]} — ${MONTHS[last.getMonth()]}`;
  }, [days]);

  const goToday = () => {
    setOffset(0);
    const t =
      days.find((d) => d.isToday && d.dayName) ??
      buildWeek(0, today).find((d) => d.isToday && d.dayName);
    if (t) onSelect(t);
  };

  return (
    <div className="cal">
      <div className="cal__top">
        <div className="cal__month">{monthLabel}</div>
        <div className="cal__controls">
          <button
            type="button"
            className="cal__nav"
            ref={gearRef}
            aria-label="Настройки"
            onClick={() => setSheetOpen(true)}
          >
            <Icon20GearOutline />
          </button>
          <button type="button" className="cal__today" onClick={goToday}>
            Сегодня
          </button>
          <button
            type="button"
            className="cal__nav"
            aria-label="Предыдущая неделя"
            onClick={() => setOffset((o) => o - 1)}
          >
            <Icon20ArrowLeftOutline />
          </button>
          <button
            type="button"
            className="cal__nav"
            aria-label="Следующая неделя"
            onClick={() => setOffset((o) => o + 1)}
          >
            <Icon20ArrowRightOutline />
          </button>
        </div>
      </div>

      <div className="cal__row">
        {days.map((d) => {
          const selected = d.key === selectedKey;
          const disabled = d.dayName === null;
          return (
            <button
              key={d.key}
              type="button"
              className={
                "cal__day" +
                (selected ? " cal__day--selected" : "") +
                (d.isToday ? " cal__day--today" : "") +
                (disabled ? " cal__day--off" : "")
              }
              disabled={disabled}
              onClick={() => onSelect(d)}
            >
              <span className="cal__day-wd">{d.wd}</span>
              <span className="cal__day-num">{d.num}</span>
              <span className="cal__day-dot" />
            </button>
          );
        })}
      </div>

      {sheetOpen && (
        <ActionSheet
          toggleRef={gearRef}
          onClose={() => setSheetOpen(false)}
          onClosed={() => setSheetOpen(false)}
        >
          {showChangesSwitch ? (
            <ActionSheetItem autoCloseDisabled>
              <Div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                }}
              >
                <Title level="1">С изменениями</Title>
                <Switch
                  checked={withChanges}
                  onChange={(e) => onToggleChanges(e.target.checked)}
                />
              </Div>
            </ActionSheetItem>
          ) : (
            <ActionSheetItem autoCloseDisabled>
              <Div>
                <Title level="2" style={{ opacity: 0.6 }}>
                  Изменения доступны только для учеников и администраторов
                </Title>
              </Div>
            </ActionSheetItem>
          )}
        </ActionSheet>
      )}
    </div>
  );
}
