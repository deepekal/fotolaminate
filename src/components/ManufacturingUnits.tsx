"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Building2, CheckCircle2, Factory, MapPin } from "lucide-react";

type Site = {
  label: string;
  name: string;
  address: string;
  mapUrl: string;
  icon: typeof Factory;
  points: string[];
};

// Add further manufacturing units here; the grid adapts to the number of sites.
const sites: Site[] = [
  {
    label: "Manufacturing Unit",
    name: "Maidan Garhi, New Delhi",
    address: "Ground Floor, House No. 87/570/II4, Maidan Garhi, New Delhi - 110030",
    mapUrl: "https://maps.google.com/?q=28.501222,77.196472",
    icon: Factory,
    points: [
      "In-house design & engineering",
      "Precision machining & fabrication",
      "Assembly & integration",
      "Quality testing & calibration",
      "Final inspection, packing & dispatch",
    ],
  },
  {
    label: "Corporate Office & Sales",
    name: "Chandni Chowk, Delhi",
    address: "Shop No. 3, Suman Market, 1st Floor, Esplanade Road, Chandni Chowk, Delhi - 110006",
    mapUrl: "https://maps.google.com/?q=Suman+Market+Esplanade+Road+Chandni+Chowk+Delhi+110006",
    icon: Building2,
    points: [
      "Machine enquiries & quotations",
      "Lamination rolls & raw materials",
      "Spare parts & accessories",
      "After-sales service support",
    ],
  },
];

const capabilities = [
  "Photo lamination machines",
  "Cold lamination machines",
  "UV coating machines",
  "Photo album making machines",
  "Cutting & round-corner machines",
  "Hot gluing & grooving machines",
];

const ManufacturingUnits = () => (
  <section id="manufacturing-units" className="section-padding gradient-navy">
    <div className="container-max">
      <div className="mb-12 text-center">
        <span className="mb-2 inline-block font-display text-sm font-bold uppercase tracking-widest text-accent">
          Made in India
        </span>
        <h2 className="font-display text-3xl font-bold text-primary-foreground md:text-4xl">
          Our Manufacturing Units
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-primary-foreground/75">
          Every Foto Laminate machine is built, tested and dispatched from our own facility in Delhi, so design,
          quality and delivery stay under one roof.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {sites.map((site, i) => (
          <motion.article
            key={site.name}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.15 }}
            className="flex h-full flex-col rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.06] p-6 backdrop-blur-sm md:p-8"
          >
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg gradient-accent text-accent-foreground">
                <site.icon size={28} />
              </div>
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-widest text-accent">{site.label}</p>
                <h3 className="font-display text-2xl font-bold text-primary-foreground">{site.name}</h3>
              </div>
            </div>

            <ul className="mb-6 space-y-3">
              {site.points.map((point) => (
                <li key={point} className="flex items-center gap-3 text-primary-foreground/85">
                  <CheckCircle2 size={18} className="shrink-0 text-accent" />
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-auto flex flex-col gap-3 border-t border-primary-foreground/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm text-primary-foreground/65">
                <MapPin size={16} className="mt-0.5 shrink-0 text-accent" />
                {site.address}
              </p>
              <a
                href={site.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-display text-sm font-semibold text-accent hover:underline"
              >
                View on map →
              </a>
            </div>
          </motion.article>
        ))}
      </div>

      <div className="mt-10 rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.04] p-6 md:p-8">
        <p className="mb-4 text-center font-display text-sm font-bold uppercase tracking-widest text-primary-foreground/70">
          Built at our unit
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {capabilities.map((c) => (
            <span
              key={c}
              className="rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-sm font-medium text-primary-foreground"
            >
              {c}
            </span>
          ))}
        </div>
        <div className="mt-6 flex justify-center">
          <Link
            href="/#contact"
            className="rounded-md gradient-accent px-6 py-3 font-display text-sm font-bold uppercase tracking-wider text-accent-foreground transition-opacity hover:opacity-90"
          >
            Talk to our team
          </Link>
        </div>
      </div>
    </div>
  </section>
);

export default ManufacturingUnits;
