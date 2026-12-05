import type { Metadata } from "next";
import "./globals.css";
import { TRPCProvider } from "@/trpc/provider";
import { LanguageProvider } from "@/components/language-context";

export const metadata: Metadata = {
  title: "Bekise - Student Marketplace Ethiopia",
  description: "Managed student-to-student marketplace for textbooks, gear, electronics, and educational goods in Ethiopia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F5F7FB] text-[#0A1B3D] antialiased">
        <LanguageProvider>
          <TRPCProvider>{children}</TRPCProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
