"use client";

import { motion } from "framer-motion";
import { BookOpen, Camera, CreditCard, Package, Printer } from "lucide-react";
import factoryImg from "@/assets/factory.jpg";

const industries = [
  { icon: Camera, title: "Photo Studios & Labs", desc: "For lasting, professional photo finishes" },
  { icon: Printer, title: "Printing Presses", desc: "For high-volume print lamination" },
  { icon: BookOpen, title: "Album & Photobook Makers", desc: "For clean cutting and binding" },
  { icon: Package, title: "Packaging & Label Units", desc: "For durable, coated surfaces" },
  { icon: CreditCard, title: "ID Card Manufacturers", desc: "For secure, long-life cards" },
];

/** Two cyan slashes either side of the section title. */
const Slashes = () => (
  <span aria-hidden="true" className="hidden shrink-0 gap-1.5 sm:flex">
    <span className="h-10 w-3 -skew-x-[25deg] bg-cyan-400 md:h-12" />
    <span className="h-10 w-3 -skew-x-[25deg] bg-cyan-400 md:h-12" />
  </span>
);

const IndustriesWeServe = () => (
  <section
    id="industries"
    className="relative overflow-hidden bg-cover bg-center py-16 md:py-20"
    style={{ backgroundImage: `url(${factoryImg.src})` }}
  >
    <div className="absolute inset-0 bg-[hsl(213_70%_18%/0.72)]" aria-hidden="true" />

    <div className="container-max relative">
      <div className="mb-12 flex flex-col items-center text-center">
        <div className="flex items-center gap-4">
          <Slashes />
          <h2 className="rounded-2xl border-2 border-cyan-400/80 bg-[hsl(216_80%_22%)] px-6 py-2 font-display text-3xl font-bold text-white shadow-[0_0_24px_rgba(34,211,238,0.45)] md:px-10 md:text-5xl">
            Industries We Serve
          </h2>
          <Slashes />
        </div>
        <p className="mt-4 max-w-3xl rounded-full border border-cyan-400/70 bg-[hsl(216_80%_22%/0.9)] px-6 py-2 text-sm font-semibold text-white md:text-base">
          Lamination, coating, cutting and album-making machines built for businesses across the photo and print trade.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {industries.map(({ icon: Icon, title, desc }, i) => (
          <motion.article
            key={title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="relative flex h-full flex-col items-center overflow-hidden rounded-2xl border-2 border-[hsl(216_80%_35%)] bg-white px-5 pb-14 pt-6 text-center shadow-industrial"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-[hsl(216_85%_45%)]">
              <Icon size={30} aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-bold leading-tight text-[hsl(216_80%_25%)]">{title}</h3>
            <span className="my-3 h-0.5 w-4/5 bg-[hsl(216_85%_45%)]" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">{desc}</p>

            {/* Blue wave along the bottom edge */}
            <svg
              viewBox="0 0 300 60"
              preserveAspectRatio="none"
              className="absolute inset-x-0 bottom-0 h-12 w-full"
              aria-hidden="true"
            >
              <path d="M0,60 L0,52 C90,52 170,40 300,8 L300,60 Z" fill="hsl(200 90% 70%)" />
              <path d="M0,60 L0,58 C110,56 200,44 300,22 L300,60 Z" fill="hsl(216 85% 45%)" />
            </svg>
          </motion.article>
        ))}
      </div>
    </div>
  </section>
);

export default IndustriesWeServe;
