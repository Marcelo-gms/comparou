import assert from "node:assert/strict";
import { test } from "node:test";
import { diversify, groupVariants, isSameModel, variantLabels } from "./variants";

const p = (id: number, name: string, storeId = "s1") => ({ id, name, storeId });

test("agrupa cor e voltagem da mesma loja", () => {
  const groups = groupVariants([
    p(1, "Mousepad Gamer Ryvel Pink, RGB, 800x300mm"),
    p(2, "Mousepad Gamer Ryvel Black, RGB, 800x300mm"),
    p(3, "Compressor Smart Air 1,5Hp 220V Pressure"),
    p(4, "Compressor Smart Air 1,5Hp 110V Pressure"),
    p(5, "Mousepad Gamer Ryvel White, RGB, 800x300mm", "outra-loja"),
  ]);
  assert.deepEqual(groups.map((g) => g.map((x) => x.id)), [[1, 2], [3, 4], [5]]);
});

test("não junta capacidade ou modelo diferentes", () => {
  const groups = groupVariants([
    p(1, "Fritadeira Air Fryer Brinox Ceramic Life 5 Litros 220V"),
    p(2, "Fritadeira Air Fryer Brinox Ceramic Life 12 Litros 220V"),
    p(3, "Smartphone Honor XD7 256GB 8GB RAM Tela 6,77\" - Preto"),
    p(4, "Smartphone Honor X7C 256GB 8GB RAM Tela 6,77\" - Preto"),
    p(5, "Smartphone Samsung Galaxy A17 128GB 4GB RAM - Azul"),
    p(6, "Smartphone Samsung Galaxy A17 256GB 8GB RAM - Azul"),
  ]);
  assert.equal(groups.length, 6);
});

test("grupos saem na ordem da entrada, com o melhor colocado primeiro", () => {
  const groups = groupVariants([p(9, "Fone Bowie WM02 Preto"), p(2, "Caneca"), p(1, "Fone Bowie WM02 Branco")]);
  assert.deepEqual(groups.map((g) => g.map((x) => x.id)), [[9, 1], [2]]);
});

test("rótulo da variante é o que muda no nome", () => {
  assert.deepEqual(variantLabels(["Fone Bowie WM02 Roxo - Baseus", "Fone Bowie WM02 Azul Claro - Baseus"]), [
    "Roxo",
    "Azul Claro",
  ]);
});

test("mesmo modelo em outra loja", () => {
  assert.ok(isSameModel("Air Fryer Britânia BFR40PI 4,35 Litros Preto", "Fritadeira Britania BFR40PI 4,35L Inox 127V"));
  assert.ok(!isSameModel("Air Fryer Britânia BFR40PI 4,35 Litros", "Air Fryer Britânia BFR30 3 Litros"));
  assert.ok(!isSameModel("Smart TV Philco 32 Roku", "Smart TV Philco 43 Roku"));
});

test("no máximo 2 seguidos da mesma loja", () => {
  const out = diversify(["a", "a", "a", "a", "b", "c", "a"], (x) => [x]).join("");
  assert.equal(out, "aabaaca");
});

test("intercala loja e categoria ao mesmo tempo", () => {
  // [loja, categoria]
  const items = [["f", "air"], ["f", "air"], ["f", "air"], ["g", "air"], ["h", "tv"]];
  const out = diversify(items, (x) => x).map((x) => x.join(":"));
  assert.deepEqual(out, ["f:air", "f:air", "h:tv", "f:air", "g:air"]);
});
