/**
 * CASA FORM store handover settings.
 * The store owner should complete these values before launching the shop.
 */
export const storeConfig = {
  brand: "CASA FORM",
  tagline: "OBJECTS FOR LIVING",
  phone: "",
  // Store owner's WhatsApp number with country code, digits only (example: 9677XXXXXXXX).
  // Leave empty in the demo. Add the actual owner's number before the store goes live.
  whatsapp: "",
  email: "",
  currency: "YER",
  currencyLabelAr: "ر.ي",
  currencyLabelEn: "YER",
  // Current checkout method. Online payment can be integrated in a later phase.
  paymentMethods: ["cod"],
  // Set the delivery fee chosen by the store owner. Leave null until configured.
  // Example: deliveryFee: 2000,
  deliveryFee: null,
  // Optional free-delivery threshold. Set a number or keep null to disable it.
  // Example: freeDeliveryFrom: 50000,
  freeDeliveryFrom: null,
};
