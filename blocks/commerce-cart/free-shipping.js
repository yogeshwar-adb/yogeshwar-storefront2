import { events } from '@dropins/tools/event-bus.js';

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

let message;

/**
 * Returns the single free-shipping message element (informational only).
 * Re-appending it on slot rerenders moves it, so it is never duplicated.
 * It is visible only while the subtotal is at or below the threshold.
 * @returns {HTMLElement}
 */
export default function createFreeShippingMessage() {
  if (message) return message;

  message = document.createElement('p');
  message.className = 'cart-free-shipping';
  message.textContent = 'Free shipping on orders over $50';
  message.hidden = true;

  events.on('cart/data', (cartData) => {
    const subtotal = getSubtotal(cartData);
    message.hidden = subtotal === null || subtotal > FREE_SHIPPING_THRESHOLD;
  }, { eager: true });

  return message;
}
