import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import MainLayout from "@/components/MainLayout";

export const metadata: Metadata = {
  title: "AI生成Wiki",
  description: "キーワードを入力するだけで、AIが自動的にWiki風のページを生成します",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <AuthProvider>
          <MainLayout>{children}</MainLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
