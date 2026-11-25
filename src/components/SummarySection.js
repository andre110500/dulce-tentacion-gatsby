import React from "react";

import { GlobalContext } from "../context/GlobalContext";
import { getTransferPrice } from "../logic/pricing";
import { useTransferSurcharge } from "../logic/useTransferSurcharge";

import { useContext } from "react";
export default function SummarySection({
  getTotalCartPriceWithDiscount,
  isDeliveryChecked,
  getAllIceCreamDiscounts,
}) {
  const { getTotalCartPriceWithoutDiscount } = useContext(GlobalContext);
  const transferSurcharge = useTransferSurcharge();
  console.log(JSON.stringify(getAllIceCreamDiscounts()));
  const noDisccount =
    getTotalCartPriceWithDiscount() == getTotalCartPriceWithoutDiscount();
  const total = getTotalCartPriceWithDiscount();
  const transferTotal = getTransferPrice(total, transferSurcharge);
  return (
    <section className="summary">
      <h3>{noDisccount ? "Total del carrito" : "Detalle:"} </h3>

      <div className="container">
        {!noDisccount && (
          <p>
            Productos: <span>$ {getTotalCartPriceWithoutDiscount()}</span>
          </p>
        )}

        {getAllIceCreamDiscounts().length > 0 &&
          getAllIceCreamDiscounts().map((discount, index) => (
            <p key={index}>
              {discount.name} <span>- ${discount.amount}</span>
            </p>
          ))}

        <div className="summary-total">
          <p className={`summary-total__line ${noDisccount ? "summary-total__line--big" : ""}`}>
            Efectivo: <span>$ {total}</span>
          </p>
          <p className="summary-total__line summary-total__line--transfer">
            Transferencia: <span>$ {transferTotal}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
