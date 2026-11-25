// to make a line break use "\n"
//tabs are visible on whatsapp
import brand from "../config/brand";
import { getTransferPrice } from "./pricing";
import { formatSurchargePercent } from "./transferSurcharge";

export function createMessage({
  cartItems,
  deliveryInfo,
  totalCartPriceWithDiscount,
  totalCartPriceWithoutDiscount,
  allIceCreamDiscounts,
  totalDiscountAmmount,
  paymentMethod,
  transferSurcharge,
}) {
  const CART_ITEM_BULLET = "•";
  const INDENT = "    "; // Four spaces for indentation

  const createCartItemsList = () => {
    return cartItems
      .map((cartItem) => {
        const product = cartItem.product;

        const itemLine = `*${cartItem.count} -* ${product.name}   ($${
          product.price
        } ${cartItem.count > 1 ? "c/u" : ""})\n`;

        // Check for add-ons
        let addOnsDetails = "";
        let subtotalLine = ""; // Initialize subtotal line for this item
        let hasAddOns =
          product.addOns?.toggleAddons && Object.values(product.addOns.toggleAddons).some((a) => a.included) ||
          product.addOns?.sauces?.chosenSauces?.length > 0;

        if (hasAddOns) {
          addOnsDetails += `${INDENT}*Aderezos:*\n`;
          if (product.addOns?.toggleAddons) {
            for (const [, addon] of Object.entries(product.addOns.toggleAddons)) {
              if (addon.included) {
                addOnsDetails += `${INDENT}${INDENT}- ${addon.name} ($${addon.price})\n`;
              }
            }
          }
          if (product.addOns?.sauces?.chosenSauces?.length > 0) {
            addOnsDetails += `${INDENT}${INDENT}*Salsas:*\n`;
            product.addOns.sauces.chosenSauces.forEach((sauce) => {
              addOnsDetails += `${INDENT}${INDENT}${INDENT}-${sauce} ($${product.addOns.sauces.price})\n`;
            });
          }

          addOnsDetails += `${INDENT}*${product.name} + aderezos ($${product.priceWithAddOns}*)\n`;
        }

        // Calculate subtotal for this item if it has add-ons
        subtotalLine = `${INDENT}*Subtotal: $${cartItem.getTotalCartItemPrice()} ($${
          product.priceWithAddOns || product.price
        } x ${cartItem.count})*\n`;
        if (cartItem.count === 1) {
          subtotalLine = "";
        }

        // Logic to display chosen flavours
        if (product.chosenFlavours) {
          let flavoursList = `${INDENT}*${
            product.chosenFlavours.length > 1 ? "Sabores" : "Sabor"
          }*:\n`;
          product.chosenFlavours.forEach((flavour) => {
            flavoursList += `${INDENT}${INDENT}-${flavour}\n`;
          });

          return itemLine + flavoursList + addOnsDetails + subtotalLine; // Combine item line with add-ons details, subtotal, and flavours
        }

        return itemLine + addOnsDetails + subtotalLine; // Combine item line with add-ons details and subtotal if no flavours
      })
      .join(""); // Join all cart items into a single string
  };

  const cartItemsList = createCartItemsList();
  function formatDiscounts(discounts) {
    return discounts.map(
      (discount) => `\n${discount.name}: - $${discount.amount}`
    );
  }
  const isTransfer = paymentMethod === "transfer";
  const totalWithSurcharge = isTransfer
    ? getTransferPrice(totalCartPriceWithDiscount, transferSurcharge)
    : totalCartPriceWithDiscount;

  return (
    `*Orden*:\n${cartItemsList}` +
    formatDiscounts(allIceCreamDiscounts).join("") +
    `\nTotal: $${totalCartPriceWithDiscount}` +
    (paymentMethod === "cash"
      ? "\n\n*Paga en efectivo*\n"
      : `\n*Total a transferir*: $${totalWithSurcharge} (${formatSurchargePercent(transferSurcharge)})\n\n*Paga con transferencia*: \n${INDENT}ALIAS: ${
          process.env.GATSBY_ALIAS
        }\n${INDENT}TITULAR: ${process.env.GATSBY_OWNER}\n`) +
    (deliveryInfo.isChecked
      ? `*Datos para el delivery*:\n${INDENT}Barrio: ${deliveryInfo.neighborhood}\n${INDENT}Direccion: ${deliveryInfo.address}\n${INDENT}Entrecalles: ${deliveryInfo.crossStreets}` +
        (deliveryInfo.aditionalInfo
          ? `\n${INDENT}Extra: ${deliveryInfo.aditionalInfo}`
          : "")
      : "\n*Retira en el local*")
  );
}

export function createWhatsAppLink(messageData) {
  const message = createMessage(messageData);

  const phoneNumber = brand.contact.whatsappNumber;

  // Encode the message text for use in the URL
  const encodedMessage = encodeURIComponent(message);

  // Create the WhatsApp link with the phone number and pre-filled message
  // Usar el esquema adecuado según el dispositivo
  const link = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  // Return the link
  return link;
}
