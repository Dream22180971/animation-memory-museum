import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import CrtBootIntro from "@/components/hero/CrtBootIntro";
import BackToTop from "@/components/layout/BackToTop";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, THEME_STORAGE_KEY } from "@/lib/constants";
import "./globals.css";

/**
 * 搜索引擎站长平台的所有权验证：在部署环境里设置对应变量即可，没设就不输出标签。
 * Bing 用 msvalidate.01，百度用 baidu-site-verification。
 */
function siteVerificationTags() {
  const tags: Record<string, string> = {};
  if (process.env.BING_SITE_VERIFICATION) tags["msvalidate.01"] = process.env.BING_SITE_VERIFICATION;
  if (process.env.BAIDU_SITE_VERIFICATION) tags["baidu-site-verification"] = process.env.BAIDU_SITE_VERIFICATION;
  return tags;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: siteVerificationTags(),
  },
};

// 首帧就用上次选择的主题。禁用存储时仍按默认暮色显示。
const THEME_INIT =
  `try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="light")document.documentElement.dataset.theme="light"}catch{}`;

/* 规范 §9：CRT 开机只在首页、每会话一次、reduced-motion 跳过。
   必须在 paint 前判定并挂 html[data-crt-boot]，让开机底色与选中的主题一致，
   所以用阻塞内联脚本而不是 React 组件。
   4s 保险：即使 hydration 迟迟不来（dev 冷编译/极慢网络），也不会一直黑屏。 */
const CRT_BOOT_GATE =
  'try{if(location.pathname==="/"&&!sessionStorage.getItem("museum-crt-booted")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement;d.dataset.crtBoot="on";setTimeout(function(){delete d.dataset.crtBoot},4000)}}catch(e){}';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT + CRT_BOOT_GATE }} />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        <CrtBootIntro />
        {children}
        <BackToTop />
        <Analytics />
      </body>
    </html>
  );
}
