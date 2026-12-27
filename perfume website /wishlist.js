const $ = id => document.getElementById(id);
const wished = () => products().filter(p => load("wish", []).includes(p.id));
window.drawPage = () => {
  const list = wished();
  $("saved").textContent = `♥ ${list.length} Items Saved`;
  $("wishgrid").innerHTML = list.map(p => `<article class="product">
    <button class="heart" data-wish="${p.id}" aria-label="Unsave">♥</button>
    <img src="${esc(p.img)}" alt="${esc(p.name)}"><h3>${esc(p.name)}</h3><p>Eau de Parfum<br><small>100ml</small></p><p class="price">${money(p.price)}</p>
    <button class="big" data-add="${p.id}">Add to Cart</button><button class="line_btn" data-wish="${p.id}">♡ Remove</button></article>`).join("") || "<p>Nothing saved yet.</p>";
};
$("moveAll").onclick = () => { wished().forEach(p => addToCart(p.id)); save("wish", []); render(); };
$("share").onclick = async () => {
  const text = "My Velora wishlist: " + wished().map(p => p.name).join(", ");
  try { await navigator.clipboard.writeText(text); $("note").textContent = "Copied. Paste it to share."; }
  catch { $("note").textContent = text; }
};
render();
