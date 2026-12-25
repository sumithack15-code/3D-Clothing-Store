import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToCart,
  calculateCartTotals,
  filterGarments,
  formatCurrency,
  removeCartItem,
  updateCartItemQuantity,
  validateCheckoutForm,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from './storeLogic';
import { GARMENTS } from '../data/catalog';

test('addItemToCart adds new items and merges identical garment/color/size', () => {
  const coat = GARMENTS[0];
  const initial = addItemToCart([], coat, 'camel', 'M');
  assert.equal(initial.length, 1);
  assert.equal(initial[0].quantity, 1);

  const merged = addItemToCart(initial, coat, 'camel', 'M');
  assert.equal(merged.length, 1);
  assert.equal(merged[0].quantity, 2);

  const distinct = addItemToCart(merged, coat, 'obsidian', 'M');
  assert.equal(distinct.length, 2);
});

test('updateCartItemQuantity increments, decrements, clamps, and removes at zero', () => {
  const blazer = GARMENTS[1];
  const cart = addItemToCart([], blazer, 'obsidian', 'L');
  const key = cart[0].key;

  const doubled = updateCartItemQuantity(cart, key, 1);
  assert.equal(doubled[0].quantity, 2);

  const backToOne = updateCartItemQuantity(doubled, key, -1);
  assert.equal(backToOne[0].quantity, 1);

  const removed = updateCartItemQuantity(backToOne, key, -1);
  assert.equal(removed.length, 0);
});

test('removeCartItem removes matching entry only', () => {
  let cart = addItemToCart([], GARMENTS[0], 'camel', 'S');
  cart = addItemToCart(cart, GARMENTS[1], 'obsidian', 'M');

  const updated = removeCartItem(cart, cart[0].key);
  assert.equal(updated.length, 1);
  assert.equal(updated[0].garmentId, 'blazer');
});

test('calculateCartTotals computes free shipping threshold accurately', () => {
  const emptyTotals = calculateCartTotals([]);
  assert.equal(emptyTotals.itemCount, 0);
  assert.equal(emptyTotals.subtotal, 0);
  assert.equal(emptyTotals.shipping, 0);
  assert.equal(emptyTotals.total, 0);

  const belowThreshold = addItemToCart([], GARMENTS[1], 'obsidian', 'M'); // $980
  const totalsBelow = calculateCartTotals(belowThreshold);
  assert.equal(totalsBelow.subtotal, 980);
  assert.equal(totalsBelow.shipping, STANDARD_SHIPPING_FEE);
  assert.equal(totalsBelow.qualifiesForFreeShipping, false);
  assert.equal(totalsBelow.amountToFreeShipping, FREE_SHIPPING_THRESHOLD - 980);

  const aboveThreshold = addItemToCart([], GARMENTS[0], 'camel', 'L'); // $1,480
  const totalsAbove = calculateCartTotals(aboveThreshold);
  assert.equal(totalsAbove.subtotal, 1480);
  assert.equal(totalsAbove.shipping, 0);
  assert.equal(totalsAbove.total, 1480);
  assert.equal(totalsAbove.qualifiesForFreeShipping, true);
  assert.equal(totalsAbove.freeShippingProgress, 100);
});

test('formatCurrency formats whole USD values', () => {
  assert.equal(formatCurrency(1480), '$1,480');
  assert.equal(formatCurrency(980), '$980');
});

test('filterGarments returns accurate subsets', () => {
  assert.equal(filterGarments(GARMENTS, 'all').length, 3);
  assert.equal(filterGarments(GARMENTS, 'outerwear').length, 2);
  assert.equal(filterGarments(GARMENTS, 'tailoring').length, 1);
  assert.equal(filterGarments(GARMENTS, 'tailoring')[0].id, 'blazer');
});

test('validateCheckoutForm catches empty/invalid fields and accepts valid data', () => {
  const invalidErrors = validateCheckoutForm({
    fullName: '',
    email: 'not-an-email',
    address: '12',
    city: '',
    postalCode: '1',
  });
  assert.ok(invalidErrors.fullName);
  assert.ok(invalidErrors.email);
  assert.ok(invalidErrors.address);
  assert.ok(invalidErrors.city);
  assert.ok(invalidErrors.postalCode);

  const validErrors = validateCheckoutForm({
    fullName: 'Elena Rossi',
    email: 'elena@example.com',
    address: 'Via Montenapoleone 14',
    city: 'Milan',
    postalCode: '20121',
  });
  assert.deepEqual(validErrors, {});
});
