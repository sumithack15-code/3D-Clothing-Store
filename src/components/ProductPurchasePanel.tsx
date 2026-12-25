import { Check } from 'lucide-react';
import type {
  FabricSwatch,
  GarmentId,
  GarmentProduct,
  GarmentSize,
} from '../data/catalog';
import { formatCurrency } from '../utils/storeLogic';

interface ProductPurchasePanelProps {
  garments: GarmentProduct[];
  activeGarment: GarmentProduct;
  swatches: FabricSwatch[];
  activeSwatch: FabricSwatch;
  selectedSize: GarmentSize;
  justAdded: boolean;
  onSelectGarment: (id: GarmentId) => void;
  onSelectSwatch: (id: string) => void;
  onSelectSize: (size: GarmentSize) => void;
  onAddToBag: () => void;
}

const SILHOUETTE_LABELS: Record<GarmentId, string> = {
  overcoat: 'Overcoat',
  blazer: 'Blazer',
  trench: 'Trench',
};

export function ProductPurchasePanel({
  garments,
  activeGarment,
  swatches,
  activeSwatch,
  selectedSize,
  justAdded,
  onSelectGarment,
  onSelectSwatch,
  onSelectSize,
  onAddToBag,
}: ProductPurchasePanelProps) {
  return (
    <div className="flex flex-col justify-center px-6 sm:px-9 lg:px-10 py-8 lg:py-7 bg-canvas h-full">
      <div className="max-w-[440px] w-full mx-auto lg:mx-0">
        {/* Quiet unboxed metadata kicker */}
        <p className="text-xs text-ink-muted tracking-[0.02em] mb-2">
          <span>Autumn / Winter</span>
          <span className="mx-2 text-ink-subtle" aria-hidden="true">·</span>
          <span>{activeGarment.subtitle}</span>
        </p>

        {/* Hero Title & Tabular Price */}
        <div className="flex flex-col gap-1.5 mb-3.5">
          <h1 className="font-display text-[clamp(2rem,3vw,2.9rem)] font-medium leading-[1.06] text-ink">
            {activeGarment.name}
          </h1>
          <p className="text-lg font-medium text-ink tabular-nums">
            {formatCurrency(activeGarment.price)}
          </p>
        </div>

        <p className="text-sm leading-[1.6] text-ink-muted mb-6">
          {activeGarment.description}
        </p>

        {/* Silhouette Switcher */}
        <div className="mb-5">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>Silhouette</span>
            <span className="text-ink-subtle tabular-nums">{activeGarment.sku}</span>
          </div>
          <div
            role="tablist"
            aria-label="Garment silhouette"
            className="grid grid-cols-3 border border-hairline bg-surface p-1 gap-1"
          >
            {garments.map((garment) => {
              const active = garment.id === activeGarment.id;
              return (
                <button
                  key={garment.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectGarment(garment.id)}
                  className={`py-1.5 px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    active
                      ? 'bg-canvas text-ink shadow-[0_1px_2px_rgba(20,20,19,0.08)]'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {SILHOUETTE_LABELS[garment.id]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fabric Dye Color Switcher */}
        <div className="mb-5">
          <div className="flex items-center justify-between text-xs mb-2.5">
            <span className="text-ink-muted">
              Color: <strong className="font-medium text-ink">{activeSwatch.name}</strong>
            </span>
            <span className="text-ink-subtle">{activeSwatch.weaveLabel}</span>
          </div>

          <div role="radiogroup" aria-label="Fabric color" className="flex items-center gap-3">
            {swatches.map((swatch) => {
              const active = swatch.id === activeSwatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`Select color ${swatch.name}`}
                  title={swatch.name}
                  onClick={() => onSelectSwatch(swatch.id)}
                  className={`relative w-8.5 h-8.5 rounded-full flex items-center justify-center transition-transform duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    active ? 'ring-1 ring-ink ring-offset-2 ring-offset-canvas scale-105' : 'hover:scale-105'
                  }`}
                >
                  <span
                    className="w-full h-full rounded-full border border-[rgba(20,20,19,0.16)]"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Size Selector */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
            <span>Size</span>
            <span className="text-ink-subtle">Relaxed tailored fit</span>
          </div>
          <div role="radiogroup" aria-label="Garment size" className="grid grid-cols-5 gap-2">
            {activeGarment.sizes.map((size) => {
              const active = size === selectedSize;
              return (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectSize(size)}
                  className={`h-9.5 text-xs font-medium border transition-colors cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    active
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-transparent text-ink border-hairline hover:border-ink/40'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Purchase CTA */}
        <button
          type="button"
          onClick={onAddToBag}
          className="w-full h-11 flex items-center justify-center gap-2 bg-ink text-canvas text-sm font-medium tracking-[0.02em] hover:bg-[#2a2927] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Added to Bag</span>
            </>
          ) : (
            <span className="tabular-nums">
              Add to Bag — {formatCurrency(activeGarment.price)}
            </span>
          )}
        </button>

        {/* Unboxed Atelier Specifications */}
        <dl className="mt-6 pt-5 border-t border-hairline grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
          <div>
            <dt className="text-ink-subtle mb-0.5">Cloth Weight</dt>
            <dd className="text-ink font-medium tabular-nums">{activeGarment.fabricWeight}</dd>
          </div>
          <div>
            <dt className="text-ink-subtle mb-0.5">Origin</dt>
            <dd className="text-ink font-medium">{activeGarment.origin}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-ink-subtle mb-0.5">Composition</dt>
            <dd className="text-ink">{activeGarment.composition}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-ink-subtle mb-0.5">Hardware & Trim</dt>
            <dd className="text-ink">{activeGarment.hardware}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
