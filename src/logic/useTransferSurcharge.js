import { graphql, useStaticQuery } from "gatsby";

// Hook: recargo por transferencia, leído del env (nodo "TransferSurcharge" creado en gatsby-node.js).
export function useTransferSurcharge() {
  const data = useStaticQuery(graphql`
    {
      allTransferSurcharge {
        nodes {
          transferSurcharge
        }
      }
    }
  `);

  return data?.allTransferSurcharge?.nodes?.[0]?.transferSurcharge;
}
