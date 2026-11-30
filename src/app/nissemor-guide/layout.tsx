import type { Metadata, Viewport } from "next";
import { PwaRegistrering } from "./pwa";

export const metadata: Metadata = {
  title: "Nissemor-guiden",
  manifest: "/nissemor-guide/manifest.webmanifest",
  icons: { apple: "/nissemor-guide/ikon-180.png" },
  appleWebApp: {
    capable: true,
    title: "Nissemor-guiden",
    statusBarStyle: "black-translucent",
  },
};

// Same as --varm-bg in globals.css (a manifest/meta value cannot read a CSS variable).
// `cover` + black-translucent: the installed PWA draws under the iPhone status bar and
// home indicator, so the layout below pads with the safe-area insets (0 in a browser tab).
export const viewport: Viewport = {
  themeColor: "#120c08",
  viewportFit: "cover",
};

export default function GuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] print:p-0">
      {/* Opaque band behind the status bar, so scrolled text never shows through the clock. */}
      <div className="fixed top-0 inset-x-0 z-[900] h-[env(safe-area-inset-top)] bg-(--dark-crt) print:hidden" />
      {children}
      <PwaRegistrering />
    </div>
  );
}
