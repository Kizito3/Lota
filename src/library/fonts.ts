import localFont from "next/font/local";
import { Fraunces } from "next/font/google";

/** Display serif for headings. One Regular weight; it has no ₦ sign, curly quotes or dashes. */
export const bureauserif = localFont({
  src: [
    {
      path: "../assets/fonts/Bureauserif Regular/Bureauserif Regular.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-bureauserif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

/**
 * Fills in the characters Bureau lacks (₦, ’, “, –) in headings. `latin-ext` carries ₦; the
 * browser only downloads it on pages that use one of its characters.
 */
export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});

export const generalSans = localFont({
  src: [
    {
      path: "../assets/fonts/general-sans/GeneralSans-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../assets/fonts/general-sans/GeneralSans-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../assets/fonts/general-sans/GeneralSans-Bold.otf",
      weight: "700",
      style: "normal",
    },
  ],

  variable: "--font-general-sans",
  display: "swap",
});

export const satoshi = localFont({
  src: [
    {
      path: "../assets/fonts/satoshi/Satoshi-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../assets/fonts/satoshi/Satoshi-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../assets/fonts/satoshi/Satoshi-Bold.otf",
      weight: "700",
      style: "normal",
    },
  ],

  variable: "--font-satoshi",
  display: "swap",
});
