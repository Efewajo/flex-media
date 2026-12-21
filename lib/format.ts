const dateFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

/** "14 November 2026" */
export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

/** 1536 -> "1.5 KB", 734003200 -> "700 MB" */
export function formatBytes(bytes: number) {
  const units = ["bytes", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = value >= 100 || unit === 0 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

/** 250000 -> "₦250,000"; null -> "₦___" (placeholder) */
export function formatNaira(amount: number | null) {
  if (amount === null) return "₦___";
  return `₦${amount.toLocaleString("en-NG")}`;
}
