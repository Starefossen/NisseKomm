import type { NextRequest } from "next/server";
import { venterIds } from "@/lib/ko-server";
import { authorizeMedia } from "@/lib/media-server";

/** How many elements wait on the parents in Gjennomgang (the start page asks). */
export async function GET(req: NextRequest) {
  return (
    (await authorizeMedia(req)) ??
    Response.json({ n: (await venterIds()).length })
  );
}
