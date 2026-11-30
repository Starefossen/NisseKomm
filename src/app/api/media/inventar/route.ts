import type { NextRequest } from "next/server";
import { inventar } from "@/lib/ko-server";
import { authorizeMedia } from "@/lib/media-server";

export async function GET(req: NextRequest) {
  return (await authorizeMedia(req)) ?? Response.json(await inventar());
}
