import "./globals.css";
import OfficialBamAIChat from "@/components/OfficialBamAIChat";

export const metadata = {
  title: {
    default: "OfficialBamClothings | The Art of Everyday Luxury",
    template: "%s | OfficialBamClothings",
  },
  description:
    "Discover contemporary fashion, timeless style and carefully selected collections for men, women and accessories at OfficialBamClothings.",
  icons: {
    icon: [{ url: "/IMG_20261227_144804_269.png", type: "image/png" }],
    shortcut: ["/IMG_20261227_144804_269.png"],
    apple: [{ url: "/IMG_20261227_144804_269.png", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "OfficialBamClothings",
    description: "Personal style. Timeless expression.",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}<OfficialBamAIChat /></body>
    </html>
  );
}
