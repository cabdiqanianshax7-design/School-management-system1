import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Northbridge Academy — School Management System",
  description: "A complete school management platform for students, staff, attendance, exams, and fees.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
