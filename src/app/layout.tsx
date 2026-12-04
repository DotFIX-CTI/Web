import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import DarkMode from "@/utils/darkMode";
import localFont from "next/font/local";
import type { Metadata } from "next";
import { ToastContainer } from "react-toastify";
import { AuthProvider } from "@/context/authContext";

const minhaFonte = localFont({
  src: "./fonts/Inter.ttf",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "DotFIX",
  description: "Sistema de agendamentos e alocação de equipes",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-br"
      className={`${minhaFonte.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var theme = saved || (prefersDark ? 'dark' : 'light');
                  document.documentElement.setAttribute('data-theme', theme);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          {children}
          <ToastContainer limit={3} />
        </AuthProvider>
        <DarkMode />
      </body>
    </html>
  );
}
