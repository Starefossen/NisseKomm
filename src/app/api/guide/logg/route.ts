/**
 * Season log: Hans' notes on how each day went (not a media verdict).
 * GET ?dag=N or all, newest first: parent session or parent Bearer (lan mode).
 * POST {dag, tekst, tags?}: parent session only, same-origin, 16 KB. Days FØRSTE_DAG–24.
 */
import type { NextRequest } from "next/server";
import { hasRole, jsonError, readJsonBody } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { isLanMode } from "@/lib/mode";
import { authorizeMedia } from "@/lib/media-server";
import { gyldigDag, lagrePost, lesLogg, renskPost } from "@/lib/sesonglogg";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const denied = await authorizeMedia(request);
  if (denied) return denied;
  const q = request.nextUrl.searchParams.get("dag");
  if (q !== null && !gyldigDag(Number(q))) return jsonError("Ugyldig dag", 400);
  return Response.json(
    await lesLogg(getStore(), q === null ? undefined : Number(q)),
  );
}

export async function POST(request: NextRequest) {
  if (!isLanMode()) return new Response("Ikke funnet", { status: 404 });
  if (!(await hasRole(request, "parent")))
    return jsonError(
      "Krever forelder",
      (await hasRole(request, "kid")) ? 403 : 401,
    );
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  const p = renskPost(body);
  if (!p) return jsonError("Ugyldig forespørsel", 400);
  await lagrePost(getStore(), p);
  return Response.json(p);
}
