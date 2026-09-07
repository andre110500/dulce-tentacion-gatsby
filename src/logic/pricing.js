export const TRANSFER_SURCHARGE = 0.05;

export function getTransferPrice(price) {
  return Math.round(price * (1 + TRANSFER_SURCHARGE));
}