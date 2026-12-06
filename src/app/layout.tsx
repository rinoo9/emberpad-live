import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
import Header from "@/components/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EmberPad — Live Ammora Launchpad on GIWA Sepolia",
  description:
    "EmberPad LIVE: discover demo tokens and swap ETH to $tAMM on the Ammora ARL V5 pool (GIWA Sepolia testnet, SDK 0.3.9). Testnet only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-stone-900">
        <WalletProvider>
          <Header />
          <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
          <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
            EmberPad LIVE · Ammora SDK 0.3.9 · GIWA Sepolia (91342) · Testnet
            only — no real funds. Demo tokens are fictional; the ETH → $tAMM
            swap is live on-chain.
          </footer>
        </WalletProvider>
      </body>
    </html>
  );
}
