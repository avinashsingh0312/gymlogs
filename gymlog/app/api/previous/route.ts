import { getPrevious } from "@/lib/data";
import { handle, ok } from "@/lib/api";

/** GET /api/previous?ids=a,b&exclude=workoutId -> last session of each exercise */
export function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url);
    const ids = (url.searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 60);
    const exclude = url.searchParams.get("exclude") ?? undefined;
    return ok(await getPrevious(ids, exclude));
  });
}
