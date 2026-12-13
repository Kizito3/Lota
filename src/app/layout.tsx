import "lenis/dist/lenis.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/contexts/AppContext";
import { bureauserif, fraunces, generalSans, satoshi } from "@/library/fonts";
import { APP_NAME, SITE_DESCRIPTION, SITE_URL } from "@/constants";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: APP_NAME,
  title: APP_NAME,
  description: SITE_DESCRIPTION,
  icons: {
    icon: "favicon",
    apple: "favicon",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1210" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-NG"
      suppressHydrationWarning
      className={`${generalSans.variable} ${satoshi.variable} ${bureauserif.variable} ${fraunces.variable} antialiased`}
    >
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
