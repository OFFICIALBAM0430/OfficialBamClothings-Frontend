import Link from "next/link";
import Image from "next/image";

export default function StoreInfoPage({ eyebrow = "OFFICIALBAMCLOTHINGS", title, intro, sections = [] }) {
  return <main className="info-page">
    <header className="info-header"><Link href="/" className="info-brand brand-with-icon" aria-label="OfficialBamClothings home"><Image src="/IMG_20261227_144804_269.png" alt="" width={48} height={48} unoptimized /><span className="brand-wordmark">OFFICIAL<span>BAM</span><small>CLOTHINGS</small></span></Link><nav><Link href="/">HOME</Link><Link href="/shop">SHOP</Link><Link href="/account">MY ACCOUNT</Link><Link href="/cart">BAG</Link></nav></header>
    <section className="info-hero"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{intro}</p></section>
    <div className="info-content">{sections.map((section,index)=><section className="info-section" key={section.title||index}><h2>{section.title}</h2>{Array.isArray(section.body)?section.body.map((paragraph,i)=><p key={i}>{paragraph}</p>):<p>{section.body}</p>}</section>)}</div>
    <footer className="info-footer"><span>© {new Date().getFullYear()} OfficialBamClothings</span><div><Link href="/about">About</Link><Link href="/faq">FAQ</Link><Link href="/shipping">Shipping</Link><Link href="/returns">Returns</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></footer>
  </main>;
}
