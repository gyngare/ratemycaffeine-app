/**
 * Small parser for the common forms of OpenStreetMap opening_hours:
 *   "24/7", "08:00-22:00", "Mo-Su 08:00-22:00", "Mo-Fr 07:00-21:00; Sa,Su 08:00-23:00",
 *   "Mo-Th 10:00-22:00; Fr-Sa 10:00-01:00", "Mo off".
 * Anything fancier (holidays, months, comments) returns null so the page shows the raw text.
 */
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Minutes from midnight; an end before its start means the cafe closes after midnight. */
type Span = { from: number; to: number };
export type WeekHours = Span[][]; // index 0 = Monday

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

function parseDays(spec: string): number[] | null {
  const out = new Set<number>();
  for (const part of spec.split(",")) {
    const [a, b] = part.split("-").map((d) => DAYS.indexOf(d.trim() as (typeof DAYS)[number]));
    if (a < 0 || (b !== undefined && b < 0)) return null;
    if (b === undefined) out.add(a);
    else for (let i = a; ; i = (i + 1) % 7) {
      out.add(i);
      if (i === b) break;
    }
  }
  return [...out];
}

export function parseHours(raw: string | null | undefined): WeekHours | null {
  if (!raw) return null;
  const text = raw.trim();
  if (text === "24/7") return Array.from({ length: 7 }, () => [{ from: 0, to: 1440 }]);
  const week: WeekHours = Array.from({ length: 7 }, () => []);
  for (const rule of text.split(";").map((r) => r.trim()).filter(Boolean)) {
    const m = rule.match(/^(?:([A-Za-z,\- ]+?)\s+)?(off|closed|(?:\d{1,2}:\d{2}-\d{1,2}:\d{2}(?:\s*,\s*)?)+)$/);
    if (!m) return null;
    const days = m[1] ? parseDays(m[1].replace(/\s/g, "")) : [0, 1, 2, 3, 4, 5, 6];
    if (!days) return null;
    const spans = /^(off|closed)$/.test(m[2])
      ? []
      : m[2].split(",").map((s) => {
          const [f, t] = s.trim().split("-");
          return { from: toMin(f), to: toMin(t) };
        });
    for (const d of days) week[d] = spans; // later rules override earlier ones, as in OSM
  }
  return week;
}

/** Monday based weekday and minutes now, in Jakarta time. */
function jakartaNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return { day, min: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** True or false when the hours are known, null when they are not. */
export function isOpenNow(week: WeekHours | null, now = new Date()): boolean | null {
  if (!week) return null;
  const { day, min } = jakartaNow(now);
  const today = week[day].some((s) => (s.to > s.from ? min >= s.from && min < s.to : min >= s.from));
  // Spans that ran past midnight yesterday.
  const yesterday = week[(day + 6) % 7].some((s) => s.to <= s.from && min < s.to);
  return today || yesterday;
}

const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;

/** Rows for display, with consecutive days that share hours grouped: "Monday to Friday · 08.00 to 22.00". */
export function hoursRows(week: WeekHours): { days: string; hours: string; today: boolean }[] {
  const { day: todayIdx } = jakartaNow();
  const label = (spans: Span[]) =>
    spans.length ? spans.map((s) => (s.from === 0 && s.to === 1440 ? "Open 24 hours" : `${fmt(s.from)} to ${fmt(s.to)}`)).join(", ") : "Closed";
  const rows: { start: number; end: number; hours: string }[] = [];
  week.forEach((spans, i) => {
    const h = label(spans);
    const last = rows.at(-1);
    if (last && last.hours === h && last.end === i - 1) last.end = i;
    else rows.push({ start: i, end: i, hours: h });
  });
  return rows.map((r) => ({
    days:
      r.start === r.end
        ? NAMES[r.start]
        : r.end === r.start + 1
          ? `${NAMES[r.start]} and ${NAMES[r.end]}`
          : `${NAMES[r.start]} to ${NAMES[r.end]}`,
    hours: r.hours,
    today: todayIdx >= r.start && todayIdx <= r.end,
  }));
}
