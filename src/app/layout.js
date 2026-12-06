import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://officialbamclothings.com"),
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
      <body>{children}</body>
    </html>
  );
}
