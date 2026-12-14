import { LanguageProvider } from "@/i18n/LanguageProvider";
import type { Metadata, Viewport } from "next";
import { Inter, Hind_Siliguri, Noto_Sans_Arabic } from "next/font/google";
import MobileBottomNav from "@/components/MobileBottomNav";
import Script from "next/script";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./globals.css";
import { BranchProvider } from "@/context/BranchContext";
import PWAInstallPrompt from "@/components/pwa/InstallPrompt";
import TeeWidget from "@/components/TeeWidget";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-bn",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoArabic = Noto_Sans_Arabic({
  variable: "--font-ar",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
});

// Tshastho PWA metadata
export const metadata: Metadata = {
  title: {
    default: "Tshastho (Shastho) - Doctors, Pharmacy & Hospitals in Bangladesh",
    template: "%s - Tshastho",
  },
  description: "Tshastho (Shastho, স্বাস্থ্য): book verified doctors, order medicines, find hospitals, diagnostics, blood banks and ambulances across Bangladesh.",
  applicationName: "Tshastho",
  metadataBase: new URL("https://tshastho.com"),
  alternates: { canonical: "./" },
  keywords: ["Tshastho", "Shastho", "স্বাস্থ্য", "online doctor Bangladesh", "doctor appointment Dhaka", "অনলাইন ডাক্তার", "ওষুধ অর্ডার", "online pharmacy Bangladesh", "telemedicine Bangladesh", "hospital Bangladesh", "blood bank Bangladesh", "diagnostic center Bangladesh"],
  openGraph: {
    title: "Tshastho - Connected Healthcare. Trusted Care.",
    description: "Tshastho (Shastho, স্বাস্থ্য): book verified doctors, order medicines, find hospitals, diagnostics, blood banks and ambulances across Bangladesh.",
    siteName: "Tshastho",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tshastho",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon-32.png",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0d9488",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" className={`${inter.variable} ${hindSiliguri.variable} ${notoArabic.variable} h-full`}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <Script src="https://accounts.google.com/gsi/client" strategy="lazyOnload" />
      </head>
      <body className="font-sans antialiased h-full bg-slate-50 text-slate-900">
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          <BranchProvider><LanguageProvider>{children}<MobileBottomNav />
          <PWAInstallPrompt /></LanguageProvider></BranchProvider>
        </GoogleOAuthProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: "Tshastho",
        alternateName: ["Shastho", "Tshastho Healthcare", "স্বাস্থ্য"],
                url: "https://tshastho.com",
                logo: "https://tshastho.com/logo.png",
                description: "Connected healthcare platform for Bangladesh: doctors, medicines, hospitals and diagnostics.",
                areaServed: "BD",
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "Tshastho",
        alternateName: ["Shastho", "Tshastho Healthcare", "স্বাস্থ্য"],
                url: "https://tshastho.com",
                potentialAction: {
                  "@type": "SearchAction",
                  target: "https://tshastho.com/doctors?q={search_term_string}",
                  "query-input": "required name=search_term_string",
                },
              },
            ]),
          }}
        />
        
              <TeeWidget />
      </body>
    </html>
  );
}
