// Recargo por transferencia: el valor se lee del env del repo
// gatsby-node.js (GATSBY_TRANSFER_SURCHARGE). No hay valores hardcodeados.

// Formatea el recargo como texto, p. ej. "+5%".
export function formatSurchargePercent(surcharge) {
  return `+${Math.round(surcharge * 100)}%`;
}
