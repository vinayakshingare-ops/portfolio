import type { Metadata } from "next";
import { Inter, Playfair_Display, Space_Grotesk, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-hero-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-serif-editorial",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-sans-body",
  subsets: ["latin"],
});

const SITE_URL = "https://portfolio-seven-henna-jber2tbqry.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Vinayak Shingare — Software & AI Engineer | Portfolio",
    template: "%s | Vinayak Shingare",
  },
  description:
    "Official portfolio of Vinayak Shingare (vinayakshingare-ops) — 3rd Year BCA @ MIT ACSC, Alandi, Pune. Building AI, Automation, HealthTech (Retinobolic), EcoTech (SmartLCA), LegalTech (ContractAI), Python & MERN Stack systems.",
  keywords: [
    "Vinayak Shingare",
    "Vinayak Shingare portfolio",
    "Vinayak Shingare Pune",
    "Vinayak Shingare MIT ACSC",
    "vinayakshingare-ops",
    "Retinobolic",
    "SmartLCA",
    "ContractAI",
    "AI Engineer Pune",
    "Full Stack Developer",
  ],
  authors: [{ name: "Vinayak Shingare", url: "https://github.com/vinayakshingare-ops" }],
  creator: "Vinayak Shingare",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Vinayak Shingare Portfolio",
    title: "Vinayak Shingare — Software & AI Engineer",
    description:
      "Official portfolio of Vinayak Shingare — AI, Automation, Python, Next.js, PyTorch & MERN Stack projects including Retinobolic, SmartLCA Mine, and ContractAI.",
    images: [
      {
        url: "/assets/scene-space-identity.png",
        width: 1280,
        height: 720,
        alt: "Vinayak Shingare Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vinayak Shingare — Software & AI Engineer",
    description:
      "Official portfolio of Vinayak Shingare (vinayakshingare-ops) — AI, HealthTech, EcoTech, LegalTech & Full-Stack systems.",
    images: ["/assets/scene-space-identity.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "01g_IGOx4LlLe6syZ_4mFNoFRHnKFHe-HiC0jD4v9ks",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Vinayak Shingare",
      alternateName: ["vinayakshingare-ops", "Vinayak Shinagre"],
      url: SITE_URL,
      jobTitle: "Software & AI Engineer",
      description:
        "3rd Year BCA student at MIT ACSC, Alandi, Pune building AI, Automation, HealthTech, EcoTech, LegalTech, and MERN Stack applications.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Pune",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "MIT Arts, Commerce & Science College (MIT ACSC), Alandi, Pune",
      },
      sameAs: [
        "https://github.com/vinayakshingare-ops",
        "https://www.linkedin.com/in/vinayak-shingare-25b922339",
        "https://visinoryvisioncareai.vercel.app/",
      ],
      knowsAbout: [
        "Artificial Intelligence",
        "Python",
        "PyTorch",
        "Next.js",
        "TypeScript",
        "React",
        "Node.js",
        "FastAPI",
        "Flutter",
        "SQL",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Vinayak Shingare Portfolio",
      publisher: { "@id": `${SITE_URL}/#person` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${spaceGrotesk.variable} ${inter.variable} ${syne.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[#020308] font-sans text-slate-100 selection:bg-cyan-400/30 selection:text-cyan-100">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
