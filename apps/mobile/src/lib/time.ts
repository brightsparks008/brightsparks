export function formatDuration(durationMs: number) {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export type GreetingPeriod = "Morning" | "Afternoon" | "Evening";

export function getGreetingPeriod(date = new Date()): GreetingPeriod {
  const hour = date.getHours();

  if (hour < 12) {
    return "Morning";
  }

  if (hour < 18) {
    return "Afternoon";
  }

  return "Evening";
}

export function getMillisecondsUntilNextGreetingPeriod(date = new Date()): number {
  const nextBoundary = new Date(date);

  if (date.getHours() < 12) {
    nextBoundary.setHours(12, 0, 0, 0);
  } else if (date.getHours() < 18) {
    nextBoundary.setHours(18, 0, 0, 0);
  } else {
    nextBoundary.setDate(date.getDate() + 1);
    nextBoundary.setHours(0, 0, 0, 0);
  }

  return Math.max(1000, nextBoundary.getTime() - date.getTime());
}

