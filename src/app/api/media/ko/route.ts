import type { NextRequest } from "next/server";
import { koServer } from "@/lib/ko-server";
import { authorizeMedia } from "@/lib/media-server";

/** The queue's server half: budget, duplicate files and image job ids (assets/ only exists in a checkout). */
export async function GET(req: NextRequest) {
  return (await authorizeMedia(req)) ?? Response.json(await koServer());
}
