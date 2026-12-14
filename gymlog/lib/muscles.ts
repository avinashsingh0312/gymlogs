import type { Muscle, MuscleLimit, Pattern, Settings, SetType, Intensity, Equipment } from "./types";

export const MUSCLES: { id: Muscle; label: string; group: string }[] = [
  { id: "chest", label: "Chest", group: "Push" },
  { id: "front_delts", label: "Front delts", group: "Push" },
  { id: "side_delts", label: "Side delts", group: "Push" },
  { id: "triceps", label: "Triceps", group: "Push" },
  { id: "lats", label: "Lats", group: "Pull" },
  { id: "upper_back", label: "Upper back", group: "Pull" },
  { id: "traps", label: "Traps", group: "Pull" },
  { id: "rear_delts", label: "Rear delts", group: "Pull" },
  { id: "biceps", label: "Biceps", group: "Pull" },
  { id: "forearms", label: "Forearms", group: "Pull" },
  { id: "quads", label: "Quads", group: "Legs" },
  { id: "hamstrings", label: "Hamstrings", group: "Legs" },
  { id: "glutes", label: "Glutes", group: "Legs" },
  { id: "adductors", label: "Adductors", group: "Legs" },
  { id: "calves", label: "Calves", group: "Legs" },
  { id: "abs", label: "Abs", group: "Core" },
  { id: "lower_back", label: "Lower back", group: "Core" },
];

export const MUSCLE_LABEL: Record<Muscle, string> = Object.fromEntries(
  MUSCLES.map((m) => [m.id, m.label]),
) as Record<Muscle, string>;

/**
 * Common evidence-based defaults: roughly 10–20 hard sets per muscle per week for
 * the big movers. Smaller muscles that already get a lot of indirect work from
 * compound lifts (front delts, forearms, lower back) have a min of 0.
 * All of these can be changed on the Settings page.
 */
export const DEFAULT_LIMITS: Record<Muscle, MuscleLimit> = {
  chest: { min: 10, max: 20 },
  front_delts: { min: 0, max: 16 },
  side_delts: { min: 8, max: 20 },
  triceps: { min: 6, max: 18 },
  lats: { min: 10, max: 20 },
  upper_back: { min: 10, max: 20 },
  traps: { min: 0, max: 16 },
  rear_delts: { min: 6, max: 18 },
  biceps: { min: 6, max: 18 },
  forearms: { min: 0, max: 14 },
  quads: { min: 10, max: 20 },
  hamstrings: { min: 8, max: 18 },
  glutes: { min: 8, max: 20 },
  adductors: { min: 0, max: 14 },
  calves: { min: 6, max: 16 },
  abs: { min: 0, max: 16 },
  lower_back: { min: 0, max: 12 },
};

export const DEFAULT_SETTINGS: Settings = {
  _id: "settings",
  limits: DEFAULT_LIMITS,
  secondaryFactor: 0.5,
  patternSessionLimit: 2,
};

export const PATTERN_LABEL: Record<Pattern, string> = {
  horizontal_press: "Flat press",
  incline_press: "Incline press",
  decline_press: "Decline press",
  vertical_press: "Overhead press",
  chest_fly: "Chest fly",
  dip: "Dip",
  vertical_pull: "Vertical pull",
  horizontal_row: "Row",
  pullover: "Pullover",
  shrug: "Shrug",
  lateral_raise: "Lateral raise",
  front_raise: "Front raise",
  rear_delt: "Rear delt fly",
  upright_row: "Upright row",
  curl: "Curl",
  hammer_curl: "Hammer / neutral curl",
  triceps_overhead: "Overhead triceps",
  triceps_pushdown: "Triceps pushdown",
  triceps_extension: "Lying triceps extension",
  squat: "Squat",
  leg_press: "Leg press",
  lunge: "Lunge / split squat",
  knee_extension: "Leg extension",
  hinge: "Hip hinge",
  knee_flexion: "Leg curl",
  hip_thrust: "Hip thrust / bridge",
  hip_abduction: "Hip abduction",
  hip_adduction: "Hip adduction",
  back_extension: "Back extension",
  calf_raise: "Calf raise",
  core_flexion: "Crunch / leg raise",
  core_stability: "Plank / anti-extension",
  core_rotation: "Rotation",
  wrist: "Wrist curl",
  other: "Other",
};

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbell",
  machine: "Machine",
  cable: "Cable",
  bodyweight: "Bodyweight",
  smith: "Smith machine",
  kettlebell: "Kettlebell",
  band: "Band",
  other: "Other",
};

export const SET_TYPE_LABEL: Record<SetType, string> = {
  warmup: "W",
  working: "",
  drop: "D",
  failure: "F",
};

export const SET_TYPE_NAME: Record<SetType, string> = {
  warmup: "Warm-up",
  working: "Working",
  drop: "Drop set",
  failure: "Failure",
};

export const INTENSITY_LABEL: Record<Intensity, string> = {
  easy: "Easy",
  moderate: "Moderate",
  tough: "Tough",
};

/** Warm-up sets are ignored for weekly volume; every other set type counts the same. */
export function countsForVolume(type: SetType) {
  return type !== "warmup";
}
