import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./helpers/setup-environment.mjs";

const { FaqItem } = await import("../components/FaqItem.tsx");

test("FAQ renders an optional semantic list without changing plain answers", () => {
  const plain = renderToStaticMarkup(createElement(FaqItem, { question: "Regalos", answer: "Un regalo\n\nAlias: alias-de-prueba" }));
  assert.ok(plain.includes("Alias: alias-de-prueba"));
  assert.ok(!plain.includes("<ul"));
  const list = renderToStaticMarkup(createElement(FaqItem, {
    question: "Vestimenta", answer: "Colores a evitar:", bullets: ["Beige", "Rosa", "Blanco"],
  }));
  assert.match(list, /<ul\b/);
  for (const color of ["Beige", "Rosa", "Blanco"]) assert.ok(list.includes(`<li>${color}</li>`));
  assert.ok(list.includes('aria-expanded="false"'));
});
