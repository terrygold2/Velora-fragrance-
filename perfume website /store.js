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

// Keep the main navigation available on small screens on every storefront page.
const mobileMenuStyles = document.createElement("style");
mobileMenuStyles.textContent = `
  .menu-toggle { display:none; width:42px; height:42px; border:1px solid #c99c66; border-radius:50%; background:#f8eee6; color:#2b2118; }
  .menu-toggle svg { width:22px; height:22px; }
  .mobile-menu { display:none; }
  @media (max-width:768px) {
    .header.header { flex-wrap:wrap; padding-left:4%; padding-right:4%; }
    .menu-toggle { display:grid; place-items:center; order:2; margin-left:auto; flex:none; }
    .nav_icon { order:3; gap:12px; margin-left:14px; }
    .mobile-menu { position:absolute; top:100%; left:0; right:0; z-index:21; padding:10px 5% 16px; background:#f8eee6; box-shadow:0 8px 16px #2b1b1222; }
    .mobile-menu.open { display:grid; }
    .mobile-menu a { padding:12px 8px; color:inherit; font-size:18px; text-decoration:none; border-bottom:1px solid #e3d2c0; }
    .mobile-menu a:last-child { border-bottom:0; }
  }
`;
document.head.append(mobileMenuStyles);
document.querySelectorAll(".header").forEach((head, index) => {
  const nav = head.querySelector(".nav");
  const icons = head.querySelector(".nav_icon");
  if (!nav || !icons) return;

  const menuId = `mobile-menu-${index}`;
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "menu-toggle";
  toggle.setAttribute("aria-label", "Open navigation menu");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", menuId);
  toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';

  const menu = document.createElement("div");
  menu.className = "mobile-menu";
  menu.id = menuId;
  menu.setAttribute("aria-label", "Mobile navigation");
  [...nav.querySelectorAll("a")].forEach(link => menu.append(link.cloneNode(true)));
  head.insertBefore(toggle, icons);
  head.append(menu);

  const close = () => {
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation menu");
  };
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  });
  menu.addEventListener("click", e => {
    if (e.target.closest("a")) close();
  });
  document.addEventListener("click", e => {
    if (!head.contains(e.target)) close();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") close();
  });
});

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
