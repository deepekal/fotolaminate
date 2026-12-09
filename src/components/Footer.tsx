"use client";

import { Phone, Mail, MapPin, Facebook, Youtube, Instagram, Linkedin, Twitter } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { slugifyCategory } from "@/lib/slug";
import { api } from "@/lib/api";

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "About us", href: "/about" },
  { label: "All products", href: "/products" },
  { label: "Catalogue", href: "/catalogue" },
  { label: "Videos", href: "/videos" },
  { label: "Blog", href: "/blogs" },
  { label: "Awards", href: "/awards" },
  { label: "Certificates", href: "/certificates" },
  { label: "Exhibition photos", href: "/exhibition-photos" },
  { label: "Contact us", href: "/contact" },
];

// Fallback list used until the managed categories (Dashboard → Categories) have loaded.
const fallbackCategories = [
  "Cold Lamination Machine",
  "Thermal Lamination Machine",
  "UV Coating Machine",
  "Karizma Photo Album Machine",
  "Cutting Machine",
  "Photo Frame Cutting Machine",
  "Machine Accessories & Raw Materials",
];

const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/fotolaminate/", icon: Facebook },
  { label: "YouTube", href: "https://www.youtube.com/@fotolaminate5864", icon: Youtube },
  { label: "Instagram", href: "https://www.instagram.com/fotolaminate", icon: Instagram },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/fotolaminate/", icon: Linkedin },
  { label: "X (Twitter)", href: "https://x.com/fotolaminate", icon: Twitter },
];

const linkClass =
  "text-sm text-primary-foreground/65 transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none";

const FooterHeading = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-4 font-display text-lg font-bold text-primary-foreground">{children}</h3>
);

const Footer = () => {
  const [productCategories, setProductCategories] = useState<{ name: string; slug: string }[]>(() =>
    fallbackCategories.map((name) => ({ name, slug: slugifyCategory(name) })),
  );
  useEffect(() => {
    api.categories
      .list()
      .then((list) => {
        if (list.length) setProductCategories(list.map((c) => ({ name: c.name, slug: c.slug })));
      })
      .catch(() => {});
  }, []);

  return (
  <footer className="bg-[hsl(213_62%_13%)] text-primary-foreground">
    {/* Thin brand rule across the top edge */}
    <div className="h-1 gradient-accent" aria-hidden="true" />

    <div className="container-max py-14 md:py-16">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-3">
          <Link href="/" aria-label="Foto Laminate — home" className="inline-block">
            <img
              src="/logo-360.webp"
              srcSet="/logo-360.webp 1x, /logo-720.webp 2x"
              alt="Foto Laminate"
              width={260}
              height={46}
              className="h-auto w-full max-w-[260px]"
              loading="lazy"
            />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/65">
            Photo lamination, coating, cutting and album-making machines, built at our factory in Maidan Garhi,
            New Delhi, and delivered across India.
          </p>
        </div>

        <nav aria-label="Footer" className="lg:col-span-3">
          <FooterHeading>Explore</FooterHeading>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
            {exploreLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <FooterHeading>Machines</FooterHeading>
          <ul className="space-y-2.5">
            {productCategories.map((c) => (
              <li key={c.slug}>
                <Link href={`/products/category/${c.slug}`} className={linkClass}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <address className="not-italic lg:col-span-3">
          <FooterHeading>Get in touch</FooterHeading>
          <ul className="space-y-4 text-sm text-primary-foreground/65">
            <li className="flex gap-3">
              <MapPin size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-primary-foreground">Factory</span>
                Ground Floor, House No. 87/570/II4, Maidan Garhi, New Delhi - 110030
              </span>
            </li>
            <li className="flex gap-3">
              <MapPin size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-primary-foreground">Corporate office</span>
                Shop No. 3, Suman Market, 1st Floor, Esplanade Road, Chandni Chowk, Delhi - 110006
              </span>
            </li>
            <li className="flex gap-3">
              <Phone size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span className="flex flex-col">
                <a href="tel:+919873684816" className={linkClass}>
                  +91 98736 84816
                </a>
                <a href="tel:+919873184816" className={linkClass}>
                  +91 98731 84816
                </a>
              </span>
            </li>
            <li className="flex gap-3">
              <Mail size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span className="flex flex-col">
                <a href="mailto:infofotolaminate@gmail.com" className={linkClass}>
                  infofotolaminate@gmail.com
                </a>
                <a href="mailto:codalam@yahoo.co.in" className={linkClass}>
                  codalam@yahoo.co.in
                </a>
              </span>
            </li>
          </ul>
        </address>
      </div>
    </div>

    {/* Brand strip: social links | CODALAM wordmark | copyright */}
    <div className="border-t border-primary-foreground/10 bg-[hsl(216_80%_15%)]">
      <div className="container-max grid items-center gap-6 pb-24 pt-6 text-center lg:grid-cols-3 lg:pb-6 lg:text-left">
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
          <span className="font-display text-xl font-bold text-primary-foreground">Stay rooted :</span>
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Foto Laminate on social media">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  title={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-primary-foreground/30 text-primary-foreground/85 transition-colors hover:border-accent hover:bg-accent hover:text-accent-foreground focus-visible:border-accent focus-visible:outline-none"
                >
                  <Icon size={17} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col items-center">
          <img src="/codalam-logo.png" alt="CODALAM" width={123} height={59} className="h-auto w-[104px]" loading="lazy" />
          <span
            className="mt-1 text-4xl leading-none text-primary-foreground md:text-5xl"
            style={{ fontFamily: "var(--font-script), cursive" }}
          >
            Fotolaminate
          </span>
        </div>

        <div className="mx-auto text-xs text-primary-foreground/75 lg:mx-0 lg:ml-auto lg:text-right">
          <p>
            © {new Date().getFullYear()} Foto Laminate. All rights reserved.
            <span className="ml-3 whitespace-nowrap">GST: 07ACJPV6163A1ZJ</span>
          </p>
          <p className="mt-2 border-t border-primary-foreground/40 pt-2 text-sm font-semibold text-primary-foreground">
            The Site is Fully Secured Free from Malware and Virus.
          </p>
        </div>
      </div>
    </div>
  </footer>
  );
};

export default Footer;
