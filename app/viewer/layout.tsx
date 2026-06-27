import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Lịch tuần — AcademicOS Viewer",
  description: "Xem lịch trình tuần của bạn trên điện thoại",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#ffffff",
};

export default function ViewerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
