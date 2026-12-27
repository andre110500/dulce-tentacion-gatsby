import "../assets/scss/carrito.scss";
import React, { useEffect, useState, useRef } from "react";
import { GlobalContext, triggerAlert } from "../context/GlobalContext";
import { useStoreStatus } from "../context/StoreStatusContext";

import { useContext } from "react";
import { Link, graphql, useStaticQuery } from "gatsby";

import Swal from "sweetalert2";
import { createWhatsAppLink, createMessage } from "../logic/whatsappLink";
import { useTransferSurcharge } from "../logic/useTransferSurcharge";
import { formatSurchargePercent } from "../logic/transferSurcharge";

import CartItem from "../components/CartItem";
import SummarySection from "../components/SummarySection";
import DeliverySection from "../components/DeliverySection";
import { BannerSection } from "../components/BannerSection";

import { FaArrowRight, FaCopy } from "react-icons/fa";
import { TbCopyCheckFilled } from "react-icons/tb";

import { StaticImage } from "gatsby-plugin-image";
import MobileShopNav from "../components/MobileShopNav";

function formatNextOpen(nextOpenAt, timezone) {
  if (!nextOpenAt) return null;
  try {
    const target = new Date(nextOpenAt);
    const now = new Date();
    const dayFormat = new Intl.DateTimeFormat("es-AR", {
      timeZone: timezone,
      day: "2-digit",
      month: "2-digit",
    });
    const timeFormat = new Intl.DateTimeFormat("es-AR", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const time = timeFormat.format(target);
    return dayFormat.format(target) === dayFormat.format(now)
      ? `hoy a las ${time}`
      : `el ${dayFormat.format(target)} a las ${time}`;
  } catch (error) {
    return null;
  }
}

export default function Cart() {
  const { dispatch, cartItems, getTotalCartPriceWithoutDiscount } =
    useContext(GlobalContext);
  const { status } = useStoreStatus();
  const isStoreClosed = status.isOpen === false;
  const nextOpenText = formatNextOpen(status.nextOpenAt, status.timezone);
  const closedMessage =
    status.mode === "closed" || !nextOpenText
      ? "Estamos cerrados por el momento. Volvemos a abrir en nuestro próximo horario de atención."
      : `Estamos cerrados. Abrimos ${nextOpenText}.`;
  const transferSurcharge = useTransferSurcharge();
  const [deliveryInfo, setDeliveryInfo] = useState({});
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [textCopied, setTextCopied] = useState(false);

  const flavourData = useStaticQuery(graphql`
    query CartFlavours {
      allFlavour {
        nodes {
          apiRoute
          name
          imgUrl
          outOfStock
          localImage {
            childImageSharp {
              gatsbyImageData(width: 56, height: 56, layout: FIXED)
            }
          }
        }
      }
      allDiscount {
        nodes {
          _id
          name
          value
          quantity
          type
          productId
        }
      }
    }
  `);
  const sauceFlavours = flavourData.allFlavour.nodes.filter(
    (flavour) => flavour.apiRoute === "generic/sauce"
  );
  const allFlavours = flavourData.allFlavour.nodes;
  const discounts = flavourData.allDiscount.nodes;

  function getAllIceCreamDiscounts() {
    const result = [];

    for (const discount of discounts) {
      const count = cartItems.reduce((acc, item) => {
        if (item.product._id === discount.productId) {
          return acc + item.count;
        }
        return acc;
      }, 0);

      const numberOfCombos = Math.floor(count / discount.quantity);

      for (let i = 0; i < numberOfCombos; i++) {
        result.push({
          name: discount.name.charAt(0).toUpperCase() + discount.name.slice(1),
          amount: discount.value,
        });
      }
    }

    return result;
  }

  function getTotalDiscountAmmount() {
    let total = 0;
    getAllIceCreamDiscounts().forEach((discount) => {
      total += discount.amount;
    });
    return total;
  }

  function getTotalCartPriceWithDiscount() {
    return getTotalCartPriceWithoutDiscount() - getTotalDiscountAmmount();
  }

  //get deliveryInfo from localStorage if there is any
  //and populate form with it
  useEffect(() => {
    let deliveryInfoString = localStorage.getItem("deliveryInfo");

    if (deliveryInfoString) {
      const deliveryInfo = JSON.parse(deliveryInfoString);

      setDeliveryInfo({ ...deliveryInfo });
    }
  }, []);

  //add deliveryInfo to localStorage on every state update
  useEffect(() => {
    //save  deliveryInfo to local storage
    if (Object.keys(deliveryInfo).length > 0) {
      const deliveryInfoString = JSON.stringify(deliveryInfo);
      localStorage.setItem("deliveryInfo", deliveryInfoString);
    }

    ///////////////////////////
  }, [deliveryInfo]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isStoreClosed) {
      Swal.fire({
        title: "Estamos cerrados",
        text: closedMessage,
        icon: "info",
        confirmButtonText: "Entendido",
      });
      return;
    }
    if (e.target.checkValidity()) {
      console.log(paymentMethod);
      const messageData = {
        cartItems,
        paymentMethod,
        deliveryInfo,
        totalCartPriceWithoutDiscount: getTotalCartPriceWithoutDiscount(),
        totalCartPriceWithDiscount: getTotalCartPriceWithDiscount(),
        totalDiscountAmmount: getTotalDiscountAmmount(),
        allIceCreamDiscounts: getAllIceCreamDiscounts(),
        transferSurcharge,
      };

      const whatsappLink = createWhatsAppLink(messageData);

      // Create a promise that resolves after 5 seconds
      const timeoutPromise = new Promise((resolve) => {
        setTimeout(resolve, 5000);
      });

      try {
        // Race between the fetch and the timeout
        const formData = new FormData();
        formData.append("access_key", "8df3012b-2cf0-4553-ad88-6c31eaef515c");
        formData.append("message", createMessage(messageData));

        const response = await Promise.race([
          fetch("https://api.web3forms.com/submit", {
            method: "POST",
            body: formData,
          }),
          timeoutPromise,
        ]);

        if (response && response.json) {
          const data = await response.json();
          console.log("Success:", data);
        }
      } catch (error) {
        console.error("Error:", error);
      }

      // Show success message and continue with the flow
      Swal.fire({
        title: "Gracias!",
        html: `En caso de no haberse enviado el mensaje con tu pedido reintentalo <a href="${whatsappLink}" target="_blank">acá</a>.`,
        icon: "info",
        confirmButtonText: "OK",
      });

      // Reset the cart and redirect
      dispatch({ type: "reset" });
      window.scrollTo(0, 0);

      // Check if device is mobile
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      if (isMobile) {
        // On mobile, try to open WhatsApp app
        // If the app is installed and the browser has permission to open it, this will open it
        // If not, it will fall back to WhatsApp Web in a new tab
        window.location.href = whatsappLink;
      } else {
        // On PC, always open in new tab
        window.open(whatsappLink, "_blank");
      }
    } else {
      const formElements = e.target.elements;
      for (const element of formElements) {
        e.target.reportValidity();
      }
      // Focus the first invalid field manually
      //fallback for firefox on mobile
      const form = e.target;
      const firstInvalid = form.querySelector(":invalid");
      if (firstInvalid) {
        firstInvalid.focus();
      }
    }
  }

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setTextCopied(true);
      triggerAlert("Alias copiado al portapapeles");
      console.log("Copied to clipboard: " + text); // Optional: Show a confirmation
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  };

  ///////////////////////////
  return (
    <main id="cart" className={cartItems.length === 0 ? "cart-empty-page" : ""}>
      <div className="content">
        <BannerSection h2="Acá podés completar tu pedido" h1="Carrito">
          <StaticImage src="../images/cart-banner.jpg" />
        </BannerSection>

        {isStoreClosed && (
          <div className="store-closed-notice" role="alert">
            <strong>Estamos cerrados 😴</strong>
            <p>{closedMessage}</p>
            <p>Podés armar tu pedido y enviarlo cuando volvamos a abrir.</p>
          </div>
        )}

        {cartItems.length > 0 ? (
          <>
            <div className="container">
              <section className="product-cards">
                {cartItems.map((cartItem, index) => {
                  return (
                    <CartItem cartItem={cartItem} sauceFlavours={sauceFlavours} allFlavours={allFlavours} key={`cart-item-${index}`} />
                  );
                })}
              </section>
              <form
                noValidate
                id="checkout-form"
                autoComplete="on"
                onSubmit={(e) => handleSubmit(e)}
              >
                {cartItems.length > 1 && (
                  <SummarySection
                    isDeliveryChecked={deliveryInfo.isChecked}
                    getTotalCartPriceWithDiscount={
                      getTotalCartPriceWithDiscount
                    }
                    getAllIceCreamDiscounts={getAllIceCreamDiscounts}
                  />
                )}
                <DeliverySection
                  handleSubmit={handleSubmit}
                  deliveryInfo={deliveryInfo}
                  setDeliveryInfo={setDeliveryInfo}
                />

                <section className="payment options">
                  <label
                    className={`option ${paymentMethod === "cash" && "checked"
                      }`}
                  >
                    <span>Efectivo</span>
                    <input
                      type="radio"
                      name="payment"
                      value="cash"
                      required
                      onClick={(e) => {
                        setPaymentMethod(e.target.value);
                      }}
                    />
                  </label>

                  <label
                    className={`option ${paymentMethod === "transfer" && "checked"
                      }`}
                  >
                    <span>Transferencia {formatSurchargePercent(transferSurcharge)} de recargo</span>
                    <input
                      type="radio"
                      name="payment"
                      value="transfer"
                      onClick={(e) => {
                        setPaymentMethod(e.target.value);
                      }}
                    />
                  </label>
                  {paymentMethod === "transfer" && (
                    <>
                      <p
                        className="alias"
                        onClick={() =>
                          copyToClipboard(process.env.GATSBY_ALIAS)
                        }
                      >
                        Alias :{" "}
                        <span style={{ color: "blue" }}>
                          {process.env.GATSBY_ALIAS}
                        </span>
                        {textCopied ? (
                          <TbCopyCheckFilled size={"1.3rem"} />
                        ) : (
                          <FaCopy size={"1.3rem"} />
                        )}
                      </p>
                      <p className="titular">
                        Titular:
                        <span>{process.env.GATSBY_OWNER}</span>
                      </p>
                    </>
                  )}
                </section>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={isStoreClosed}
                >
                  {isStoreClosed ? "Cerrado por ahora" : "Finalizar"}
                </button>
              </form>
            </div>
            <p className="info">
              Al presionar "Finalizar", se abrirá un chat de WhatsApp con toda
              la info de tu pedido pre-cargada. Solo deberás enviarla y nosotros
              haremos el resto.
            </p>
          </>
        ) : (
          <div className="empty">
            <StaticImage
              src="../images/sad-shopping-cart.png"
              alt="Carrito vacio"
              placeholder="blurred"
              className="sad-shopping-cart"
            />
            <p>No hay nada acá, ¿por qué no agregás algo?</p>
            <Link to="/catalogo" className="empty-cta">
              Ver catálogo
              <FaArrowRight aria-hidden="true" />
            </Link>
            <StaticImage
              src="../images/anime-girl-thinking.png"
              alt=""
              placeholder="blurred"
              className="empty-character"
            />
          </div>
        )}
      </div>
      <MobileShopNav currentPage="cart" />
    </main>
  );
}
