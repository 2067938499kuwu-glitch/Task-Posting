import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "远图 Yuantu｜全球华人设计任务平台",
    template: "%s｜远图 Yuantu",
  },
  description:
    "面向全球海外华人的带剧本创作任务协作与结算前端 Demo。作品统一以 ZIP 压缩包提交，所有身份、风控和链上能力均为 Mock。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#102821",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
