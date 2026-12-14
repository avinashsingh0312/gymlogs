import { notFound } from "next/navigation";
import WorkoutLogger from "@/components/WorkoutLogger";
import { getExercises, getPrevious, getRecentWorkouts, getSettings, getWorkout } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workout = await getWorkout(id);
  if (!workout) notFound();
  // for a past workout, the 7-day window is the week leading up to it
  const ref = workout.finishedAt ? new Date(workout.startedAt) : new Date();
  const [exercises, settings, recent, previous] = await Promise.all([
    getExercises(),
    getSettings(),
    getRecentWorkouts(ref),
    getPrevious([...new Set(workout.exercises.map((e) => e.exerciseId))], workout._id),
  ]);
  const history = recent.filter((h) => h._id !== workout._id && h.startedAt <= (workout.finishedAt ? workout.startedAt : "9999"));
  return <WorkoutLogger initial={workout} exercises={exercises} settings={settings} history={history} previous={previous} />;
}
