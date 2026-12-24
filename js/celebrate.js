// Hearts floating up the screen after a win.
export function celebrate() {
  for (let i = 0; i < 24; i++) {
    const el = document.createElement('span');
    el.className = 'float-heart'; el.textContent = '♥';
    el.style.left = `${(i * 37 + 10) % 100}%`; el.style.fontSize = `${24 + (i % 4) * 12}px`; el.style.animationDelay = `${i * 0.12}s`;
    document.getElementById('popups').appendChild(el);
    setTimeout(() => el.remove(), 7000);
  }
}
