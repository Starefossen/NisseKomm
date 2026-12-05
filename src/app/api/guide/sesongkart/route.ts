import type { NextRequest } from "next/server";
import { authorizeMedia } from "@/lib/media-server";
import { sesongLinje } from "@/lib/guide-sesong";
import { hentGrunnlag, sesongBilde } from "@/lib/framdrift";
import { getStore } from "@/lib/db";

/** Season map for the parent guide; with the kids' real progress; codes only with ?fasit=1 (parent only, lan). */
export async function GET(req: NextRequest) {
  const denied = await authorizeMedia(req);
  if (denied) return denied;
  const { state, hendelser } = await hentGrunnlag(getStore());
  return Response.json({
    ...sesongLinje(req.nextUrl.searchParams.get("fasit") === "1"),
    framdrift: sesongBilde(state, hendelser),
  });
}
