import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';

const cairo = Cairo({ subsets: ['arabic'], weight: ['400', '600', '700'] });

export const metadata: Metadata = {
  title: 'متجر النخبة | الدفع الآمن والشحن السريع',
  description: 'تسوق منتجاتنا مع شحن لجميع الدول العربية ودفع إلكتروني آمن',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.className} bg-gray-50 text-gray-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}