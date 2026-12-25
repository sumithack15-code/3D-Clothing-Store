import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { EDITORIAL_MEDIA } from '../data/catalog';

const SPECS = [
  {
    label: '01. Double-Faced Cloth',
    title: 'Two layers woven as one',
    copy: 'Every Veren overcoat joins two cashmere-wool faces with invisible binding threads, allowing craftsmen to split the seam allowance and hand-fell each edge without heavy interior lining.',
  },
  {
    label: '02. Canvas Architecture',
    title: 'Full floating chest structure',
    copy: 'Tailored blazers incorporate basted horsehair canvas rather than fused adhesives, conforming quietly to the wearer across years of movement.',
  },
  {
    label: '03. Natural Hardware',
    title: 'Buffalo horn & antique brass',
    copy: 'Buttons are lathe-turned from ethically sourced horn with subtle tonal variation; trench buckles are sand-cast in northern Italy with a brushed patina finish.',
  },
];

export function CraftsmanshipSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  // Subtle compositor-only scroll parallax on editorial photography
  const atelierY = useTransform(scrollYProgress, [0, 1], [-24, 24]);
  const macroY = useTransform(scrollYProgress, [0, 1], [18, -18]);

  return (
    <section
      id="tailoring"
      ref={sectionRef}
      aria-labelledby="tailoring-heading"
      className="bg-surface border-t border-hairline"
    >
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-20 lg:py-28">
        {/* Intro Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <p className="text-xs text-ink-muted mb-3">Tailoring · Milan Atelier</p>
            <h2
              id="tailoring-heading"
              className="font-display text-[clamp(2rem,3.2vw,3rem)] font-medium leading-[1.08] text-ink mb-5"
            >
              Quiet proportion shaped by hand and light
            </h2>
            <p className="text-[15px] leading-[1.7] text-ink-muted max-w-md mb-8">
              Each garment begins on a travertine cutting table in our Via Brera workroom. Patterns are chalked individually before slow hand-pressing sets the drape of every lapel and shoulder seam.
            </p>
            <div className="flex flex-wrap gap-x-8 gap-y-4 pt-6 border-t border-hairline text-xs">
              <div>
                <p className="text-ink-subtle mb-1">Hours per Overcoat</p>
                <p className="text-ink font-medium text-sm tabular-nums">18 hrs</p>
              </div>
              <div>
                <p className="text-ink-subtle mb-1">Biella Mill Yarn</p>
                <p className="text-ink font-medium text-sm tabular-nums">15.2 micron</p>
              </div>
              <div>
                <p className="text-ink-subtle mb-1">Production Run</p>
                <p className="text-ink font-medium text-sm tabular-nums">Numbered 1–120</p>
              </div>
            </div>
          </motion.div>

          <div className="lg:col-span-7 overflow-hidden bg-surface-deep aspect-[16/9]">
            <motion.img
              style={{ y: atelierY }}
              src={EDITORIAL_MEDIA.atelier.url}
              alt={EDITORIAL_MEDIA.atelier.alt}
              referrerPolicy="no-referrer"
              className="w-full h-[112%] -mt-[6%] object-cover"
            />
          </div>
        </div>

        {/* Lower Macro Fabric + Material Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 overflow-hidden bg-surface-deep aspect-[4/3] order-2 lg:order-1">
            <motion.img
              style={{ y: macroY }}
              src={EDITORIAL_MEDIA.fabricMacro.url}
              alt={EDITORIAL_MEDIA.fabricMacro.alt}
              referrerPolicy="no-referrer"
              className="w-full h-[112%] -mt-[6%] object-cover"
            />
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 divide-y divide-hairline border-y border-hairline">
            {SPECS.map((spec, idx) => (
              <motion.div
                key={spec.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="py-7"
              >
                <p className="text-xs text-ink-subtle mb-1.5">{spec.label}</p>
                <h3 className="font-display text-2xl font-medium text-ink mb-2">
                  {spec.title}
                </h3>
                <p className="text-[15px] leading-[1.65] text-ink-muted max-w-lg">
                  {spec.copy}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
