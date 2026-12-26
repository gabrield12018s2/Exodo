
import type { Metadata } from "next";
import "./globals.css";
import "./exodo-010.css";

export const metadata: Metadata = {
  title: "Éxodo",
  description: "Tu comunidad. Tus aventuras. Tu mundo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html:"try{const t=localStorage.getItem('exodo.theme');if(t==='classic'||t==='night')document.documentElement.dataset.exTheme=t}catch{}"}}/></head>
      <body>{children}</body>
    </html>
  );
}
