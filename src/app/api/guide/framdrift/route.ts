import type { NextRequest } from "next/server";
import { authorizeMedia } from "@/lib/media-server";
import { dagBilde, hentGrunnlag } from "@/lib/framdrift";
import { getStore } from "@/lib/db";
import { FØRSTE_DAG } from "@/lib/date-utils";

/** GET ?dag=N: the four evening questions for day N (parent only, lan). */
export async function GET(req: NextRequest) {
  const denied = await authorizeMedia(req);
  if (denied) return denied;
  const dag = Number(req.nextUrl.searchParams.get("dag"));
  if (!Number.isInteger(dag) || dag < FØRSTE_DAG || dag > 24)
    return Response.json({ error: "Ugyldig dag" }, { status: 400 });
  const { state, hendelser } = await hentGrunnlag(getStore());
  return Response.json(dagBilde(state, hendelser, dag));
}
