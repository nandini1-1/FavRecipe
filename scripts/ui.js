function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.style.borderColor = type === 'error' ? 'rgba(255, 81, 81, 0.35)' : 'rgba(180, 234, 5, 0.25)';
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 3200);
}

function setupMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (!toggle || !navLinks) return;
  toggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

function safeText(value) {
  return String(value || '').trim();
}

document.addEventListener('DOMContentLoaded', () => {
  setupMobileMenu();
});
