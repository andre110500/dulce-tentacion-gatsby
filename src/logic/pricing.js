// El porcentaje del recargo por transferencia se lee del env del repo
// (GATSBY_TRANSFER_SURCHARGE). No hay valores hardcodeados ni fallbacks.
export function getTransferPrice(price, transferSurcharge) {
  return Math.round(price * (1 + transferSurcharge));
}