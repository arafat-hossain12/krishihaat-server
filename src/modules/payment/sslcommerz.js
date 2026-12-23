import { config } from "../../config/index.js";
import { HttpError } from "../../utils/HttpError.js";

const base = () => (config.ssl.isLive ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com");

// Step 1: ask SSLCommerz for a hosted payment page URL.
export async function initSession({ order, buyer }) {
  if (!config.ssl.storeId || !config.ssl.storePassword) {
    throw new HttpError(503, "Payment gateway is not configured on the server");
  }
  const cb = (kind) => `${config.serverUrl}/api/payment/${kind}/${order.tranId}`;
  const form = new URLSearchParams({
    store_id: config.ssl.storeId,
    store_passwd: config.ssl.storePassword,
    total_amount: String(order.totalAmount),
    currency: "BDT",
    tran_id: order.tranId,
    success_url: cb("success"),
    fail_url: cb("fail"),
    cancel_url: cb("cancel"),
    product_name: `${order.cropName} (${order.quantityKg} kg)`,
    product_category: "Agro",
    product_profile: "general",
    shipping_method: "NO",
    cus_name: buyer.name || "Customer",
    cus_email: buyer.email,
    cus_add1: order.deliveryAddress,
    cus_city: order.deliveryDistrict,
    cus_country: "Bangladesh",
    cus_phone: order.buyerPhone,
  });

  let data;
  try {
    const res = await fetch(`${base()}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    data = await res.json();
  } catch {
    throw new HttpError(502, "Could not reach the payment gateway. Please try again.");
  }
  if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
    throw new HttpError(502, data.failedreason || "Payment gateway rejected the request");
  }
  return data.GatewayPageURL;
}

// Step 2: never trust the browser redirect; ask SSLCommerz whether val_id is really paid.
export async function validatePayment(valId) {
  const url =
    `${base()}/validator/api/validationserverAPI.php?` +
    new URLSearchParams({
      val_id: valId,
      store_id: config.ssl.storeId,
      store_passwd: config.ssl.storePassword,
      format: "json",
    });
  try {
    const res = await fetch(url);
    return await res.json();
  } catch {
    return null;
  }
}
