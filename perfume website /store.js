// Shared by every page. Data is saved in THIS browser only (localStorage).
const DEFAULTS = [["Amber Grace",89,"amber","her floral"],["Noir Essence",95,"noir","him woody"],["Rose Delight",89,"rose","her floral"],["Ocean Breeze",85,"ocean","him fresh"],["Velvet Oud",98,"velvet","him woody"],["Citrus Bloom",82,"citrus","her fresh floral"],["Midnight Musk",92,"midnight","him woody"],["Vanilla Silk",88,"vanilla-silk","her"]]
  .map(([name, price, img, tags], i) => ({ id: "p" + i, name, price, img: img + ".jpg", tags }));
const load = (key, empty) => { try { return JSON.parse(localStorage.getItem("velora_" + key)) ?? empty; } catch { return empty; } };
const save = (key, value) => localStorage.setItem("velora_" + key, JSON.stringify(value));
const products = () => load("products", DEFAULTS);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => "$" + Number(n).toFixed(2);
const me = () => { const email = load("session", null) || sessionStorage.getItem("velora_session"); return load("users", []).find(u => u.email === email); };
const hash = async text => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, "0")).join("");

const card = p => `<article class="product">
  <button class="heart" data-wish="${p.id}" aria-label="Wishlist">${load("wish", []).includes(p.id) ? "♥" : "♡"}</button>
  <img src="${esc(p.img)}" alt="${esc(p.name)}"><h3>${esc(p.name)}</h3><p>Eau de Parfum</p>
  <p class="price">${money(p.price)}</p><button data-add="${p.id}"><svg viewBox="0 0 24 24"><path d="M2 3h3l3 12h11l2-8H6M9 20h.1M18 20h.1"/></svg> Add to Cart</button></article>`;

function render() {
  const grid = document.querySelector(".products");
  if (grid && !document.querySelector(".toolbar")) {
    // Home page: keep its own HTML, only connect the buttons and apply admin edits
    const list = products(), edited = load("products", null);
    grid.querySelectorAll(".product").forEach((el, i) => {
      const p = list[i];
      el.hidden = !p;
      if (!p) return;
      el.querySelector("button:not(.heart)").dataset.add = p.id;
      let heart = el.querySelector(".heart");
      if (!heart) {
        el.insertAdjacentHTML("afterbegin", '<button type="button" class="heart" aria-label="Wishlist"></button>');
        heart = el.firstElementChild;
      }
      heart.dataset.wish = p.id;
      heart.textContent = load("wish", []).includes(p.id) ? "♥" : "♡";
      if (!edited) return;
      el.querySelector("img").src = p.img;
      el.querySelector("img").alt = p.name;
      el.querySelector("h3").textContent = p.name;
      el.querySelector(".price").textContent = money(p.price);
    });
  } else if (grid) {
    const filter = document.querySelector(".filters [aria-pressed=true]")?.dataset.tag || "";
    const sort = document.getElementById("sort")?.value;
    let list = products().filter(p => !filter || p.tags.split(" ").includes(filter));
    if (sort) list.sort((a, b) => sort === "low" ? a.price - b.price : b.price - a.price);
    grid.innerHTML = list.map(card).join("");
  }
  const count = document.querySelector('[aria-label="Cart"] small');
  if (count) count.textContent = Object.values(load("cart", {})).reduce((a, b) => a + b, 0);
  const hearts = document.querySelector('[aria-label="Wishlist"] small');
  if (hearts) hearts.textContent = products().filter(p => load("wish", []).includes(p.id)).length;
  window.drawPage?.();
}

const box = document.createElement("dialog");
box.className = "panel";
document.body.append(box);
function account() {
  const user = me();
  if (!user) return location.href = "login.html";
  box.innerHTML = `<button class="close" data-close>✕</button><h2>My Account</h2><p>Name: ${esc(user.name)}</p><p>Email: ${esc(user.email)}</p><p>Password: ••••••••</p><button class="main" data-signout>Sign out</button>`;
  box.showModal();
}
function addToCart(id) { const cart = load("cart", {}); cart[id] = (cart[id] || 0) + 1; save("cart", cart); }

document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset, label = b.getAttribute("aria-label");
  if (label === "Cart") location.href = "cart.html";
  if (label === "Wishlist" && !d.wish) location.href = "wishlist.html";
  if (label === "Account") account();
  if ("close" in d) box.close();
  if ("signout" in d) { localStorage.removeItem("velora_session"); sessionStorage.removeItem("velora_session"); location.href = "login.html"; }
  if (d.add) {
    addToCart(d.add); render();
    if (b.isConnected) { d.label ??= b.innerHTML; b.textContent = "Added ✓"; setTimeout(() => b.innerHTML = d.label, 1200); }
  }
  if (d.wish) {
    const w = load("wish", []);
    save("wish", w.includes(d.wish) ? w.filter(id => id !== d.wish) : [...w, d.wish]);
    render();
  }
  if (b.parentElement.classList.contains("filters")) {
    [...b.parentElement.children].forEach(x => x.setAttribute("aria-pressed", x === b)); if ("tag" in d) render();
  }
});

document.getElementById("sort")?.addEventListener("change", render);
document.querySelector('[aria-label="Cart"]')?.insertAdjacentHTML("beforebegin", '<button type="button" aria-label="Wishlist"><svg viewBox="0 0 24 24"><path d="M12 21C-4 11 5-1 12 7c7-8 16 4 0 14z"/></svg><small>0</small></button>');
render();

// Fixed header: the spacer keeps the page layout the same
const head = document.querySelector(".header");
if (head) {
  const space = document.createElement("div");
  head.after(space);
  const fit = () => { if (!head.classList.contains("scrolled")) space.style.height = head.offsetHeight + "px"; };
  const onScroll = () => head.classList.toggle("scrolled", scrollY > 10);
  addEventListener("resize", fit);
  addEventListener("load", fit);
  addEventListener("scroll", onScroll);
  fit(); onScroll();
}
