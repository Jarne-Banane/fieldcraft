import type { Metadata } from "next";
import "./globals.css";
import { SITE_CONFIG } from "@/config/site";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: `${SITE_CONFIG.name} / Open Building Atlas — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.subtitle,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('fieldcraft-theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <ThemeProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <footer className="no-print mt-16 border-t border-zinc-200 bg-white/75 pt-8 pb-16 dark:border-zinc-800/80 dark:bg-zinc-950/75">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-zinc-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                  {SITE_CONFIG.name} / Open Building Atlas
                </span>
                <span>·</span>
                <a
                  href={SITE_CONFIG.githubRepoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-semibold text-amber-700 underline dark:text-amber-400"
                >
                  GitHub Repository
                </a>
                <span>·</span>
                <span className="font-mono text-[11px]">
                  MIT (Code) / CERN-OHL-S v2 (Plans &amp; 3D Models)
                </span>
              </div>
              <p className="max-w-xl sm:text-right">{SITE_CONFIG.footerNote}</p>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
