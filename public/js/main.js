/* ================================================================
   MOLIGE SARL - Main JS v2.0
   ================================================================ */

(function () {
  'use strict';

  // ============================================================
  // TOASTS
  // ============================================================
  function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };
    toast.innerHTML = `<i class="fas ${icons[type] || icons.success}"></i><span>${msg}</span><button class="toast-close"><i class="fas fa-times"></i></button>`;
    container.appendChild(toast);
    toast.querySelector('.toast-close').addEventListener('click', () => dismissToast(toast));
    setTimeout(() => dismissToast(toast), 5000);
  }

  function dismissToast(toast) {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }

  // Auto-dismiss existing toasts
  document.querySelectorAll('.toast[data-auto-dismiss]').forEach(toast => {
    toast.querySelector('.toast-close')?.addEventListener('click', () => dismissToast(toast));
    setTimeout(() => dismissToast(toast), 5000);
  });

  window.showToast = showToast;

  // ============================================================
  // HEADER SCROLL EFFECT
  // ============================================================
  const header = document.getElementById('main-header');
  let lastScroll = 0;
  window.addEventListener('scroll', () => {
    const s = window.scrollY;
    if (header) {
      header.classList.toggle('header-scrolled', s > 20);
    }
    // Scroll-top button
    const scrollBtn = document.getElementById('scroll-top');
    if (scrollBtn) scrollBtn.classList.toggle('visible', s > 400);
    lastScroll = s;
  }, { passive: true });

  document.getElementById('scroll-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ============================================================
  // MOBILE NAV
  // ============================================================
  const hamburger = document.getElementById('hamburger');
  const nav = document.getElementById('main-nav');
  const overlay = document.getElementById('mobile-overlay');

  function openNav() {
    hamburger?.classList.add('open');
    nav?.classList.add('open');
    overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeNav() {
    hamburger?.classList.remove('open');
    nav?.classList.remove('open');
    overlay?.classList.remove('open');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', () => nav?.classList.contains('open') ? closeNav() : openNav());
  overlay?.addEventListener('click', closeNav);

  // ============================================================
  // SEARCH SUGGESTIONS
  // ============================================================
  const searchInput = document.getElementById('search-input');
  const suggestions = document.getElementById('search-suggestions');
  let searchTimer;

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const q = searchInput.value.trim();
    if (q.length < 2) { suggestions?.classList.remove('open'); return; }
    searchTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (data.products && data.products.length) {
          suggestions.innerHTML = data.products.map(p =>
            `<a href="/product/${p.slug}" class="suggestion-item">
              <img src="${p.image_url || ''}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/40'">
              <div><div class="suggestion-name">${p.name}</div><div class="suggestion-price">${parseInt(p.price).toLocaleString()} CFA</div></div>
            </a>`
          ).join('');
          suggestions.classList.add('open');
        } else {
          suggestions.classList.remove('open');
        }
      } catch { suggestions.classList.remove('open'); }
    }, 300);
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.header-search')) suggestions?.classList.remove('open');
  });

  // ============================================================
  // ADD TO CART (Server-side)
  // ============================================================
  window.addToCart = async function (product_id, name, price, discount, stock, img, qty = 1) {
    if (parseInt(stock) <= 0) { showToast('Rupture de stock', 'error'); return; }
    try {
      const res = await fetch('/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id, quantity: qty })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${name} ajouté au panier !`, 'success');
        // Update badge
        const badge = document.getElementById('cart-badge');
        if (badge) badge.textContent = data.count;
      } else if (res.status === 401 || res.redirected) {
        showToast('Connectez-vous pour ajouter au panier', 'info');
        setTimeout(() => window.location.href = '/auth/login?redirect=' + encodeURIComponent(window.location.pathname), 1200);
      } else {
        showToast(data.message || 'Erreur lors de l\'ajout', 'error');
      }
    } catch (err) {
      showToast('Erreur réseau', 'error');
    }
  };

  // Add to cart buttons
  document.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.preventDefault();
      if (this.disabled) { showToast('Produit indisponible', 'error'); return; }
      const { id, name, price, discount, stock, img } = this.dataset;
      const original = this.innerHTML;
      this.disabled = true;
      this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Ajout...';
      await window.addToCart(id, name, price, discount, stock, img);
      setTimeout(() => {
        this.disabled = false;
        this.innerHTML = original;
      }, 800);
    });
  });

  // Wishlist buttons
  document.querySelectorAll('.wishlist-btn').forEach(btn => {
    btn.addEventListener('click', async function (e) {
      e.preventDefault();
      const { id } = this.dataset;
      try {
        const res = await fetch('/account/wishlist/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_id: id })
        });
        if (res.redirected || res.status === 401) {
          showToast('Connectez-vous pour gérer vos favoris', 'info');
          return;
        }
        const data = await res.json();
        if (data.success) {
          const icon = this.querySelector('i');
          const added = data.action === 'added';
          if (icon) { icon.className = added ? 'fas fa-heart' : 'far fa-heart'; }
          this.classList.toggle('active', added);
          showToast(added ? 'Ajouté aux favoris !' : 'Retiré des favoris', added ? 'success' : 'info');
        }
      } catch { showToast('Erreur réseau', 'error'); }
    });
  });

  // ============================================================
  // NEWSLETTER
  // ============================================================
  document.getElementById('newsletter-form')?.addEventListener('submit', async function (e) {
    e.preventDefault();
    const email = document.getElementById('newsletter-email')?.value;
    if (!email) return;
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      showToast(data.message || (data.success ? 'Inscription réussie !' : 'Erreur'), data.success ? 'success' : 'error');
      if (data.success) document.getElementById('newsletter-email').value = '';
    } catch { showToast('Erreur réseau', 'error'); }
  });

  // ============================================================
  // PASSWORD TOGGLE
  // ============================================================
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', function () {
      const targetId = this.dataset.target;
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      const icon = this.querySelector('i');
      if (icon) icon.className = isPassword ? 'fas fa-eye-slash' : 'fas fa-eye';
    });
  });

  // ============================================================
  // FORM LOADING STATE
  // ============================================================
  document.querySelectorAll('form:not(#newsletter-form):not(#filter-form)').forEach(form => {
    form.addEventListener('submit', function () {
      const submitBtn = this.querySelector('[type="submit"]');
      if (submitBtn && !submitBtn.classList.contains('no-loading')) {
        submitBtn.disabled = true;
        const orig = submitBtn.innerHTML;
        submitBtn.dataset.orig = orig;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Chargement...';
      }
    });
  });

})();
