/**
 * Returns true when a product has a positive numeric price set.
 */
export function hasProductPrice(amount) {
  if (amount === null || amount === undefined || amount === '') return false;
  const num = Number(amount);
  return !Number.isNaN(num) && num > 0;
}

/**
 * Formats a numeric price in Pakistani Rupees (PKR).
 * Returns an empty string when no price is set.
 */
export function formatPKR(amount) {
  if (!hasProductPrice(amount)) return '';
  return `Rs. ${Number(amount).toLocaleString('en-PK')}`;
}
