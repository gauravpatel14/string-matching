import {deliverables, renderDeliverable} from "./deliverables.mjs";

const page = document.querySelector("#page");
function render() {
  const requested = location.hash.slice(1);
  const id = Object.hasOwn(deliverables, requested) ? requested : "design";
  document.querySelector("#crumb").textContent = deliverables[id].title;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  renderDeliverable(page, id);
}
window.addEventListener("hashchange", render);
render();
