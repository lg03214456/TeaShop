import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Record System",
  description: "茶產業客戶資料與樣品管理系統",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-Hant" className="h-full antialiased"><body className="flex min-h-full flex-col">{children}</body></html>;
}
