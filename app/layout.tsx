import React from "react";
import type {Metadata} from "next";
import {ThemeProvider} from "next-themes";
import {GeistMono} from "geist/font/mono";
import {Archivo} from "next/font/google";
import "./globals.css";

const archivo = Archivo({subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo"});

const title = "Palettes";
const description = "Pick a color and get a full, readable light and dark theme for Tailwind or CSS.";
const images = ["https://palettes.noahatkins.com/api/og"];

export const metadata: Metadata = {
  title,
  description,
  icons: {icon: "/color-palette.svg"},
  openGraph: {title, description, images},
  twitter: {card: "summary_large_image", title, description, images},
  keywords: ["color palette", "theme generator", "tailwind theme", "css variables", "oklch", "wcag contrast", "noah atkins"],
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${archivo.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
