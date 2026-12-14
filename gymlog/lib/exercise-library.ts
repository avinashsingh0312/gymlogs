import type { Equipment, Exercise, Muscle, Pattern } from "./types";

type Row = [id: string, name: string, equipment: Equipment, pattern: Pattern, primary: Muscle[], secondary: Muscle[]];

/**
 * Built-in exercise library. Each exercise is tagged with the muscles it trains
 * (primary counts as 1 set, secondary as half a set by default) and a movement
 * pattern, which is what the redundancy checks compare.
 */
const ROWS: Row[] = [
  // Chest
  ["bench-press-barbell", "Bench Press (Barbell)", "barbell", "horizontal_press", ["chest"], ["front_delts", "triceps"]],
  ["bench-press-dumbbell", "Bench Press (Dumbbell)", "dumbbell", "horizontal_press", ["chest"], ["front_delts", "triceps"]],
  ["bench-press-smith", "Bench Press (Smith)", "smith", "horizontal_press", ["chest"], ["front_delts", "triceps"]],
  ["chest-press-machine", "Chest Press (Machine)", "machine", "horizontal_press", ["chest"], ["front_delts", "triceps"]],
  ["incline-bench-press-barbell", "Incline Bench Press (Barbell)", "barbell", "incline_press", ["chest"], ["front_delts", "triceps"]],
  ["incline-bench-press-dumbbell", "Incline Bench Press (Dumbbell)", "dumbbell", "incline_press", ["chest"], ["front_delts", "triceps"]],
  ["incline-press-smith", "Incline Press (Smith)", "smith", "incline_press", ["chest"], ["front_delts", "triceps"]],
  ["incline-chest-press-machine", "Incline Chest Press (Machine)", "machine", "incline_press", ["chest"], ["front_delts", "triceps"]],
  ["decline-bench-press-barbell", "Decline Bench Press (Barbell)", "barbell", "decline_press", ["chest"], ["triceps", "front_delts"]],
  ["push-up", "Push-up", "bodyweight", "horizontal_press", ["chest"], ["front_delts", "triceps", "abs"]],
  ["chest-fly-dumbbell", "Chest Fly (Dumbbell)", "dumbbell", "chest_fly", ["chest"], ["front_delts"]],
  ["pec-deck", "Pec Deck / Machine Fly", "machine", "chest_fly", ["chest"], ["front_delts"]],
  ["cable-crossover", "Cable Crossover", "cable", "chest_fly", ["chest"], ["front_delts"]],
  ["low-to-high-cable-fly", "Low-to-High Cable Fly", "cable", "chest_fly", ["chest"], ["front_delts"]],
  ["chest-dip", "Dip (Chest)", "bodyweight", "dip", ["chest", "triceps"], ["front_delts"]],

  // Back
  ["pull-up", "Pull-up", "bodyweight", "vertical_pull", ["lats"], ["biceps", "upper_back", "forearms"]],
  ["chin-up", "Chin-up", "bodyweight", "vertical_pull", ["lats", "biceps"], ["upper_back", "forearms"]],
  ["lat-pulldown-wide", "Lat Pulldown (Wide Grip)", "cable", "vertical_pull", ["lats"], ["biceps", "upper_back"]],
  ["lat-pulldown-close", "Lat Pulldown (Close Grip)", "cable", "vertical_pull", ["lats"], ["biceps", "upper_back"]],
  ["assisted-pull-up", "Assisted Pull-up (Machine)", "machine", "vertical_pull", ["lats"], ["biceps", "upper_back"]],
  ["barbell-row", "Bent Over Row (Barbell)", "barbell", "horizontal_row", ["upper_back", "lats"], ["biceps", "rear_delts", "lower_back"]],
  ["dumbbell-row", "One-Arm Row (Dumbbell)", "dumbbell", "horizontal_row", ["lats", "upper_back"], ["biceps", "rear_delts"]],
  ["seated-cable-row", "Seated Cable Row", "cable", "horizontal_row", ["upper_back", "lats"], ["biceps", "rear_delts"]],
  ["chest-supported-row", "Chest-Supported Row (Machine)", "machine", "horizontal_row", ["upper_back", "lats"], ["biceps", "rear_delts"]],
  ["t-bar-row", "T-Bar Row", "barbell", "horizontal_row", ["upper_back", "lats"], ["biceps", "rear_delts", "lower_back"]],
  ["straight-arm-pulldown", "Straight-Arm Pulldown", "cable", "pullover", ["lats"], []],
  ["dumbbell-pullover", "Pullover (Dumbbell)", "dumbbell", "pullover", ["lats"], ["chest"]],
  ["shrug-barbell", "Shrug (Barbell)", "barbell", "shrug", ["traps"], ["forearms"]],
  ["shrug-dumbbell", "Shrug (Dumbbell)", "dumbbell", "shrug", ["traps"], ["forearms"]],

  // Shoulders
  ["overhead-press-barbell", "Overhead Press (Barbell)", "barbell", "vertical_press", ["front_delts"], ["side_delts", "triceps", "upper_back"]],
  ["shoulder-press-dumbbell", "Shoulder Press (Dumbbell)", "dumbbell", "vertical_press", ["front_delts"], ["side_delts", "triceps"]],
  ["shoulder-press-machine", "Shoulder Press (Machine)", "machine", "vertical_press", ["front_delts"], ["side_delts", "triceps"]],
  ["arnold-press", "Arnold Press (Dumbbell)", "dumbbell", "vertical_press", ["front_delts"], ["side_delts", "triceps"]],
  ["lateral-raise-dumbbell", "Lateral Raise (Dumbbell)", "dumbbell", "lateral_raise", ["side_delts"], ["traps"]],
  ["lateral-raise-cable", "Lateral Raise (Cable)", "cable", "lateral_raise", ["side_delts"], ["traps"]],
  ["lateral-raise-machine", "Lateral Raise (Machine)", "machine", "lateral_raise", ["side_delts"], []],
  ["front-raise-dumbbell", "Front Raise (Dumbbell)", "dumbbell", "front_raise", ["front_delts"], []],
  ["upright-row", "Upright Row", "barbell", "upright_row", ["side_delts", "traps"], ["biceps"]],
  ["reverse-pec-deck", "Reverse Pec Deck", "machine", "rear_delt", ["rear_delts"], ["upper_back"]],
  ["rear-delt-fly-dumbbell", "Rear Delt Fly (Dumbbell)", "dumbbell", "rear_delt", ["rear_delts"], ["upper_back"]],
  ["face-pull", "Face Pull", "cable", "rear_delt", ["rear_delts"], ["upper_back", "traps"]],

  // Arms
  ["barbell-curl", "Bicep Curl (Barbell)", "barbell", "curl", ["biceps"], ["forearms"]],
  ["ez-bar-curl", "EZ-Bar Curl", "barbell", "curl", ["biceps"], ["forearms"]],
  ["dumbbell-curl", "Bicep Curl (Dumbbell)", "dumbbell", "curl", ["biceps"], ["forearms"]],
  ["incline-dumbbell-curl", "Incline Curl (Dumbbell)", "dumbbell", "curl", ["biceps"], []],
  ["preacher-curl", "Preacher Curl", "machine", "curl", ["biceps"], []],
  ["cable-curl", "Bicep Curl (Cable)", "cable", "curl", ["biceps"], ["forearms"]],
  ["hammer-curl", "Hammer Curl (Dumbbell)", "dumbbell", "hammer_curl", ["biceps", "forearms"], []],
  ["triceps-pushdown-rope", "Triceps Pushdown (Rope)", "cable", "triceps_pushdown", ["triceps"], []],
  ["triceps-pushdown-bar", "Triceps Pushdown (Bar)", "cable", "triceps_pushdown", ["triceps"], []],
  ["overhead-triceps-extension-cable", "Overhead Triceps Extension (Cable)", "cable", "triceps_overhead", ["triceps"], []],
  ["overhead-triceps-extension-dumbbell", "Overhead Triceps Extension (Dumbbell)", "dumbbell", "triceps_overhead", ["triceps"], []],
  ["skull-crusher", "Skull Crusher (EZ-Bar)", "barbell", "triceps_extension", ["triceps"], []],
  ["close-grip-bench-press", "Close-Grip Bench Press", "barbell", "horizontal_press", ["triceps", "chest"], ["front_delts"]],
  ["triceps-dip", "Dip (Triceps / Bench)", "bodyweight", "dip", ["triceps"], ["chest", "front_delts"]],
  ["wrist-curl", "Wrist Curl", "dumbbell", "wrist", ["forearms"], []],

  // Legs
  ["back-squat", "Squat (Barbell)", "barbell", "squat", ["quads", "glutes"], ["adductors", "lower_back"]],
  ["front-squat", "Front Squat (Barbell)", "barbell", "squat", ["quads"], ["glutes", "abs"]],
  ["hack-squat", "Hack Squat (Machine)", "machine", "squat", ["quads"], ["glutes"]],
  ["smith-squat", "Squat (Smith)", "smith", "squat", ["quads", "glutes"], ["adductors"]],
  ["goblet-squat", "Goblet Squat", "dumbbell", "squat", ["quads"], ["glutes", "adductors"]],
  ["leg-press", "Leg Press", "machine", "leg_press", ["quads", "glutes"], ["adductors"]],
  ["bulgarian-split-squat", "Bulgarian Split Squat", "dumbbell", "lunge", ["quads", "glutes"], ["adductors"]],
  ["walking-lunge", "Walking Lunge (Dumbbell)", "dumbbell", "lunge", ["quads", "glutes"], ["adductors"]],
  ["leg-extension", "Leg Extension (Machine)", "machine", "knee_extension", ["quads"], []],
  ["deadlift", "Deadlift (Barbell)", "barbell", "hinge", ["glutes", "hamstrings", "lower_back"], ["upper_back", "traps", "forearms", "quads"]],
  ["romanian-deadlift", "Romanian Deadlift (Barbell)", "barbell", "hinge", ["hamstrings", "glutes"], ["lower_back", "forearms"]],
  ["romanian-deadlift-dumbbell", "Romanian Deadlift (Dumbbell)", "dumbbell", "hinge", ["hamstrings", "glutes"], ["lower_back", "forearms"]],
  ["good-morning", "Good Morning", "barbell", "hinge", ["hamstrings", "lower_back"], ["glutes"]],
  ["lying-leg-curl", "Lying Leg Curl (Machine)", "machine", "knee_flexion", ["hamstrings"], ["calves"]],
  ["seated-leg-curl", "Seated Leg Curl (Machine)", "machine", "knee_flexion", ["hamstrings"], []],
  ["hip-thrust", "Hip Thrust (Barbell)", "barbell", "hip_thrust", ["glutes"], ["hamstrings"]],
  ["glute-bridge", "Glute Bridge", "bodyweight", "hip_thrust", ["glutes"], ["hamstrings"]],
  ["hip-abduction-machine", "Hip Abduction (Machine)", "machine", "hip_abduction", ["glutes"], []],
  ["hip-adduction-machine", "Hip Adduction (Machine)", "machine", "hip_adduction", ["adductors"], []],
  ["back-extension", "Back Extension (45°)", "bodyweight", "back_extension", ["lower_back", "glutes"], ["hamstrings"]],
  ["standing-calf-raise", "Standing Calf Raise", "machine", "calf_raise", ["calves"], []],
  ["seated-calf-raise", "Seated Calf Raise", "machine", "calf_raise", ["calves"], []],
  ["calf-press-leg-press", "Calf Press (Leg Press)", "machine", "calf_raise", ["calves"], []],

  // Core
  ["crunch", "Crunch", "bodyweight", "core_flexion", ["abs"], []],
  ["cable-crunch", "Cable Crunch", "cable", "core_flexion", ["abs"], []],
  ["hanging-leg-raise", "Hanging Leg Raise", "bodyweight", "core_flexion", ["abs"], ["forearms"]],
  ["plank", "Plank", "bodyweight", "core_stability", ["abs"], []],
  ["ab-wheel", "Ab Wheel Rollout", "other", "core_stability", ["abs"], ["lats"]],
  ["russian-twist", "Russian Twist", "bodyweight", "core_rotation", ["abs"], []],
  ["cable-woodchop", "Cable Woodchop", "cable", "core_rotation", ["abs"], []],
];

export const EXERCISE_LIBRARY: Exercise[] = ROWS.map(([_id, name, equipment, pattern, primary, secondary]) => ({
  _id,
  name,
  equipment,
  pattern,
  primary,
  secondary,
}));
