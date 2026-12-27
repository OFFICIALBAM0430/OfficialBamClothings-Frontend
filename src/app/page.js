"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Menu,
  X,
  Search,
  ShoppingBag,
  UserRound,
} from "lucide-react";

const collections = [
  {
    name: "MEN",
    subtitle: "Refined essentials for him",
    image: "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=men",
  },
  {
    name: "WOMEN",
    subtitle: "Elegance in every detail",
    image: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=women",
  },
  {
    name: "ACCESSORIES",
    subtitle: "The finishing touch",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=accessories",
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main>
      <div className="announcement">
        A considered wardrobe. A signature style. Worldwide delivery.
      </div>

      <header className="site-header">
        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link href="/" className="brand-logo brand-with-icon" aria-label="OfficialBamClothings home"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/shop">SHOP ALL</Link>
          <Link href="/shop?category=men">MEN</Link>
          <Link href="/shop?category=women">WOMEN</Link>
          <Link href="/shop?category=accessories">ACCESSORIES</Link>
          <a href="#our-story">OUR STORY</a>
        </nav>

        <div className="header-actions">
          <Link href="/shop" aria-label="Search and shop products"><Search size={19} /></Link>
          <Link href="/account" aria-label="My account"><UserRound size={19} /></Link>
          <Link href="/cart" aria-label="Shopping bag"><ShoppingBag size={19} /></Link>
        </div>
      </header>

      {menuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <Link href="/shop" onClick={() => setMenuOpen(false)}>Shop all</Link>
          <Link href="/shop?category=men" onClick={() => setMenuOpen(false)}>Men</Link>
          <Link href="/shop?category=women" onClick={() => setMenuOpen(false)}>Women</Link>
          <Link href="/shop?category=accessories" onClick={() => setMenuOpen(false)}>Accessories</Link>
          <a href="#our-story" onClick={() => setMenuOpen(false)}>Our story</a>
        </nav>
      )}

      <section className="hero">
        <div className="hero-overlay" />
        <div className="hero-content">
          <p className="eyebrow">THE ART OF EVERYDAY LUXURY</p>
          <h1>STYLE THAT<br />SPEAKS <em>FOR YOU.</em></h1>
          <p className="hero-description">
            Discover thoughtfully selected fashion that brings confidence,
            character and timeless style into every moment.
          </p>
          <Link href="/shop" className="primary-button">
            EXPLORE THE COLLECTION <ArrowRight size={17} />
          </Link>
        </div>
        <div className="hero-caption">
          <span>OFFICIALBAMCLOTHINGS</span>
          <span>PERSONAL STYLE. TIMELESS EXPRESSION.</span>
        </div>
      </section>

      <section className="intro-section" id="our-story">
        <p className="eyebrow">A DIFFERENT KIND OF STANDARD</p>
        <h2>More than fashion.<br /><em>A statement of identity.</em></h2>
        <p>
          Great style is personal. OfficialBamClothings brings together
          contemporary design and timeless expression for those who choose
          to stand out without saying a word.
        </p>
      </section>

      <section className="collections-section" id="collections">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FIND YOUR EXPRESSION</p>
            <h2>Explore the collections</h2>
          </div>
          <Link href="/shop" className="text-link">DISCOVER ALL <ArrowRight size={16} /></Link>
        </div>

        <div className="collection-grid">
          {collections.map((collection) => (
            <Link href={collection.href} className="collection-card" key={collection.name}>
              <div
                className="collection-image"
                style={{ backgroundImage: "url(" + collection.image + ")" }}
              />
              <div className="collection-shade" />
              <div className="collection-info">
                <div>
                  <h3>{collection.name}</h3>
                  <p>{collection.subtitle}</p>
                </div>
                <span className="circle-arrow"><ArrowRight size={19} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="brand-section">
        <div className="brand-section-content">
          <p className="eyebrow">THE OFFICIALBAM STANDARD</p>
          <h2>Confidence is<br />always in style.</h2>
          <p>
            Discover a wardrobe built around individuality, quality and
            effortless expression.
          </p>
          <Link href="/shop" className="light-button">FIND YOUR STYLE <ArrowRight size={17} /></Link>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/" className="brand-logo footer-logo brand-with-icon"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link>
            <p>Personal style. Timeless expression.</p>
          </div>
          <div className="footer-column">
            <h4>EXPLORE</h4>
            <Link href="/shop">Shop all</Link>
            <Link href="/account">My account</Link>
            <Link href="/cart">Shopping bag</Link>
            <Link href="/shop?category=men">Men</Link>
            <Link href="/shop?category=women">Women</Link>
            <Link href="/shop?category=accessories">Accessories</Link>
          </div>
          <div className="footer-column">
            <h4>INFORMATION</h4>
            <Link href="/about">Our story</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/shipping">Shipping information</Link><Link href="/faq">FAQs</Link><Link href="/returns">Returns & refunds</Link><Link href="/privacy">Privacy notice</Link><Link href="/terms">Terms of service</Link>
          </div>
          <div className="footer-column">
            <h4>FOLLOW US</h4>
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><span aria-hidden="true">◎</span> Instagram</a>
            <a href="https://www.facebook.com/officialbam0430" target="_blank" rel="noreferrer"><span aria-hidden="true">f</span> Facebook</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} OfficialBamClothings. All rights reserved.</span>
          <span>CRAFTED FOR INDIVIDUALITY.</span>
        </div>
      </footer>
    </main>
  );
}
