import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AcademicOS — AI Time Management for University Lecturers",
  description:
    "A smart time management web application designed for university lecturers and academic staff. Combines Google Calendar, Notion, and AI-powered scheduling into a unified productivity OS.",
  keywords: [
    "time management",
    "academic",
    "university",
    "lecturer",
    "productivity",
    "calendar",
    "task management",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
