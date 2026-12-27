import React from "react";
import { useStoreStatus } from "../context/StoreStatusContext";

export default function OpenCloseSign() {
  const { status } = useStoreStatus();

  // Mientras se consulta la API por primera vez (o si falló y no hay dato)
  // no mostramos un estado inventado.
  if (status.isOpen === null) return null;

  const isOpen = status.isOpen;
  return (
    <div
      className={`open-close-sign ${isOpen ? "is-open" : "is-closed"}`}
      role="status"
      aria-live="polite"
    >
      <p>{isOpen ? "Abierto" : "Cerrado"}</p>
    </div>
  );
}
