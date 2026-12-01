
(() => {

  const cfg = window.A3_CONFIG;

  const configured =
    cfg.SUPABASE_URL.startsWith("https://") &&
    !cfg.SUPABASE_URL.includes("YOUR-PROJECT") &&
    cfg.SUPABASE_ANON_KEY.length > 30;

  const db =
    configured && window.supabase
      ? window.supabase.createClient(
          cfg.SUPABASE_URL,
          cfg.SUPABASE_ANON_KEY
        )
      : null;

  const $ = id => document.getElementById(id);

  const loginPanel = $("loginPanel");
  const dashboard = $("dashboard");

  let products = [];

  // Menampilkan pesan
  function msg(id, text) {
    $(id).textContent = text;
  }

  // Format harga
  function rupiah(n) {

    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(n || 0);

  }

  // Escape HTML
  function escapeHtml(s) {

    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  }

  // Reset form
  function reset() {

    $("productForm").reset();

    $("productId").value = "";

    $("available").checked = true;

    $("formTitle").textContent = "Tambah Produk";

    $("saveProduct").textContent = "Simpan Produk";

    msg("formMessage", "");

  }

  // Mengambil produk dari Supabase
  async function refresh() {

    const { data, error } = await db
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {

      msg("formMessage", "Gagal mengambil produk: " + error.message);

      return;

    }

    products = data || [];

    $("totalProducts").textContent = products.length;

    $("activeProducts").textContent =
      products.filter(p => p.available).length;

    $("adminProductList").innerHTML = products.length

      ? products.map(p => `

        <div class="admin-product">

          <img
            src="${escapeHtml(p.image || "https://placehold.co/100x100")}"
            onerror="this.src='https://placehold.co/100x100/f7e8ed/9b7182?text=A3'"
            alt="">

          <div class="prod-text">

            <b>${escapeHtml(p.name)}</b>

            <small>
              ${rupiah(p.price)} ·
              ${escapeHtml(p.category)} ·
              ${p.available ? "Tersedia" : "Disembunyikan"}
            </small>

          </div>

          <div class="mini-actions">

            <button data-edit="${p.id}">
              Edit
            </button>

            <button class="delete" data-delete="${p.id}">
              Hapus
            </button>

          </div>

        </div>

      `).join("")

      : '<p class="muted">Belum ada produk. Tambahkan produk pertama.</p>';

    // Tombol edit
    $("adminProductList")
      .querySelectorAll("[data-edit]")
      .forEach(button => {

        button.onclick = () => edit(button.dataset.edit);

      });

    // Tombol hapus
    $("adminProductList")
      .querySelectorAll("[data-delete]")
      .forEach(button => {

        button.onclick = () => remove(button.dataset.delete);

      });

  }

  // Edit produk
  function edit(id) {

    const p = products.find(
      x => String(x.id) === String(id)
    );

    if (!p) return;

    $("productId").value = p.id;

    $("name").value = p.name;

    $("category").value = p.category;

    $("price").value = p.price;

    $("image").value = p.image || "";

    $("description").value = p.description || "";

    $("available").checked = p.available;

    $("formTitle").textContent = "Edit Produk";

    $("saveProduct").textContent = "Perbarui Produk";

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  }

  // Hapus produk
  async function remove(id) {

    const p = products.find(
      x => String(x.id) === String(id)
    );

    if (!p || !confirm(`Hapus produk "${p.name}"?`)) {
      return;
    }

    const { error } = await db
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {

      msg("formMessage", "Gagal menghapus: " + error.message);

    } else {

      msg("formMessage", "Produk berhasil dihapus.");

      refresh();

    }

  }

  // Memeriksa sesi login
  async function showSession() {

    const {
      data: { session }
    } = await db.auth.getSession();

    loginPanel.hidden = !!session;

    dashboard.hidden = !session;

    if (session) {
      refresh();
    }

  }

  // Login admin
  $("loginForm").addEventListener("submit", async e => {

    e.preventDefault();

    if (!db) {

      msg(
        "loginMessage",
        "Hubungkan Supabase terlebih dahulu. Lihat README.md."
      );

      return;

    }

    msg("loginMessage", "Memeriksa akun...");

    const { error } = await db.auth.signInWithPassword({

      email: $("email").value,

      password: $("password").value

    });

    if (error) {

      msg("loginMessage", error.message);

    } else {

      showSession();

    }

  });

  // Logout
  $("logout").onclick = async () => {

    await db.auth.signOut();

    showSession();

  };

  // Bersihkan form
  $("resetForm").onclick = reset;

  // Tambah atau update produk
  $("productForm").addEventListener("submit", async e => {

    e.preventDefault();

    if (!db) {

      msg("formMessage", "Supabase belum dikonfigurasi.");

      return;

    }

    const payload = {

      name: $("name").value.trim(),

      category: $("category").value,

      price: Number($("price").value),

      image: $("image").value.trim(),

      description: $("description").value.trim(),

      available: $("available").checked

    };

    const id = $("productId").value;

    msg("formMessage", "Menyimpan...");

    const result = id

      ? await db
          .from("products")
          .update(payload)
          .eq("id", id)

      : await db
          .from("products")
          .insert(payload);

    if (result.error) {

      msg(
        "formMessage",
        "Gagal menyimpan: " + result.error.message
      );

      return;

    }

    msg("formMessage", "Produk berhasil disimpan.");

    reset();

    refresh();

  });

  // Jika Supabase belum dikonfigurasi
  if (!db) {

    loginPanel.hidden = false;

    dashboard.hidden = true;

    msg(
      "loginMessage",
      "Isi URL dan anon key Supabase di js/config.js, lalu jalankan SQL pada supabase/schema.sql."
    );

    return;

  }

  db.auth.onAuthStateChange(() => showSession());

  showSession();

})();
