
(() => {
  const $ = s => document.querySelector(s);
  const all = s => document.querySelectorAll(s);

  const loadData = (key, fallback = []) =>
    typeof load === "function" ? load(key, fallback) :
    JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));

  const saveData = (key, value) => {
    if (typeof save === "function") save(key, value);
    else localStorage.setItem(key, JSON.stringify(value));
  };

  const users = () => loadData("users", []);

  const myEmail = () =>
    sessionStorage.getItem("velora_session") ||
    localStorage.getItem("velora_session") ||
    loadData("session", null);

  let user = null;

  const hashPassword = async value => {
    if (typeof hash === "function") return hash(value);

    const data = new TextEncoder().encode(value);
    const result = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(result))
      .map(x => x.toString(16).padStart(2, "0"))
      .join("");
  };

  const logout = () => {
    sessionStorage.removeItem("velora_session");
    localStorage.removeItem("velora_session");
    location.href = "login.html";
  };

  function getUser() {
    return users().find(
      u => u.email.toLowerCase() === myEmail()?.toLowerCase()
    );
  }

  function updateUser(changes) {
    saveData(
      "users",
      users().map(u =>
        u.email === user.email ? { ...u, ...changes } : u
      )
    );

    user = getUser();
  }

  function setAvatar(element, photo, name) {
    if (!element) return;

    element.style.backgroundImage = photo
      ? `url("${photo}")`
      : "";

    element.textContent = photo
      ? ""
      : (name?.trim()[0] || "?").toUpperCase();
  }

  function showName() {
    const icon = $('.nav_icon [aria-label="Account"]');
    if (!icon) return;

    const current = getUser();

    if (!current) return;

    const face = document.createElement("span");

    face.style.cssText = `
      display:grid;
      place-items:center;
      width:36px;
      height:36px;
      border-radius:50%;
      border:2px solid #c99c66;
      background:#ecd8c4 center/cover no-repeat;
      color:#2b1a10;
      font:600 18px 'Cormorant Garamond',serif;
    `;

    if (current.photo) {
      face.style.backgroundImage = `url("${current.photo}")`;
    } else {
      face.textContent = current.name.trim()[0].toUpperCase();
    }

    icon.replaceChildren(face);
    icon.title = current.name;
  }

  // Account navigation icon
  const accountIcon = $('.nav_icon [aria-label="Account"]');

  if (accountIcon) {
    accountIcon.addEventListener("click", e => {
      e.preventDefault();
      e.stopImmediatePropagation();

      location.href = getUser()
        ? "account.html"
        : "login.html";
    }, true);
  }

  if ($("#details")) {
    user = getUser();

    if (!user) {
      location.replace("login.html");
      return;
    }

    function fill() {
      user = getUser();

      all(".fullname").forEach(el => {
        el.textContent = user.name;
      });

      $("#hello").textContent =
        "Welcome back, " + user.name.split(" ")[0];

      $("#sideemail").textContent = user.email;

      $("#since").textContent =
        "Member since " +
        new Date(user.joined || Date.now()).getFullYear();

      $("#fullname").value = user.name;
      $("#email").value = user.email;
      $("#phone").value = user.phone || "";
      $("#dob").value = user.dob || "";
      $("#address").value = user.address || "";

      $("#pw").value = "";
      $("#newpass").value = "";
      $("#confirmpass").value = "";

      setAvatar($("#sideavatar"), user.photo, user.name);

      all(".welcome .avatar").forEach(el => {
        setAvatar(el, user.photo, user.name);
      });

      showName();
    }

    fill();

    // Toggle password visibility
    all(".eye").forEach(button => {
      button.addEventListener("click", () => {
        const input = $("#" + button.dataset.for);

        if (!input) return;

        input.type =
          input.type === "password" ? "text" : "password";
        button.setAttribute(
          "aria-label",
          input.type === "password" ? "Show password" : "Hide password"
        );
      });
    });

    // Save account details
    $("#details").addEventListener("submit", async e => {
      e.preventDefault();

      const status = $("#saved");

      const changes = {
        name: $("#fullname").value.trim(),
        phone: $("#phone").value.trim(),
        dob: $("#dob").value
      };

      if (!changes.name) {
        status.textContent = "Please enter your full name.";
        return;
      }

      const current = $("#pw").value;
      const next = $("#newpass").value;
      const confirm = $("#confirmpass").value;

      if (next || confirm || current) {
        if (!current || !next || !confirm) {
          status.textContent = "Complete all three password fields.";
          return;
        }

        if (next !== confirm) {
          status.textContent = "The new passwords don't match.";
          return;
        }

        if (await hashPassword(current) !== user.password) {
          status.textContent = "Your current password is incorrect.";
          return;
        }

        changes.password = await hashPassword(next);
      }

      updateUser(changes);
      fill();

      status.textContent = "Your account details have been saved.";
    });

    // Cancel changes
    $(".cancel").addEventListener("click", () => {
      fill();
      $("#saved").textContent = "";
    });

    // Save address
    $("#addressform").addEventListener("submit", e => {
      e.preventDefault();

      updateUser({
        address: $("#address").value.trim()
      });

      $("#addressed").textContent = "Address saved successfully.";
    });

    // Upload profile picture
    $("#editphoto").addEventListener("click", () => {
      $("#photo").click();
    });
    $("#editphoto-camera")?.addEventListener("click", () => {
      $("#photo").click();
    });

    $("#photo").addEventListener("change", e => {
      const file = e.target.files[0];

      if (!file) return;

      if (!file.type.startsWith("image/")) {
        alert("Please select an image.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("Please choose an image smaller than 5MB.");
        return;
      }

      const reader = new FileReader();

      reader.onload = event => {
        const img = new Image();
        img.onerror = () => alert("Could not load the selected image.");

        img.onload = () => {
          const canvas = document.createElement("canvas");
          const size = Math.min(img.width, img.height);

          canvas.width = 240;
          canvas.height = 240;

          canvas.getContext("2d").drawImage(
            img,
            (img.width - size) / 2,
            (img.height - size) / 2,
            size,
            size,
            0,
            0,
            240,
            240
          );

          updateUser({
            photo: canvas.toDataURL("image/jpeg", 0.85)
          });

          fill();
          $("#photo").value = "";
        };

        img.src = event.target.result;
      };

      reader.readAsDataURL(file);
    });

    // Sidebar navigation
    all("[data-view]").forEach(button => {
      button.addEventListener("click", () => {
        all("[data-view]").forEach(item => {
          item.classList.toggle("on", item === button);
        });

        all("[data-panel]").forEach(panel => {
          panel.hidden =
            panel.dataset.panel !== button.dataset.view;
        });
      });
    });

    // Display orders
    const orders = loadData("orders", []).filter(order =>
      [order.email, order.user].includes(user.email)
    );

    const orderList = $("#orderlist");
    orderList.replaceChildren();

    if (!orders.length) {
      orderList.textContent = "You haven't placed any orders yet.";
    } else {
      orders.forEach(order => {
        const item = document.createElement("p");

        const quantity = (order.items || []).reduce(
          (total, product) => total + (product.qty || 0), 0
        );

        const total = (order.items || []).reduce(
          (sum, product) =>
            sum + (product.qty || 0) * (product.price || 0), 0
        );

        const amount = typeof money === "function"
          ? money(total)
          : "₦" + total.toLocaleString();

        item.textContent = `${quantity} item(s) · ${amount}`;

        orderList.append(item);
      });
    }

    // Wishlist count
    const wishlist = loadData("wish", []);

    $("#wishcount").textContent = wishlist.length;

    // Logout
    $("#out").addEventListener("click", logout);

    // Keep account icon updated
    window.addEventListener("pageshow", showName);
  }
})();

