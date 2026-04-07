import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fillout - AI Expert Onboarding Flipbook",
  description: "An interactive flipbook-style onboarding experience powered by AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
