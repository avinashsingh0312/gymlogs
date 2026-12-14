import RoutineEditor from "@/components/RoutineEditor";
import { getExercises, getRecentWorkouts, getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function NewRoutinePage() {
  const [exercises, settings, history] = await Promise.all([getExercises(), getSettings(), getRecentWorkouts()]);
  return <RoutineEditor initial={null} exercises={exercises} settings={settings} history={history} />;
}
