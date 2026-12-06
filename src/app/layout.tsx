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
            __html: `(function(){try{if(localStorage.getItem('fieldcraft-theme-v2')==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <ThemeProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <footer className="no-print mt-20 border-t border-[#E2DDD2] bg-[#FAF8F4] pt-8 pb-14 dark:border-zinc-800/80 dark:bg-[#161614]">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-xs text-[#57534E] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-zinc-400">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono font-semibold text-[#141413] dark:text-[#F5F2EB]">
                  {SITE_CONFIG.name}
                </span>
                <span className="text-[#C6BFAF]">·</span>
                <a
                  href={SITE_CONFIG.githubRepoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-medium text-[#C2410C] hover:underline dark:text-amber-400"
                >
                  GitHub
                </a>
                <span className="text-[#C6BFAF]">·</span>
                <a href="/details/" className="font-mono hover:text-[#141413] dark:hover:text-zinc-200">
                  Details
                </a>
                <span className="text-[#C6BFAF]">·</span>
                <a href="/spec/" className="font-mono hover:text-[#141413] dark:hover:text-zinc-200">
                  Spec
                </a>
                <span className="text-[#C6BFAF]">·</span>
                <span className="font-mono text-[11px]">
                  MIT / CERN-OHL-S v2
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
