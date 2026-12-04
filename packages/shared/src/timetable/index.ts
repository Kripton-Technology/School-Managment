export interface TimetableSlotLike {
  id?: string;
  classId: string;
  teacherId?: string | null;
  dayOfWeek: number;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function hasTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = toMinutes(startA);
  const a2 = toMinutes(endA);
  const b1 = toMinutes(startB);
  const b2 = toMinutes(endB);
  return a1 < b2 && b1 < a2;
}

export function detectTimetableClash(
  existing: TimetableSlotLike[],
  candidate: TimetableSlotLike
): { clash: boolean; reason?: string } {
  if (toMinutes(candidate.startTime) >= toMinutes(candidate.endTime)) {
    return { clash: true, reason: "End time must be after start time." };
  }

  for (const slot of existing) {
    if (slot.id && candidate.id && slot.id === candidate.id) continue;
    if (slot.dayOfWeek !== candidate.dayOfWeek) continue;

    if (
      hasTimeOverlap(
        slot.startTime,
        slot.endTime,
        candidate.startTime,
        candidate.endTime
      )
    ) {
      if (slot.classId === candidate.classId) {
        return {
          clash: true,
          reason: `Class already has a lesson from ${slot.startTime} to ${slot.endTime}.`,
        };
      }
      if (
        candidate.teacherId &&
        slot.teacherId &&
        slot.teacherId === candidate.teacherId
      ) {
        return {
          clash: true,
          reason: `Teacher is already scheduled from ${slot.startTime} to ${slot.endTime}.`,
        };
      }
    }
  }

  return { clash: false };
}
