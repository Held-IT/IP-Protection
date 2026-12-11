/**
 * Typed `getElementById`: `byId('toggle', HTMLInputElement)` returns an
 * HTMLInputElement, and throws early when the markup and the script drift apart.
 *
 * @template {HTMLElement} T
 * @param {string} id
 * @param {{ new (): T }} [type]
 * @returns {T}
 */
export function byId(id, type) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  if (type && !(element instanceof type)) throw new Error(`#${id} is not a ${type.name}`);
  return /** @type {T} */ (element);
}
