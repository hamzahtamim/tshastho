import { LanguageProvider } from "@/i18n/LanguageProvider";
import { cookies } from "next/headers";
import type { Metadata, Viewport } from "next";
import { Inter, Hind_Siliguri, Noto_Sans_Arabic } from "next/font/google";
import MobileBottomNav from "@/components/MobileBottomNav";
import Script from "next/script";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./globals.css";
import { BranchProvider } from "@/context/BranchContext";
import PWAInstallPrompt from "@/components/pwa/InstallPrompt";
import TeeWidget from "@/components/TeeWidget";
import UnifiedHeader from "@/components/UnifiedHeader";
import PublicFooter from "@/components/PublicFooter";
import LogoutConfirmGuard from "@/components/LogoutConfirmGuard";
import AdminMenuBar from "@/components/AdminMenuBar";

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Server-render in the visitor's saved language (cookie) — no hydration
  // mismatch, no English flash before Bangla/Hindi/Arabic/Urdu/Malay.
  const saved = (await cookies()).get("tshastho_lang")?.value;
  const locale = ["en", "bn", "hi", "ar", "ur", "ms"].includes(saved || "") ? saved! : undefined;
  const dir = locale === "ar" || locale === "ur" ? "rtl" : "ltr";
  return (
    <html lang={locale || "en"} dir={dir} className={`${inter.variable} ${hindSiliguri.variable} ${notoArabic.variable} h-full`}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <Script src="https://accounts.google.com/gsi/client" strategy="lazyOnload" />
      </head>
      <body className="font-sans antialiased h-full bg-slate-50 text-slate-900">
        <style>{`[dir="rtl"] [data-rtl-flip]{transform:scaleX(-1)} [dir="rtl"] .tee-panel{text-align:right} [dir="rtl"] .rtl-flip {
  transform: scaleX(-1);
}

.arrow-next,
.arrow-prev {
  display: inline-block;
}
[dir="rtl"] .arrow-next,
[dir="rtl"] .arrow-prev {
  transform: scaleX(-1);
}

[dir="rtl"] .tee-input button[type="submit"] {
  transform: scaleX(-1);
}



.bidi-ltr {
  direction: ltr;
  unicode-bidi: isolate;
}

.bidi-blood,
.bidi-phone,
.bidi-price,
.bidi-num {
  direction: ltr;
  unicode-bidi: isolate;
  font-variant-numeric: tabular-nums;
}

bdi {
  unicode-bidi: isolate;
}

.bidi-auto {
  unicode-bidi: isolate;
}



[dir="rtl"] input[type="tel"],
[dir="rtl"] input[type="email"],
[dir="rtl"] input[type="number"],
[dir="rtl"] input[inputmode="tel"],
[dir="rtl"] input[inputmode="numeric"],
[dir="rtl"] input[inputmode="decimal"] {
  direction: ltr;
  unicode-bidi: isolate;
  text-align: right; 
}
[dir="rtl"] input[type="tel"]::placeholder,
[dir="rtl"] input[type="email"]::placeholder {
  direction: ltr;
  text-align: right;
}



[dir="rtl"] .tee-panel {
  right: 14px; 
  left: auto;
  text-align: start;
}
@media (max-width: 767px) {
  [dir="rtl"] .tee-panel {
    right: 8px;
    left: 8px; 
    width: auto;
  }
}

[dir="rtl"] .tee-bubble {
  text-align: start;
}

[dir="rtl"] .tee-bot {
  border-bottom-left-radius: 14px;
  border-bottom-right-radius: 4px; 
}
[dir="rtl"] .tee-user {
  margin-left: 0;
  margin-right: auto; 
  border-bottom-right-radius: 14px;
  border-bottom-left-radius: 4px;
}





[dir="rtl"] .hero-fade-start {
  left: auto;
  right: 0;
  background-image: linear-gradient(to left, rgb(255 255 255 / 0.95), rgb(255 255 255 / 0.7), transparent);
}



[dir="rtl"] .text-start-force { text-align: right; }
[dir="rtl"] .text-end-force   { text-align: left; }`}</style>
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          <BranchProvider><LanguageProvider initialLocale={locale}><UnifiedHeader /><LogoutConfirmGuard /><AdminMenuBar />{children}<PublicFooter /><MobileBottomNav />
          <PWAInstallPrompt /><TeeWidget /></LanguageProvider></BranchProvider>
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
              </body>
    </html>
  );
}
