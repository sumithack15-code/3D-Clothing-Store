import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  FABRIC_SWATCHES,
  GARMENTS,
  SWATCH_LIST,
  type GarmentId,
  type GarmentProduct,
  type GarmentSize,
} from './data/catalog';
import {
  addItemToCart,
  calculateCartTotals,
  removeCartItem,
  resolveGarment,
  updateCartItemQuantity,
  type CartItem,
} from './utils/storeLogic';
import { Header } from './components/Header';
import { GarmentViewer3D } from './components/GarmentViewer3D';
import { ProductPurchasePanel } from './components/ProductPurchasePanel';
import { CollectionSection } from './components/CollectionSection';
import { CraftsmanshipSection } from './components/CraftsmanshipSection';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';

const CART_STORAGE_KEY = 'maison_veren_cart_v1';

function loadStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item?.key === 'string' &&
        typeof item?.garmentId === 'string' &&
        typeof item?.colorId === 'string' &&
        typeof item?.size === 'string' &&
        typeof item?.quantity === 'number' &&
        typeof item?.unitPrice === 'number',
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [activeGarmentId, setActiveGarmentId] = useState<GarmentId>('overcoat');
  const [activeColorId, setActiveColorId] = useState<string>('camel');
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const activeGarment = resolveGarment(activeGarmentId);
  const activeSwatch = FABRIC_SWATCHES[activeColorId] ?? FABRIC_SWATCHES.camel;
  const totals = calculateCartTotals(cart);

  // Persist shopping bag in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
  }, [cart]);

  // Clear transient "Added to Bag" button label
  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const handleSelectGarment = (id: GarmentId) => {
    setActiveGarmentId(id);
    const next = resolveGarment(id);
    setActiveColorId(next.defaultColorId);
  };

  const handleInspectIn3D = (garmentId: GarmentId, colorId: string) => {
    setActiveGarmentId(garmentId);
    setActiveColorId(colorId);
    document.getElementById('atelier')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddToBag = () => {
    setCart((prev) => addItemToCart(prev, activeGarment, activeColorId, selectedSize));
    setJustAdded(true);
    setDrawerOpen(true);
  };

  const handleQuickAdd = (garment: GarmentProduct, colorId: string) => {
    setCart((prev) => addItemToCart(prev, garment, colorId, 'M'));
    setDrawerOpen(true);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCart((prev) => updateCartItemQuantity(prev, key, delta));
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => removeCartItem(prev, key));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-canvas text-ink">
        <Header itemCount={totals.itemCount} onOpenBag={() => setDrawerOpen(true)} />

        <main className="flex-1">
          {/* Primary 3D Atelier Hero Stage */}
          <section
            id="atelier"
            aria-label="Interactive 3D Garment Atelier"
            className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-hairline"
          >
            <div className="lg:col-span-7 xl:col-span-8">
              <GarmentViewer3D
                garmentId={activeGarment.id}
                garmentName={activeGarment.name}
                fallbackImageUrl={activeGarment.imageUrl}
                fallbackImageAlt={activeGarment.imageAlt}
                swatch={activeSwatch}
              />
            </div>

            <div className="lg:col-span-5 xl:col-span-4 border-t lg:border-t-0 lg:border-l border-hairline">
              <ProductPurchasePanel
                garments={GARMENTS}
                activeGarment={activeGarment}
                swatches={SWATCH_LIST}
                activeSwatch={activeSwatch}
                selectedSize={selectedSize}
                justAdded={justAdded}
                onSelectGarment={handleSelectGarment}
                onSelectSwatch={setActiveColorId}
                onSelectSize={setSelectedSize}
                onAddToBag={handleAddToBag}
              />
            </div>
          </section>

          {/* Featured Collection Grid */}
          <CollectionSection
            garments={GARMENTS}
            onInspectIn3D={handleInspectIn3D}
            onQuickAdd={handleQuickAdd}
          />

          {/* Craftsmanship & Smooth Scroll Parallax Section */}
          <CraftsmanshipSection />
        </main>

        <Footer />

        <CartDrawer
          open={drawerOpen}
          items={cart}
          onClose={() => setDrawerOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
        />
      </div>
    </MotionConfig>
  );
}
