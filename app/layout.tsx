import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sổ chi tiêu",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Sổ chi tiêu" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body><main>{children}</main></body>
    </html>
  );
}
