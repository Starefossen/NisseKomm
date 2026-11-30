"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { effektivDag, sesongFase } from "@/lib/date-utils";
import { hentVenter, startMål } from "../start";

const SETT = "nissekomm-guide-start";

// The installed guide's start_url: «I dag» depends on the client clock
// (time machine override), so the redirect runs in the browser.
export default function IDagSide() {
  const router = useRouter();
  useEffect(() => {
    const fase = sesongFase();
    const gå = (venter: number) =>
      router.replace(startMål(fase, effektivDag(), venter));
    // Only the first open of a session goes to the queue: «I dag» in the menu must still work.
    if (fase === "advent" || sessionStorage.getItem(SETT)) return gå(0);
    void hentVenter().then((n) => {
      // Not logged in yet (null): ask again after the login.
      if (n !== null) sessionStorage.setItem(SETT, "1");
      gå(n ?? 0);
    });
  }, [router]);
  return null;
}
