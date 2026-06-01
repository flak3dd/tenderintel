import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Sidebar } from '@/components/Sidebar';
import { AgentChat } from '@/components/AgentChat';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'TenderIntel AU — Government Tender Intelligence',
  description: 'AI-powered Australian Government tender discovery and intelligence platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-100 min-h-screen`}>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto bg-slate-950">
            {children}
          </main>
        </div>
        <AgentChat />
      </body>
    </html>
  );
}
