export const PAYMENT_METHODS = [
  { id: "binance", label: "Binance" },
  { id: "pago-movil", label: "Pago Móvil" },
  { id: "efectivo", label: "Efectivo" },
  { id: "zelle", label: "Zelle" },
  { id: "paypal", label: "PayPal" },
];

export function paymentMethodLabel(id) {
  return PAYMENT_METHODS.find((method) => method.id === id)?.label || id;
}
