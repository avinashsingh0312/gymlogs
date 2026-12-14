export type Muscle =
  | "chest"
  | "lats"
  | "upper_back"
  | "traps"
  | "front_delts"
  | "side_delts"
  | "rear_delts"
  | "biceps"
  | "triceps"
  | "forearms"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "adductors"
  | "calves"
  | "abs"
  | "lower_back";

export type Pattern =
  | "horizontal_press"
  | "incline_press"
  | "decline_press"
  | "vertical_press"
  | "chest_fly"
  | "dip"
  | "vertical_pull"
  | "horizontal_row"
  | "pullover"
  | "shrug"
  | "lateral_raise"
  | "front_raise"
  | "rear_delt"
  | "upright_row"
  | "curl"
  | "hammer_curl"
  | "triceps_overhead"
  | "triceps_pushdown"
  | "triceps_extension"
  | "squat"
  | "leg_press"
  | "lunge"
  | "knee_extension"
  | "hinge"
  | "knee_flexion"
  | "hip_thrust"
  | "hip_abduction"
  | "hip_adduction"
  | "back_extension"
  | "calf_raise"
  | "core_flexion"
  | "core_stability"
  | "core_rotation"
  | "wrist"
  | "other";

export type Equipment =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "cable"
  | "bodyweight"
  | "smith"
  | "kettlebell"
  | "band"
  | "other";

export interface Exercise {
  _id: string;
  name: string;
  equipment: Equipment;
  primary: Muscle[];
  secondary: Muscle[];
  pattern: Pattern;
  custom?: boolean;
  createdAt?: string;
}

export type SetType = "warmup" | "working" | "drop" | "failure";
export type Intensity = "easy" | "moderate" | "tough";

export interface RoutineSet {
  key: string;
  type: SetType;
  targetWeight: number | null;
  targetReps: number | null;
}

export interface RoutineExercise {
  key: string;
  exerciseId: string;
  note: string;
  sets: RoutineSet[];
}

export interface Routine {
  _id: string;
  name: string;
  notes: string;
  timesPerWeek: number;
  exercises: RoutineExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSet {
  key: string;
  type: SetType;
  weight: number | null;
  reps: number | null;
  intensity: Intensity | null;
  comment: string;
  done: boolean;
}

export interface WorkoutExercise {
  key: string;
  exerciseId: string;
  note: string;
  sets: WorkoutSet[];
}

export interface Workout {
  _id: string;
  name: string;
  routineId: string | null;
  startedAt: string;
  finishedAt: string | null;
  notes: string;
  exercises: WorkoutExercise[];
}

export interface MuscleLimit {
  min: number;
  max: number;
}

export interface Settings {
  _id: "settings";
  limits: Record<Muscle, MuscleLimit>;
  secondaryFactor: number; // how much a set counts for a secondary muscle
  patternSessionLimit: number; // warn when the same movement pattern would be trained in more sessions than this in 7 days
}

/** What the last session of an exercise looked like (shown while logging). */
export interface PreviousPerformance {
  workoutId: string;
  workoutName: string;
  date: string;
  note: string;
  sets: WorkoutSet[];
}
