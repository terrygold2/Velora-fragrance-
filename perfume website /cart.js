const $ = id => document.getElementById(id);
const items = () => Object.entries(load("cart", {})).map(([id, qty]) => ({ p: products().find(p => p.id === id), qty })).filter(l => l.p);
window.drawPage = () => {
  const list = items(), total = list.reduce((t, l) => t + l.p.price * l.qty, 0);
  const notes = { "amber.jpg": "Warm amber, vanilla<br>&amp; sandalwood", "rose.jpg": "Damask rose, peony<br>&amp; musk" };
  $("lines").innerHTML = list.map(({ p, qty }) => `<div class="row"><img src="${esc(p.img)}" alt="${esc(p.name)}">
    <div class="info"><h3>${esc(p.name)}</h3><p>Eau de Parfum — 100ml</p><p class="notes">${notes[p.img] || ""}</p>
      <button data-qty="${p.id}" data-by="${-qty}"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/></svg> <u>Remove</u></button></div>
    <span class="price">${money(p.price)}</span>
    <div class="qty"><button data-qty="${p.id}" data-by="-1" aria-label="Less">−</button>${qty}<button data-qty="${p.id}" data-by="1" aria-label="More">+</button></div>
    <span class="sum">${money(p.price * qty)}</span></div>`).join("") || "<p class='empty'>Your cart is empty.</p>";
  $("count").textContent = `Subtotal (${list.reduce((t, l) => t + l.qty, 0)} items)`;
  $("sub").textContent = $("total").textContent = money(total);
};
document.addEventListener("click", e => {
  const d = e.target.closest("button")?.dataset;
  if (!d?.qty) return;
  const cart = load("cart", {});
  cart[d.qty] = (cart[d.qty] || 0) + Number(d.by);
  if (cart[d.qty] <= 0) delete cart[d.qty];
  save("cart", cart); render();
});
$("checkout").onclick = () => {
  const list = items();
  if (!list.length) return $("note").textContent = "Your cart is empty.";
  if (!me()) return location.href = "login.html";
  save("orders", [...load("orders", []), { email: me().email, date: new Date().toISOString(), items: list.map(l => ({ id: l.p.id, qty: l.qty, price: l.p.price })) }]);
  save("cart", {}); render(); $("note").textContent = "Demo order placed. No money was taken.";
};
render();
