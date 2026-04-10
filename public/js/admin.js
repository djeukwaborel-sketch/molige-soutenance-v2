/* MOLIGE Admin JS v2.0 */
(function () {
  'use strict';

  // TOASTS
  function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle' };
    toast.innerHTML = `<i class="fas ${icons[type] || icons.success}"></i><span>${msg}</span><button class="toast-close"><i class="fas fa-times"></i></button>`;
    container.appendChild(toast);
    toast.querySelector('.toast-close').addEventListener('click', () => dismiss(toast));
    setTimeout(() => dismiss(toast), 5000);
  }
  function dismiss(el) {
    el.classList.add('hiding');
    setTimeout(() => el.remove(), 300);
  }
  document.querySelectorAll('.toast[data-auto-dismiss]').forEach(t => {
    t.querySelector('.toast-close')?.addEventListener('click', () => dismiss(t));
    setTimeout(() => dismiss(t), 5000);
  });

  // SIDEBAR TOGGLE
  const sidebar = document.getElementById('admin-sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebarClose = document.getElementById('sidebar-close');

  sidebarToggle?.addEventListener('click', () => sidebar?.classList.toggle('open'));
  sidebarClose?.addEventListener('click', () => sidebar?.classList.remove('open'));
  document.addEventListener('click', e => {
    if (window.innerWidth <= 768 && sidebar?.classList.contains('open')) {
      if (!sidebar.contains(e.target) && !sidebarToggle?.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    }
  });

  window.showToast = showToast;
})();
