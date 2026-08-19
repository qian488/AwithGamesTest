import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AwithGames",
  description: "AwithGames - 小游戏聚合试玩站",
};

const themeScript = `(function(){try{var t=localStorage.getItem('awith-theme');if(t){var o=JSON.parse(t);if(o.mode==='light'){document.documentElement.setAttribute('data-theme','light');}if(o.accent){document.documentElement.style.setProperty('--accent',o.accent);document.documentElement.style.setProperty('--accent-contrast',o.contrast||'#ffffff');}}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
