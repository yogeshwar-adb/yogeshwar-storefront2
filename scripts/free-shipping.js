import { events } from '@dropins/tools/event-bus.js';
import { h } from '@dropins/tools/preact.js';

export const FREE_SHIPPING_THRESHOLD = 50;

/**
 * Returns the cart subtotal before tax and shipping, or null when unavailable.
 * @param {object} cartData - Payload of the `cart/data` event.
 * @returns {number|null}
 */
export function getSubtotal(cartData) {
  const value = cartData?.subtotal?.excludingTax?.value;
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Tracks the cart and zeroes out shipping in the OrderSummary once the
 * subtotal is above the free-shipping threshold.
 * @param {object} initialCart - Cart data available at render time.
 * @returns {{isFree: () => boolean, updateLineItems: Function}}
 */
export function createFreeShipping(initialCart) {
  let cart = initialCart;
  const compute = (c) => (getSubtotal(c) ?? 0) > FREE_SHIPPING_THRESHOLD;
  let free = compute(cart);

  events.on('cart/data', (cartData) => {
    cart = cartData;
    free = compute(cartData);
  }, { eager: true });

  const updateLineItems = (lineItems) => {
    if (!free) return lineItems;
    // The cart payload has no shipping field, so derive it from the cart totals
    const gift = cart?.totalGiftOptions;
    const giftExtras = (gift?.giftWrappingForItems?.value ?? 0)
      + (gift?.giftWrappingForOrder?.value ?? 0)
      + (gift?.printedCard?.value ?? 0);
    const base = (cart?.subtotal?.includingDiscountOnly?.value ?? NaN)
      + (cart?.totalTax?.value ?? 0) + giftExtras;
    const cartShipping = Math.max((cart?.total?.includingTax?.value ?? NaN) - base, 0);
    const shippingAmount = Number.isNaN(cartShipping) ? 0 : cartShipping;
    return lineItems
      .filter((item) => item.key !== 'shippingContent')
      .map((item) => {
        const price = item.content?.props?.price;
        const isTotal = ['total-content', 'total-without-tax']
          .includes(item.content?.props?.testId);
        if (!isTotal || typeof price?.props?.amount !== 'number') return item;
        const amount = Math.max(price.props.amount - shippingAmount, 0);
        return {
          ...item,
          content: h(item.content.type, {
            ...item.content.props,
            price: h(price.type, { ...price.props, amount }),
          }),
        };
      });
  };

  return { isFree: () => free, updateLineItems };
}
