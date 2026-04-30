// Utility functions for Ubuntu Web OS

function $(selector, parent = document) {
  return parent.querySelector(selector);
}

function $$(selector, parent = document) {
  return Array.from(parent.querySelectorAll(selector));
}

function formatTime(date) {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  return `${hours}:${String(minutes).padStart(2, '0')}`;
}

function formatDate(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

function formatFullDate(date) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function throttle(fn, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      fn.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Clock update for panel
function updatePanelClock() {
  const clockEl = document.getElementById('panel-clock');
  const dateEl = document.getElementById('panel-date');
  if (!clockEl || !dateEl) return;
  
  const now = new Date();
  clockEl.textContent = formatTime(now);
  dateEl.textContent = formatDate(now);
}

// Battery icon
function getBatteryIcon(level) {
  if (level >= 90) return '🔋';
  if (level >= 70) return '🔋';
  if (level >= 40) return '🔋';
  if (level >= 20) return '🪫';
  return '🪫';
}

// Network icon
function getNetworkIcon() {
  return '📶';
}

// Sound icon
function getSoundIcon(level) {
  if (level === 0) return '🔇';
  if (level < 33) return '🔈';
  if (level < 66) return '🔉';
  return '🔊';
}

// Generate unique IDs
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
