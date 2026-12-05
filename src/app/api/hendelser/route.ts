/**
 * POST {hendelser: [...]}: engagement events from a screen (kid or parent
 *   session), at most 50 per call and 30 calls a minute per session.
 *   204 (also when the store is down: the game never waits on this), or
 *   400 (unknown type or id: the whole batch), 401, 413, 429.
 * GET ?dag=&type=&siden=&grense=: raw events, newest first, at most 500
 *   (parent session or parent Bearer, lan). Kids never read them.
 */
import type { NextRequest } from "next/server";
import { hasRole, jsonError, readJsonBody, sessionId } from "@/lib/auth";
import { getStore } from "@/lib/db";
import {
  MAKS_KALL_PER_MIN,
  renskBunt,
  serverDag,
  skrivHendelser,
} from "@/lib/hendelser";
import { authorizeMedia } from "@/lib/media-server";
import { SEASON } from "@/lib/storage-adapter";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // Parent first: a guide device may hold both cookies, and only a parent may note a hint.
  const rolle = (await hasRole(request, "parent"))
    ? "parent"
    : (await hasRole(request, "kid"))
      ? "kid"
      : null;
  if (!rolle) return jsonError("Ikke innlogget", 401);
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  const store = getStore();
  try {
    if (
      (await store.hit(`hendelser:${sessionId(request)}`, 60_000)) >
      MAKS_KALL_PER_MIN
    )
      return jsonError("For mange", 429);
  } catch (e) {
    console.warn("[hendelser] teller feilet", e);
    return new Response(null, { status: 204 });
  }
  let dag = 0;
  try {
    dag = serverDag(await store.getState());
  } catch (e) {
    console.warn("[hendelser] fant ikke dagen", e);
    return new Response(null, { status: 204 });
  }
  const liste = renskBunt(body, rolle, dag);
  if (liste === 400) return jsonError("Ugyldig forespørsel", 400);
  if (liste === 413) return jsonError("For mange hendelser", 413);
  await skrivHendelser(store, liste);
  return new Response(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  const denied = await authorizeMedia(request);
  if (denied) return denied;
  const p = request.nextUrl.searchParams;
  const tall = (k: string) => (p.has(k) ? Number(p.get(k)) : undefined);
  const dag = Number.isInteger(tall("dag")) ? tall("dag") : undefined;
  const siden = p.get("siden");
  return Response.json(
    await getStore().lesHendelser({
      sesong: SEASON,
      fraDag: dag,
      tilDag: dag,
      type: p.get("type") ?? undefined,
      siden:
        siden && !isNaN(Date.parse(siden))
          ? new Date(siden).toISOString()
          : undefined,
      grense: Math.min(Math.max(1, tall("grense") ?? 500), 500) || 500,
    }),
  );
}
