import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "./studio.css";
import "./desert.css";
import { SITE_CONFIG } from "@/config/site";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  icons:{icon:"/atelier/mark.svg"},
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.subtitle,
  openGraph: {
    type: "website",
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.subtitle,
    url: SITE_CONFIG.url,
    images: [
      {
        url: "/land/two-teepees.webp",
        width: 1921,
        height: 819,
        alt: "A timber hangout and a quilt-lined sleeping teepee in West Texas",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.subtitle,
    creator: SITE_CONFIG.builderHandle,
    site: SITE_CONFIG.builderHandle,
    images: ["/land/two-teepees.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col overflow-x-hidden">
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
                  href={SITE_CONFIG.builderXUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-medium text-[#C2410C] hover:underline dark:text-amber-400"
                >
                  {SITE_CONFIG.builderHandle}
                </a>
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
                <Link href="/details/" className="font-mono hover:text-[#141413] dark:hover:text-zinc-200">
                  Details
                </Link>
                <span className="text-[#C6BFAF]">·</span>
                <Link href="/spec/" className="font-mono hover:text-[#141413] dark:hover:text-zinc-200">
                  Spec
                </Link>
                <span className="text-[#C6BFAF]">·</span>
                <span className="font-mono text-xs">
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
