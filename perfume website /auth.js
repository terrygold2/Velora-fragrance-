const form = document.querySelector("form[data-mode]"), msg = form.querySelector(".msg");
form.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b?.classList.contains("eye")) { const i = b.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; }
  if (b?.classList.contains("social_btn")) msg.textContent = "Social login needs a server. Please use email for now.";
  if (b?.classList.contains("forgot")) msg.textContent = "Password reset needs a server. It is not available in this demo.";
});
form.addEventListener("submit", async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form)), users = load("users", []), email = f.email.trim().toLowerCase();
  const up = form.dataset.mode === "up";
  if (up && f.password !== f.confirm) return msg.textContent = "Passwords do not match.";
  const password = await hash(f.password);
  if (up) {
    if (users.some(u => u.email === email)) return msg.textContent = "That email already has an account.";
    save("users", [...users, { name: f.name.trim(), email, password, joined: new Date().toISOString() }]);
  } else if (!users.some(u => u.email === email && u.password === password)) return msg.textContent = "Wrong email or password.";
  localStorage.removeItem("velora_session"); sessionStorage.removeItem("velora_session");
  if (up || f.remember) save("session", email); else sessionStorage.setItem("velora_session", email);
  location.href = "index.html";
});
