import type { Metadata } from 'next';
import { Noto_Sans_Thai } from 'next/font/google';
import { QueryProvider } from '@/frontend/components/providers/query-provider';
import { ThemeProvider } from '@/frontend/components/providers/theme-provider';
import './globals.css';

const noto = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Tech Intern Tracker',
  description: 'ตัวติดตามการสมัครฝึกงานสายเทคที่ซิงก์กับ Excel ในเครื่อง',
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem('tracker-theme');
    var resolved = saved === 'dark' || saved === 'light'
      ? saved
      : (saved === 'system'
          ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
          : 'light');
    document.documentElement.dataset.theme = resolved;
    document.documentElement.classList.toggle('dark', resolved === 'dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${noto.variable} bg-canvas text-text-primary font-body antialiased`}
      >
        <QueryProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
