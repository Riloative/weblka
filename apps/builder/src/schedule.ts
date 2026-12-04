/** Milliseconds from `now` until the next HH:MM on the clock of `timeZone`. */
export function msUntil(hhmm: string, timeZone: string, now: Date): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!m) throw new Error("time of day must look like 00:05");
  const target = Number(m[1]) * 60 + Number(m[2]);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const nowSec = get("hour") * 3600 + get("minute") * 60 + get("second");
  let diff = target * 60 - nowSec;
  if (diff <= 0) diff += 24 * 3600;
  // On the two days a year when the clocks change this is off by an hour, once. Good enough for a nightly rebuild.
  return diff * 1000 - now.getMilliseconds();
}
