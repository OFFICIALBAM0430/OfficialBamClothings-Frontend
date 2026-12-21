import "./globals.css";
import OfficialBamAIChat from "@/components/OfficialBamAIChat";

export const metadata = {
  title: {
    default: "OfficialBamClothings | The Art of Everyday Luxury",
    template: "%s | OfficialBamClothings",
  },
  description:
    "Discover contemporary fashion, timeless style and carefully selected collections for men, women and accessories at OfficialBamClothings.",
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
