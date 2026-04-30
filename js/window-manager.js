// Window Manager
class WindowManager {
  constructor(desktop) {
    this.desktop = desktop;
    this.windows = {};
    this.windowOrder = [];
    this.nextZIndex = 100;
    this.activeWindow = null;
    this.dragging = null;
    this.resizing = null;
    this.dragOffset = { x: 0, y: 0 };
    this.resizeStart = { x: 0, y: 0, w: 0, h: 0 };
    this.minimized = new Set();
  }

  createWindow(title, content, options = {}) {
    const id = 'win-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    const win = {
      id,
      title,
      content,
      x: options.x || 100 + Object.keys(this.windows).length * 30,
      y: options.y || 80 + Object.keys(this.windows).length * 30,
      width: options.width || 800,
      height: options.height || 500,
      minWidth: options.minWidth || 300,
      minHeight: options.minHeight || 200,
      app: options.app || null,
      maximized: false,
      maximizedPrev: null,
      icon: options.icon || '📄'
    };

    this.windows[id] = win;
    this.renderWindow(win);
    this.focusWindow(id);
    
    if (!options.hidden) {
      this.renderWindowDOM(win);
    }
    
    return id;
  }

  renderWindow(win) {
    // Remove existing window DOM
    const existing = document.getElementById(win.id);
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = win.id;
    el.className = 'window';
    el.style.cssText = `
      left: ${win.x}px;
      top: ${win.y}px;
      width: ${win.width}px;
      height: ${win.height}px;
      z-index: ${this.nextZIndex};
      display: flex;
      flex-direction: column;
    `;

    // Title bar
    const titleBar = document.createElement('div');
    titleBar.className = 'window-titlebar';
    
    const titleLeft = document.createElement('div');
    titleLeft.className = 'window-title-left';
    titleLeft.innerHTML = `<span class="window-icon">${win.icon}</span><span class="window-title-text">${win.title}</span>`;
    
    const titleButtons = document.createElement('div');
    titleButtons.className = 'window-buttons';
    
    const minBtn = document.createElement('button');
    minBtn.className = 'window-btn window-btn-min';
    minBtn.innerHTML = '─';
    minBtn.title = 'Minimize';
    minBtn.onclick = (e) => { e.stopPropagation(); this.minimizeWindow(win.id); };
    
    const maxBtn = document.createElement('button');
    maxBtn.className = 'window-btn window-btn-max';
    maxBtn.innerHTML = '□';
    maxBtn.title = 'Maximize';
    maxBtn.onclick = (e) => { e.stopPropagation(); this.toggleMaximize(win.id); };
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'window-btn window-btn-close';
    closeBtn.innerHTML = '✕';
    closeBtn.title = 'Close';
    closeBtn.onclick = (e) => { e.stopPropagation(); this.closeWindow(win.id); };
    
    titleButtons.appendChild(minBtn);
    titleButtons.appendChild(maxBtn);
    titleButtons.appendChild(closeBtn);
    
    titleBar.appendChild(titleLeft);
    titleBar.appendChild(titleButtons);
    
    // Content area
    const contentArea = document.createElement('div');
    contentArea.className = 'window-content';
    contentArea.id = win.id + '-content';
    
    if (typeof win.content === 'string') {
      contentArea.innerHTML = win.content;
    } else if (win.content instanceof HTMLElement) {
      contentArea.appendChild(win.content);
    }
    
    el.appendChild(titleBar);
    el.appendChild(contentArea);
    
    // Resize handles
    const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    handles.forEach(dir => {
      const handle = document.createElement('div');
      handle.className = `resize-handle resize-${dir}`;
      handle.addEventListener('mousedown', (e) => this.startResize(e, win.id, dir));
      el.appendChild(handle);
    });
    
    el.addEventListener('mousedown', () => this.focusWindow(win.id));
    
    titleBar.addEventListener('mousedown', (e) => {
      if (e.target.closest('.window-buttons')) return;
      this.startDrag(e, win.id);
    });
    
    // Double click title to maximize
    titleBar.addEventListener('dblclick', (e) => {
      if (e.target.closest('.window-buttons')) return;
      this.toggleMaximize(win.id);
    });
    
    this.desktop.appendChild(el);
    this.windows[win.id].el = el;
  }

  renderWindowDOM(win) {
    // Alias
    this.renderWindow(win);
  }

  startDrag(e, winId) {
    const win = this.windows[winId];
    if (!win || win.maximized) return;
    
    this.dragging = winId;
    this.dragOffset = {
      x: e.clientX - win.x,
      y: e.clientY - win.y
    };
    
    document.body.style.userSelect = 'none';
    
    const onMove = (e) => {
      if (!this.dragging) return;
      const w = this.windows[this.dragging];
      if (!w) return;
      
      const newX = e.clientX - this.dragOffset.x;
      const newY = e.clientY - this.dragOffset.y;
      
      // Snap to edges
      const snapDist = 20;
      let snapX = newX, snapY = newY;
      
      if (Math.abs(newX) < snapDist) snapX = 0;
      if (Math.abs(newX + w.width - window.innerWidth) < snapDist) snapX = window.innerWidth - w.width;
      if (Math.abs(newY) < snapDist) snapY = 0;
      if (Math.abs(newY + w.height - window.innerHeight) < snapDist) snapY = window.innerHeight - w.height;
      
      w.x = snapX;
      w.y = Math.max(0, snapY);
      
      if (w.el) {
        w.el.style.left = w.x + 'px';
        w.el.style.top = w.y + 'px';
      }
    };
    
    const onUp = () => {
      this.dragging = null;
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  startResize(e, winId, direction) {
    const win = this.windows[winId];
    if (!win || win.maximized) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    this.resizing = { winId, direction };
    this.resizeStart = {
      x: e.clientX,
      y: e.clientY,
      w: win.width,
      h: win.height,
      left: win.x,
      top: win.y
    };
    
    document.body.style.userSelect = 'none';
    
    const onMove = (e) => {
      if (!this.resizing) return;
      const { winId, direction } = this.resizing;
      const w = this.windows[winId];
      if (!w) return;
      
      const dx = e.clientX - this.resizeStart.x;
      const dy = e.clientY - this.resizeStart.y;
      
      const dirs = direction.split('');
      
      if (dirs.includes('e')) {
        w.width = Math.max(w.minWidth, this.resizeStart.w + dx);
      }
      if (dirs.includes('w')) {
        const newW = Math.max(w.minWidth, this.resizeStart.w - dx);
        w.x = this.resizeStart.left + (this.resizeStart.w - newW);
        w.width = newW;
      }
      if (dirs.includes('s')) {
        w.height = Math.max(w.minHeight, this.resizeStart.h + dy);
      }
      if (dirs.includes('n')) {
        const newH = Math.max(w.minHeight, this.resizeStart.h - dy);
        w.y = this.resizeStart.top + (this.resizeStart.h - newH);
        w.height = newH;
      }
      
      if (w.el) {
        w.el.style.left = w.x + 'px';
        w.el.style.top = w.y + 'px';
        w.el.style.width = w.width + 'px';
        w.el.style.height = w.height + 'px';
      }
    };
    
    const onUp = () => {
      this.resizing = null;
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  focusWindow(winId) {
    if (this.activeWindow === winId) return;
    
    // Blur previous
    if (this.activeWindow && this.windows[this.activeWindow]) {
      const prev = this.windows[this.activeWindow];
      if (prev.el) prev.el.classList.remove('window-focused');
    }
    
    this.activeWindow = winId;
    this.nextZIndex += 2;
    
    const win = this.windows[winId];
    if (!win) return;
    
    // Move to end of order
    this.windowOrder = this.windowOrder.filter(id => id !== winId);
    this.windowOrder.push(winId);
    
    if (win.el) {
      win.el.style.zIndex = this.nextZIndex;
      win.el.classList.add('window-focused');
    }
    
    // Restore if minimized
    this.minimized.delete(winId);
    if (win.el) win.el.style.display = 'flex';
  }

  minimizeWindow(winId) {
    const win = this.windows[winId];
    if (!win) return;
    
    this.minimized.add(winId);
    if (win.el) win.el.style.display = 'none';
    
    // Focus next visible window
    for (let i = this.windowOrder.length - 1; i >= 0; i--) {
      const id = this.windowOrder[i];
      if (id !== winId && !this.minimized.has(id)) {
        this.focusWindow(id);
        return;
      }
    }
    this.activeWindow = null;
  }

  toggleMaximize(winId) {
    const win = this.windows[winId];
    if (!win || !win.el) return;
    
    if (win.maximized) {
      // Restore
      win.x = win.maximizedPrev.x;
      win.y = win.maximizedPrev.y;
      win.width = win.maximizedPrev.width;
      win.height = win.maximizedPrev.height;
      win.maximized = false;
      win.maximizedPrev = null;
      win.el.style.left = win.x + 'px';
      win.el.style.top = win.y + 'px';
      win.el.style.width = win.width + 'px';
      win.el.style.height = win.height + 'px';
      win.el.style.borderRadius = '8px';
    } else {
      // Maximize
      win.maximizedPrev = { x: win.x, y: win.y, width: win.width, height: win.height };
      win.x = 0;
      win.y = 27; // Below panel
      win.width = window.innerWidth;
      win.height = window.innerHeight - 27 - 48; // Above dock
      win.maximized = true;
      win.el.style.left = '0px';
      win.el.style.top = '27px';
      win.el.style.width = win.width + 'px';
      win.el.style.height = win.height + 'px';
      win.el.style.borderRadius = '0';
    }
  }

  closeWindow(winId) {
    const win = this.windows[winId];
    if (!win) return;
    
    // Signal app to clean up
    if (win.app && typeof win.app.onClose === 'function') {
      win.app.onClose();
    }
    
    if (win.el) win.el.remove();
    this.minimized.delete(winId);
    this.windowOrder = this.windowOrder.filter(id => id !== winId);
    delete this.windows[winId];
    
    if (this.activeWindow === winId) {
      this.activeWindow = this.windowOrder.length > 0 ? this.windowOrder[this.windowOrder.length - 1] : null;
      if (this.activeWindow && this.windows[this.activeWindow]) {
        this.focusWindow(this.activeWindow);
      }
    }
  }

  getWindowContent(winId) {
    const win = this.windows[winId];
    if (!win || !win.el) return null;
    return win.el.querySelector('.window-content');
  }

  setWindowSize(winId, w, h) {
    const win = this.windows[winId];
    if (!win) return;
    win.width = w;
    win.height = h;
    if (win.el) {
      win.el.style.width = w + 'px';
      win.el.style.height = h + 'px';
    }
  }

  setWindowTitle(winId, title) {
    const win = this.windows[winId];
    if (!win) return;
    win.title = title;
    if (win.el) {
      const titleEl = win.el.querySelector('.window-title-text');
      if (titleEl) titleEl.textContent = title;
    }
  }

  tileWindows() {
    const visible = Object.values(this.windows).filter(w => !this.minimized.has(w.id));
    if (visible.length === 0) return;
    
    const cols = Math.ceil(Math.sqrt(visible.length));
    const rows = Math.ceil(visible.length / cols);
    const w = Math.floor(window.innerWidth / cols);
    const h = Math.floor((window.innerHeight - 27 - 48) / rows);
    
    visible.forEach((win, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      win.x = col * w;
      win.y = 27 + row * h;
      win.width = w;
      win.height = h;
      win.maximized = false;
      if (win.el) {
        win.el.style.left = win.x + 'px';
        win.el.style.top = win.y + 'px';
        win.el.style.width = win.width + 'px';
        win.el.style.height = win.height + 'px';
      }
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = WindowManager;
}
