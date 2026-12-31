// Los elementos de las listas no guardan un id. Se les pone una marca que heredan sus copias al editarlos,
// para reconocerlos aunque cambien de lugar.
const marcas = new WeakMap();
let siguiente = 1;
export function idDe(x) {
  if (!marcas.has(x)) marcas.set(x, `e${siguiente++}`);
  return marcas.get(x);
}
export const heredar = (copia, de) => { if (marcas.has(de)) marcas.set(copia, marcas.get(de)); return copia; };
