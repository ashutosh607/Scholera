// Course facts store a date and a human-readable time. Respect the supported IST
// time labels; date-only facts remain upcoming through the end of their day.
export function deadlineTime(fact) {
  const match = /(?:Before )?(\d{1,2}):(\d{2}) (AM|PM) IST/i.exec(fact.timeLabel || "");
  if (match) {
    const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
    return Date.parse(`${fact.value}T${String(hour).padStart(2, "0")}:${match[2]}:00+05:30`);
  }
  return Date.parse(`${fact.value}T23:59:59+05:30`);
}


export function formatStudyTime(minutes) {
  const rounded = Math.ceil(minutes);
  const hours = Math.floor(rounded / 60);
  return hours ? `${hours} hr${hours === 1 ? "" : "s"}${rounded % 60 ? ` ${rounded % 60} min` : ""}` : `${rounded} min`;
}

