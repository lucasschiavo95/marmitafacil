import assert from "node:assert/strict";
import test from "node:test";
import {
  canChangeOrderStatus,
  customerError,
  deliverySheetText,
  formatShortDate,
  groupByCategory,
  isIsoDate,
  menuNameKey,
  parsePriceToCents,
  parseQuantity,
  productionSheetText,
  readDay,
  shiftDay,
  whatsappHref,
} from "./format.ts";

test("reads Brazilian and dotted prices as cents", () => {
  assert.equal(parsePriceToCents("22,00"), 2200);
  assert.equal(parsePriceToCents("22.00"), 2200);
  assert.equal(parsePriceToCents("1.250,50"), 125050);
  assert.equal(parsePriceToCents("R$ 8"), 800);
  assert.equal(parsePriceToCents(""), null);
  assert.equal(parsePriceToCents("-1"), null);
  assert.equal(parsePriceToCents("0"), 0);
});

test("accepts only real calendar dates", () => {
  assert.equal(isIsoDate("2026-12-25"), true);
  assert.equal(isIsoDate("2026-02-29"), false);
  assert.equal(isIsoDate("2026-13-01"), false);
  assert.equal(isIsoDate("25/12/2026"), false);
});

test("shifts a day across month boundaries", () => {
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDay("2026-01-01", -1), "2025-12-31");
});

test("formats dates for Brazilian readers", () => {
  assert.equal(formatShortDate("2026-12-25"), "25/12/2026");
});

test("builds a WhatsApp link only for a usable phone", () => {
  assert.equal(whatsappHref("11987654321"), "https://wa.me/5511987654321");
  assert.equal(whatsappHref("123"), null);
});

test("keeps a cancelled order closed", () => {
  assert.equal(canChangeOrderStatus("novo", "preparo"), true);
  assert.equal(canChangeOrderStatus("cancelado", "novo"), false);
  assert.equal(canChangeOrderStatus("entregue", "entregue"), false);
});

test("flags an impossible day instead of accepting it", () => {
  assert.deepEqual(readDay("2026-12-25", "2026-12-01"), { day: "2026-12-25", invalid: false });
  assert.deepEqual(readDay("2026-02-31", "2026-12-25"), { day: "2026-12-25", invalid: true });
  assert.deepEqual(readDay(undefined, "2026-12-25"), { day: "2026-12-25", invalid: false });
});

test("treats menu names as the same item despite case and spaces", () => {
  assert.equal(menuNameKey("  Frango   Grelhado "), "frango grelhado");
  assert.equal(menuNameKey("Frango grelhado"), menuNameKey("FRANGO GRELHADO"));
});

test("reads order quantities from 0 to 99", () => {
  assert.equal(parseQuantity(""), 0);
  assert.equal(parseQuantity("2"), 2);
  assert.equal(parseQuantity("100"), null);
  assert.equal(parseQuantity("1.5"), null);
});

const validCustomer = {
  customerName: "Paula Mendes",
  phone: "11 98888-1234",
  neighborhood: "Lapa",
  address: "Rua Catão, 10",
  notes: "Sem cebola",
  payment: "pix",
  deliveryDate: "2026-12-26",
};

test("accepts a complete customer and rejects a short WhatsApp", () => {
  assert.equal(customerError(validCustomer), null);
  assert.equal(customerError({ ...validCustomer, phone: "" }), null);
  assert.equal(customerError({ ...validCustomer, customerName: "A" }), "Informe o nome do cliente.");
  assert.equal(
    customerError({ ...validCustomer, phone: "98888" }),
    "Informe o WhatsApp com DDD, como 11 98888-1234.",
  );
  assert.equal(customerError({ ...validCustomer, payment: "boleto" }), "Escolha a forma de pagamento.");
  assert.equal(customerError({ ...validCustomer, deliveryDate: "2026-02-31" }), "Informe uma data de entrega válida.");
});

test("groups menu and production lines by category", () => {
  const groups = groupByCategory([
    { category: "Marmita", name: "Frango" },
    { category: "Bebida", name: "Suco" },
    { category: "Marmita", name: "Carne" },
  ]);
  assert.deepEqual(
    groups.map(([category, items]) => [category, items.map((item) => item.name)]),
    [
      ["Marmita", ["Frango", "Carne"]],
      ["Bebida", ["Suco"]],
    ],
  );
  assert.deepEqual(
    groupByCategory([
      { category: "Bebida", name: "Suco" },
      { category: "Sobremesa", name: "Pudim" },
      { category: "Marmita", name: "Frango" },
    ]).map(([category]) => category),
    ["Marmita", "Bebida", "Sobremesa"],
  );
});

test("writes the delivery route as plain text", () => {
  const text = deliverySheetText("Sábado, 26 de dezembro", [
    {
      neighborhood: "Lapa",
      customer_name: "Carla Nunes",
      address: "Rua Guaicurus, 90",
      phone: "11 97777-2211",
      notes: "sem salada",
      paid: false,
      total_cents: 5200,
      items: [
        { quantity: 2, name: "Frango grelhado" },
        { quantity: 1, name: "Suco de laranja" },
      ],
    },
  ]);
  assert.match(text, /Entregas de Sábado, 26 de dezembro/);
  assert.match(text, /Carla Nunes/);
  assert.match(text, /Observação: sem salada/);
  assert.match(text, /cobrar R\$\s*52,00/);
});

test("writes the kitchen sheet as plain text", () => {
  const text = productionSheetText(
    "Sexta-feira, 25 de dezembro",
    [
      { category: "Marmita", name: "Frango grelhado", quantity: 2 },
      { category: "Bebida", name: "Suco de laranja", quantity: 1 },
    ],
    2,
  );
  assert.match(text, /2 marmitas/);
  assert.match(text, /2× Frango grelhado/);
  assert.match(text, /1× Suco de laranja/);
});
