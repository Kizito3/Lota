import localFont from "next/font/local";

/** Headings. */
export const geist = localFont({
  src: [
    { path: "../assets/fonts/geist-sans/Geist-Regular.otf", weight: "400", style: "normal" },
    { path: "../assets/fonts/geist-sans/Geist-Medium.otf", weight: "500", style: "normal" },
    { path: "../assets/fonts/geist-sans/Geist-SemiBold.otf", weight: "600", style: "normal" },
    { path: "../assets/fonts/geist-sans/Geist-Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-geist",
  display: "swap",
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
