import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unified Academic Platform | FacultyLink & TrainME 2.0",
  description:
    "Integrated Faculty-Based Learning and Training Management System: An Enhanced E-Learning and Academic Support Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#1F2937]">
        {children}
      </body>
    </html>
  );
}

