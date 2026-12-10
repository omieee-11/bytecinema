import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { useEffect } from "react";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import NotFound from "@/components/NotFound";
import { AuthProvider } from "@/lib/auth/provider";
import { useVault } from "@/lib/vault";
import appCss from "../styles.css?url";

function VaultBoot() {
  const init = useVault((state) => state.init);
  useEffect(() => {
    void init();
  }, [init]);
  return null;
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "StreamVault" },
      {
        name: "description",
        content: "StreamVault — a private cinema, open to everyone. Watch videos in your browser. Downloads disabled.",
      },
      { name: "theme-color", content: "#000000" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: () => (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <VaultBoot />
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
  notFoundComponent: NotFound,
});
