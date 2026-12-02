// Pri preverjanju znanja ima igralec 5 minut; nekaj sekund rezerve pokrije zakasnitev omrežja
export const EXAM_DURATION_MS = 5 * 60 * 1000;
const EXAM_GRACE_MS = 10 * 1000;

export const isExamExpired = (startedAt: Date, now: Date) =>
  now.getTime() > startedAt.getTime() + EXAM_DURATION_MS + EXAM_GRACE_MS;
