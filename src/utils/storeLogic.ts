import {
  FABRIC_SWATCHES,
  GARMENTS,
  type GarmentCategory,
  type GarmentId,
  type GarmentProduct,
  type GarmentSize,
} from '../data/catalog';

export const FREE_SHIPPING_THRESHOLD = 1000;
export const STANDARD_SHIPPING_FEE = 35;

export interface CartItem {
  key: string;
  garmentId: GarmentId;
  colorId: string;
  size: GarmentSize;
  quantity: number;
  unitPrice: number;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  qualifiesForFreeShipping: boolean;
  amountToFreeShipping: number;
  freeShippingProgress: number;
}

export interface CheckoutFormData {
  fullName: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutFormData, string>>;

export function buildCartItemKey(
  garmentId: GarmentId,
  colorId: string,
  size: GarmentSize,
): string {
  return `${garmentId}::${colorId}::${size}`;
}

export function addItemToCart(
  cart: CartItem[],
  garment: Pick<GarmentProduct, 'id' | 'price'>,
  colorId: string,
  size: GarmentSize,
  quantity = 1,
): CartItem[] {
  const safeQty = Math.max(1, Math.min(20, Math.floor(quantity)));
  const key = buildCartItemKey(garment.id, colorId, size);
  const existing = cart.find((item) => item.key === key);

  if (existing) {
    return cart.map((item) =>
      item.key === key
        ? { ...item, quantity: Math.min(20, item.quantity + safeQty) }
        : item,
    );
  }

  return [
    ...cart,
    {
      key,
      garmentId: garment.id,
      colorId,
      size,
      quantity: safeQty,
      unitPrice: garment.price,
    },
  ];
}

export function updateCartItemQuantity(
  cart: CartItem[],
  key: string,
  delta: number,
): CartItem[] {
  return cart.flatMap((item) => {
    if (item.key !== key) return [item];
    const nextQty = item.quantity + delta;
    if (nextQty <= 0) return [];
    return [{ ...item, quantity: Math.min(20, nextQty) }];
  });
}

export function removeCartItem(cart: CartItem[], key: string): CartItem[] {
  return cart.filter((item) => item.key !== key);
}

export function calculateCartTotals(cart: CartItem[]): CartTotals {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const qualifiesForFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping =
    itemCount === 0 ? 0 : qualifiesForFreeShipping ? 0 : STANDARD_SHIPPING_FEE;
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress =
    subtotal === 0
      ? 0
      : Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return {
    itemCount,
    subtotal,
    shipping,
    total: subtotal + shipping,
    qualifiesForFreeShipping,
    amountToFreeShipping,
    freeShippingProgress,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function filterGarments(
  garments: GarmentProduct[],
  category: GarmentCategory,
): GarmentProduct[] {
  if (category === 'all') return garments;
  return garments.filter((item) => item.category === category);
}

export function resolveGarment(garmentId: GarmentId): GarmentProduct {
  return GARMENTS.find((g) => g.id === garmentId) ?? GARMENTS[0];
}

export function resolveSwatch(colorId: string) {
  return FABRIC_SWATCHES[colorId] ?? FABRIC_SWATCHES.camel;
}

export function validateCheckoutForm(data: CheckoutFormData): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (!data.fullName.trim() || data.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(data.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!data.address.trim() || data.address.trim().length < 5) {
    errors.address = 'Please enter a street delivery address.';
  }

  if (!data.city.trim()) {
    errors.city = 'Please enter your city.';
  }

  if (!data.postalCode.trim() || data.postalCode.trim().length < 3) {
    errors.postalCode = 'Please enter a valid postal code.';
  }

  return errors;
}

export function generateOrderReference(seed?: number): string {
  const base = seed ?? Math.floor(1000 + Math.random() * 9000);
  return `MV-${String(base).slice(-4).padStart(4, '0')}`;
}
