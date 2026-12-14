import { notFound } from "next/navigation";
import RoutineEditor from "@/components/RoutineEditor";
import { getExercises, getRecentWorkouts, getRoutine, getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function EditRoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [routine, exercises, settings, history] = await Promise.all([getRoutine(id), getExercises(), getSettings(), getRecentWorkouts()]);
  if (!routine) notFound();
  return <RoutineEditor initial={routine} exercises={exercises} settings={settings} history={history} />;
}
