export const EFFORT_LEVELS = [
  { id: 'low', label: 'Low', hint: 'Fast & concise' },
  { id: 'medium', label: 'Medium', hint: 'Balanced depth' },
  { id: 'high', label: 'High', hint: 'Deep reasoning' }
];

export function getEffortConfig(levelId) {
  return EFFORT_LEVELS.find((l) => l.id === levelId) || EFFORT_LEVELS[1];
}
