const BELL_MON = [
  "8:00–8:40",
  "9:00–9:40",
  "9:50–10:30",
  "10:50–11:30",
  "11:50–12:30",
  "12:45–13:25",
  "13:35–14:15",
  "14:20–15:00",
];
const BELL_REST = [
  "8:00–8:40",
  "8:55–9:35",
  "9:50–10:30",
  "10:50–11:30",
  "11:50–12:30",
  "12:45–13:25",
  "13:35–14:15",
  "14:20–15:00",
];

export const bellFor = (day: string, number: number) =>
  (day === "Понедельник" ? BELL_MON : BELL_REST)[number - 1] ?? "";

// "10:30–11:15" -> { start: "10:30", end: "11:15", minutes: 45 }
export const bellParts = (range: string) => {
  const [start, end] = range.split("–");
  if (!start || !end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return { start, end, minutes: eh * 60 + em - (sh * 60 + sm) };
};
