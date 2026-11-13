import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EduCore LMS",
  description: "Enterprise Learning Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased flex flex-col">
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}