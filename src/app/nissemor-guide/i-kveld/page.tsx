"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { morgendagen } from "../_kveld/felles";
import { FØRSTE_DAG } from "@/lib/date-utils";

// Old URL kept so bookmarks still work. Client-side: «tomorrow» follows the
// time machine's localStorage override, which the server cannot see.
export default function IKveldSide() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/nissemor-guide/dag/${morgendagen() ?? FØRSTE_DAG}#kveld`);
  }, [router]);
  return null;
}
