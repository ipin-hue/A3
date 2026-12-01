
(() => {
  "use strict";

  const cfg = window.A3_CONFIG || {};
  const WHATSAPP_NUMBER = String(cfg.WHATSAPP_NUMBER || "").replace(/\D/g, "");
  const CART_STORAGE_KEY = "a3beads_cart_v1";
  const NOTE_STORAGE_KEY = "a3beads_cart_note_v1";

  const demoProducts = [
    {
      id: "demo-1",
      name: "Gelang Bunga Pastel",
      category: "Aksesori",
      price: 25000,
      description: "Gelang manik warna pastel yang manis untuk menemani harimu.",
      image: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=80",
      available: true
    },
    {
      id: "demo-2",
      name: "Kalung Beads Ceria",
      category: "Aksesori",
      price: 35000,
      description: "Rangkaian manik warna-warni dengan sentuhan playful.",
      image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=700&q=80",
      available: true
    },
    {
      id: "demo-3",
      name: "Charm Handmade",
      category: "Souvenir",
      price: 18000,
      description: "Gantungan kecil yang cocok jadi hadiah untuk orang tersayang.",
      image: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=700&q=80",
      available: true
    },
    {
      id: "demo-4",
      name: "Aksesori Eksklusif",
      category: "Dekorasi",
      price: 45000,
      description: "Detail handmade untuk mempercantik sudut favoritmu.",
      image: "https://images.unsplash.com/photo-1576021182211-9ea8dced3690?auto=format&fit=crop&w=700&q=80",
      available: true
    }
  ];

  const rupiah = value => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

  const waLink = message =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  const validConfig =
    typeof cfg.SUPABASE_URL === "string" &&
    cfg.SUPABASE_URL.startsWith("https://") &&
    typeof cfg.SUPABASE_ANON_KEY === "string" &&
    cfg.SUPABASE_ANON_KEY.length > 30;

  const supabaseClient =
    validConfig && window.supabase
      ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
      : null;

  const grid = document.getElementById("productGrid");
  const toast = document.getElementById("toast");
  const cartOverlay = document.getElementById("cartOverlay");
  const cartItemsEl = document.getElementById("cartItems");
  const cartCountEl = document.getElementById("cartCount");
  const cartTotalEl = document.getElementById("cartTotal");
  const cartNoteEl = document.getElementById("cartNote");
  const checkoutButton = document.getElementById("checkoutWhatsApp");

  let products = [...demoProducts];
  let cart = readCart();
  let activeCategory = "Semua";
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
      if (!Array.isArray(saved)) return [];

      return saved
        .filter(item => item && item.id !== undefined && Number(item.price) >= 0)
        .map(item => ({
          id: String(item.id),
          name: String(item.name || "Produk A3 Beads"),
          price: Number(item.price) || 0,
          image: String(item.image || ""),
          quantity: Math.max(1, Math.min(99, parseInt(item.quantity, 10) || 1))
        }));
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }

  function getCartQuantity() {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  function getCartTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  function renderProducts() {
    if (!grid) return;

    const shown = products.filter(product =>
      product.available !== false &&
      (activeCategory === "Semua" || product.category === activeCategory)
    );

    grid.innerHTML = shown.length
      ? shown.map(product => `
        <article class="product-card">
          <div class="product-photo">
            <img
              src="${escapeHtml(product.image || "")}"
              alt="${escapeHtml(product.name)}"
              loading="lazy"
              onerror="this.src='https://placehold.co/600x600/f7e8ed/9b7182?text=A3+Beads'">
            <span class="product-tag">${escapeHtml(product.category || "Handmade")}</span>
          </div>

          <div class="product-info">
            <h3>${escapeHtml(product.name)}</h3>
            <p>${escapeHtml(product.description || "Kreasi handmade A3 Beads.")}</p>

            <div class="product-bottom">
              <span class="price">${rupiah(product.price)}</span>
              <div class="product-actions">
                <button class="buy-small" type="button" data-add="${escapeHtml(product.id)}">
                  + Keranjang
                </button>
                <button class="buy-direct" type="button" data-direct="${escapeHtml(product.id)}">
                  Pesan langsung
                </button>
              </div>
            </div>
          </div>
        </article>
      `).join("")
      : '<div class="loading">Belum ada produk pada kategori ini.</div>';
  }

  function addToCart(productId) {
    const product = products.find(item => String(item.id) === String(productId));
    if (!product) return;

    const existing = cart.find(item => item.id === String(product.id));

    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + 1);
    } else {
      cart.push({
        id: String(product.id),
        name: product.name,
        price: Number(product.price) || 0,
        image: product.image || "",
        quantity: 1
      });
    }

    saveCart();
    renderCart();
    showToast(`${product.name} ditambahkan ke keranjang.`);
  }

  function changeQuantity(productId, amount) {
    const item = cart.find(entry => entry.id === String(productId));
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
      cart = cart.filter(entry => entry.id !== String(productId));
    } else {
      item.quantity = Math.min(99, item.quantity);
    }

    saveCart();
    renderCart();
  }

  function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== String(productId));
    saveCart();
    renderCart();
    showToast("Produk dihapus dari keranjang.");
  }

  function renderCart() {
    if (!cartItemsEl) return;

    const quantity = getCartQuantity();

    if (cartCountEl) {
      cartCountEl.textContent = quantity > 99 ? "99+" : String(quantity);
    }

    if (cartTotalEl) {
      cartTotalEl.textContent = rupiah(getCartTotal());
    }

    if (checkoutButton) {
      checkoutButton.disabled = cart.length === 0;
    }

    if (!cart.length) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <span>♡</span>
          <b>Keranjang masih kosong</b>
          <p>Yuk, pilih kreasi handmade favoritmu.</p>
          <button class="button button-outline" type="button" data-close-cart>
            Mulai belanja
          </button>
        </div>`;
      return;
    }

    cartItemsEl.innerHTML = cart.map(item => `
      <article class="cart-item">
        <img
          src="${escapeHtml(item.image || "https://placehold.co/120x120/f7e8ed/9b7182?text=A3")}"
          alt="${escapeHtml(item.name)}"
          onerror="this.src='https://placehold.co/120x120/f7e8ed/9b7182?text=A3'">

        <div class="cart-item-info">
          <b>${escapeHtml(item.name)}</b>
          <small>${rupiah(item.price)} / produk</small>

          <div class="quantity-control">
            <button type="button" data-qty-minus="${escapeHtml(item.id)}">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-qty-plus="${escapeHtml(item.id)}">+</button>
          </div>
        </div>

        <div class="cart-item-side">
          <strong>${rupiah(item.price * item.quantity)}</strong>
          <button class="remove-item" type="button" data-remove="${escapeHtml(item.id)}">
            Hapus
          </button>
        </div>
      </article>
    `).join("");
  }

  function openCart() {
    if (!cartOverlay) return;

    cartOverlay.classList.add("is-open");
    cartOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("cart-open");

    document.getElementById("cartClose")?.focus();
  }

  function closeCart() {
    if (!cartOverlay) return;

    cartOverlay.classList.remove("is-open");
    cartOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cart-open");
  }

  function checkoutWhatsApp() {
    if (!cart.length) {
      showToast("Keranjang masih kosong.");
      return;
    }

    if (!WHATSAPP_NUMBER) {
      showToast("Nomor WhatsApp belum diatur di js/config.js.");
      return;
    }

    const lines = cart.map((item, index) =>
      `${index + 1}. ${item.name}\n   ${item.quantity} x ${rupiah(item.price)} = ${rupiah(item.price * item.quantity)}`
    );

    const note = cartNoteEl ? cartNoteEl.value.trim() : "";

    const message = [
      "Halo A3 Beads! Saya ingin memesan:",
      "",
      ...lines,
      "",
      `TOTAL: ${rupiah(getCartTotal())}`,
      "",
      "CATATAN / REQUEST PESANAN:",
      note || "Tidak ada catatan khusus.",
      "",
      "Mohon konfirmasi ketersediaan produk, detail pengiriman, ongkir, dan pembayaran. Terima kasih!"
    ].join("\n");

    window.open(waLink(message), "_blank", "noopener");
  }

  // Tombol pada kartu produk.
  if (grid) {
    grid.addEventListener("click", event => {
      const addButton = event.target.closest("[data-add]");
      const directButton = event.target.closest("[data-direct]");

      if (addButton) {
        addToCart(addButton.dataset.add);
      }

      if (directButton) {
        const product = products.find(
          item => String(item.id) === directButton.dataset.direct
        );

        if (!product) return;

        if (!WHATSAPP_NUMBER) {
          showToast("Nomor WhatsApp belum diatur di js/config.js.");
          return;
        }

        const message = [
          "Halo A3 Beads! Saya tertarik memesan:",
          "",
          `Produk: ${product.name}`,
          `Harga: ${rupiah(product.price)}`,
          "",
          "Apakah produk ini masih tersedia?"
        ].join("\n");

        window.open(waLink(message), "_blank", "noopener");
      }
    });
  }

  // Tombol pada daftar keranjang.
  if (cartItemsEl) {
    cartItemsEl.addEventListener("click", event => {
      const plus = event.target.closest("[data-qty-plus]");
      const minus = event.target.closest("[data-qty-minus]");
      const remove = event.target.closest("[data-remove]");
      const close = event.target.closest("[data-close-cart]");

      if (plus) changeQuantity(plus.dataset.qtyPlus, 1);
      if (minus) changeQuantity(minus.dataset.qtyMinus, -1);
      if (remove) removeFromCart(remove.dataset.remove);
      if (close) closeCart();
    });
  }

  document.getElementById("cartToggle")?.addEventListener("click", openCart);
  document.getElementById("cartClose")?.addEventListener("click", closeCart);

  cartOverlay?.addEventListener("click", event => {
    if (event.target === cartOverlay) closeCart();
  });

  checkoutButton?.addEventListener("click", checkoutWhatsApp);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeCart();
  });

  // Simpan catatan request sementara di browser.
  if (cartNoteEl) {
    cartNoteEl.value = localStorage.getItem(NOTE_STORAGE_KEY) || "";

    cartNoteEl.addEventListener("input", () => {
      localStorage.setItem(NOTE_STORAGE_KEY, cartNoteEl.value);
    });
  }

  // Filter kategori.
  document.querySelectorAll(".chip").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");
      activeCategory = button.dataset.category || "Semua";
      renderProducts();
    });
  });

  // Link WhatsApp custom dan kontak.
  const customOrder = document.getElementById("customOrder");
  const contactWhatsApp = document.getElementById("contactWhatsApp");

  if (customOrder && WHATSAPP_NUMBER) {
    customOrder.href = waLink(
      "Halo A3 Beads! Saya ingin bertanya tentang pemesanan custom."
    );
  }

  if (contactWhatsApp && WHATSAPP_NUMBER) {
    contactWhatsApp.href = waLink(
      "Halo A3 Beads! Saya ingin bertanya tentang produk."
    );
  }

  // Tahun footer.
  const yearEl = document.getElementById("year");

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Ambil produk online dari Supabase.
  async function loadProducts() {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .eq("available", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Gagal memuat produk Supabase:", error);
        showToast("Produk online belum dapat dimuat. Periksa koneksi.");
      } else {
        products = data || [];
      }
    }

    renderProducts();
    renderCart();
  }

  renderCart();
  loadProducts();

})();
