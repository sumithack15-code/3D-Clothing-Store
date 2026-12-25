import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, Plus } from 'lucide-react';
import {
  FABRIC_SWATCHES,
  type GarmentCategory,
  type GarmentId,
  type GarmentProduct,
} from '../data/catalog';
import { filterGarments, formatCurrency } from '../utils/storeLogic';

interface CollectionSectionProps {
  garments: GarmentProduct[];
  onInspectIn3D: (garmentId: GarmentId, colorId: string) => void;
  onQuickAdd: (garment: GarmentProduct, colorId: string) => void;
}

const FILTER_TABS: { id: GarmentCategory; label: string }[] = [
  { id: 'all', label: 'All Pieces' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'tailoring', label: 'Tailoring' },
];

export function CollectionSection({
  garments,
  onInspectIn3D,
  onQuickAdd,
}: CollectionSectionProps) {
  const [category, setCategory] = useState<GarmentCategory>('all');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const visible = filterGarments(garments, category);

  return (
    <section
      id="collection"
      aria-labelledby="collection-heading"
      className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-20 lg:py-28 border-t border-hairline"
    >
      {/* Section Header + Interactive Filter Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
      >
        <div className="max-w-lg">
          <p className="text-xs text-ink-muted mb-2.5">Collection · Autumn / Winter</p>
          <h2
            id="collection-heading"
            className="font-display text-[clamp(2rem,3vw,2.75rem)] font-medium leading-[1.1] text-ink"
          >
            Architectural silhouettes crafted for longevity
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter collection"
          className="inline-flex items-center gap-1 p-1 bg-surface border border-hairline self-start md:self-auto"
        >
          {FILTER_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  active ? 'bg-canvas text-ink shadow-[0_1px_2px_rgba(20,20,19,0.06)]' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Symmetrical 3-Column Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {visible.map((item, idx) => {
          const defaultSwatch = FABRIC_SWATCHES[item.defaultColorId];
          const hasError = imgErrors[item.id];

          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.6,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="group flex flex-col"
            >
              {/* Uniform 3:4 Studio Backdrop */}
              <div className="relative aspect-[3/4] w-full bg-surface overflow-hidden mb-4">
                {hasError ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-surface">
                    <span className="font-display text-2xl text-ink mb-2">{item.name}</span>
                    <span className="text-xs text-ink-muted">{item.subtitle}</span>
                  </div>
                ) : (
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((prev) => ({ ...prev, [item.id]: true }))}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                )}

                {/* Subtle bottom action rail revealed comfortably on hover/focus */}
                <div className="absolute inset-x-0 bottom-0 p-3 flex items-center gap-2 bg-gradient-to-t from-[#141413]/45 via-[#141413]/15 to-transparent">
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(item.id, item.defaultColorId)}
                    className="flex-1 h-9 px-3 flex items-center justify-center gap-1.5 bg-canvas text-ink text-xs font-medium hover:bg-surface transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Inspect in 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAdd(item, item.defaultColorId)}
                    aria-label={`Quick add ${item.name} in ${defaultSwatch.name} (Size M)`}
                    className="h-9 px-3.5 flex items-center justify-center gap-1 bg-ink text-canvas text-xs font-medium hover:bg-[#2a2927] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Clean unboxed metadata below image */}
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <p className="text-xs text-ink-muted mb-0.5">
                    {item.subtitle} · {defaultSwatch.name}
                  </p>
                  <h3 className="font-display text-xl font-medium text-ink">
                    {item.name}
                  </h3>
                </div>
                <span className="text-[15px] font-medium text-ink tabular-nums shrink-0 pt-4">
                  {formatCurrency(item.price)}
                </span>
              </div>

              {/* Interactive color dots syncing directly to the 3D viewer */}
              <div className="flex items-center gap-2 pt-1">
                {item.availableColors.map((cid) => {
                  const sw = FABRIC_SWATCHES[cid];
                  if (!sw) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onInspectIn3D(item.id, cid)}
                      aria-label={`View ${item.name} in ${sw.name} in 3D`}
                      title={`View in 3D — ${sw.name}`}
                      className="w-4 h-4 rounded-full border border-[rgba(20,20,19,0.22)] hover:scale-115 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
                <span className="text-xs text-ink-subtle ml-1">{item.fabricWeight}</span>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
