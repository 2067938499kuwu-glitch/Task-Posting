import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host?.includes("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host ?? "localhost:3000"}`);

  return {
    metadataBase,
    title: {
      default: "远图任务协作平台｜Yuantu",
      template: "%s｜远图 Yuantu",
    },
    description: "连接创作者与运营团队的接单广场、定向邀请、试稿签约、分阶段交付、项目沟通与链上结算平台。",
    icons: {
      icon: "/favicon.svg",
      shortcut: "/favicon.svg",
    },
    openGraph: {
      title: "远图任务协作平台",
      description: "任务报名 · 试稿签约 · 分阶段制作 · 项目沟通 · 链上结算",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "远图任务协作平台" }],
      locale: "zh_CN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "远图任务协作平台",
      description: "任务报名 · 试稿签约 · 分阶段制作 · 项目沟通 · 链上结算",
      images: ["/og.png"],
    },
  };
}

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
    <html lang="zh-CN" data-theme="light">
      <body>{children}</body>
    </html>
  );
}
