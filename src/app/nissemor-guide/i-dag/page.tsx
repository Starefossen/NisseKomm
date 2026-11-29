"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { effektivDag, FØRSTE_DAG, sesongFase } from "@/lib/date-utils";

// The installed guide's start_url: «I dag» depends on the client clock
// (time machine override), so the redirect runs in the browser.
export default function IDagSide() {
  const router = useRouter();
  useEffect(() => {
    const fase = sesongFase();
    const mål =
      fase === "før"
        ? "/nissemor-guide/forberedelser"
        : `/nissemor-guide/dag/${fase === "advent" ? effektivDag() : FØRSTE_DAG}`;
    router.replace(mål);
  }, [router]);
  return null;
}
