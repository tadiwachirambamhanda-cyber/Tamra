import type { Metadata } from "next";
import { Schibsted_Grotesk, Source_Serif_4 } from "next/font/google";
import "./globals.css";

// Display serif for headings and every figure; grotesk for UI text (docs/DESIGN-V2.md, section 3).
const serif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  // Variable weight (only 400 and 600 are used) plus the optical-size axis.
  axes: ["opsz"],
});

const sans = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Tamra Briefing",
  description: "The Tamra executive briefing",
};

/**
 * Theme: the `theme` cookie ("light" | "dark") is read by an inline script in <head> and applied as
 * <html data-theme> before the first paint, so there is no flash. With no cookie the attribute stays
 * unset and globals.css follows prefers-color-scheme. Reading the cookie with cookies() here instead
 * would make every segment under the root layout dynamic (see Next's "Preventing Flash" guide).
 */
const THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )theme=(light|dark)(?:;|$)/);if(m)document.documentElement.setAttribute("data-theme",m[1])}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
