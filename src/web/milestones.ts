/**
 * Soviet track milestone captions — shared by the board track, the milestone
 * popup queue in the session store, and the web UI tests (kit page 2 names).
 */

export const MILESTONES: readonly { space: number; name: string }[] = [
  { space: 3, name: 'Gagarin orbits' },
  { space: 6, name: 'Titov' },
  { space: 9, name: 'Tereshkova' },
  { space: 12, name: 'Leonov spacewalk' },
  { space: 15, name: 'Voskhod' },
  { space: 18, name: 'Luna 9' },
  { space: 21, name: 'Zond flyby' },
  { space: 24, name: 'Soyuz docking' },
  { space: 27, name: 'Luna 16' },
  { space: 30, name: 'Lunokhod' },
  { space: 33, name: 'Soviet lunar orbit' },
  { space: 36, name: 'Soviet moon landing' },
];

/** Name for a track space, with a stable fallback for tuning overrides. */
export function milestoneName(space: number): string {
  return MILESTONES.find((milestone) => milestone.space === space)?.name ?? `Milestone ${space}`;
}
