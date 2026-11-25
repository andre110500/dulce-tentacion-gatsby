import React, { useEffect, useState } from "react";
import { getTransferPrice } from "../logic/pricing";
import { useTransferSurcharge } from "../logic/useTransferSurcharge";

export function SharedCardDescription({ product, units = 1 }) {
  const transferSurcharge = useTransferSurcharge();
  const [animate, setAnimate] = useState(false);

  // Trigger animation when units change
  useEffect(() => {
    console.log("animting");
    setAnimate(true);
    const timer = setTimeout(() => {
      setAnimate(false); // Reset animation class after it completes
    }, 500); // Match this duration with your CSS animation duration

    return () => clearTimeout(timer); // Cleanup timer on unmount
  }, [units]);

  // Function to capitalize the first letter of a string
  const capitalizeFirstLetter = (string) => {
    if (!string) return ""; // Handle empty string
    return string.charAt(0).toUpperCase() + string.slice(1);
  };

  // Function to format description with line breaks and dots
  const formatDescription = (description) => {
    if (!description) return ""; // Handle empty description
    const sentences = description
      .split(".")
      .map((line) => line.trim())
      .filter(Boolean); // Split by dot and trim
    return sentences.map((line, index) => (
      <span key={index}>
        {line}
        {line && "."} {/* Add a dot at the end of each line */}
        <br /> {/* Add line break after each line */}
      </span>
    ));
  };
  return (
    <div className="description">
      <p className="name">{product.name}</p>
      <div className={`subtotal ${animate ? "animate" : ""}`}>
        <p className="subtotal__price">
          $ {product.price * units}
          <span className="subtotal__label"> Efectivo</span>
        </p>
        <p className="subtotal__price subtotal__price--transfer">
          $ {getTransferPrice(product.price * units, transferSurcharge)}
          <span className="subtotal__label"> Transferencia</span>
        </p>
      </div>
      <p className="description-string">
        {formatDescription(capitalizeFirstLetter(product.description))}
      </p>
    </div>
  );
}
