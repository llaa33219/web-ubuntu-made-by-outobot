// Virtual In-Memory Filesystem
class VirtualFileSystem {
  constructor() {
    this.fs = null;
    this.init();
  }

  init() {
    // Load from localStorage or create fresh
    const saved = (typeof localStorage !== "undefined") ? localStorage.getItem("ubuntu-web-os-fs") : null;
    if (saved) {
      try {
        this.fs = JSON.parse(saved);
        return;
      } catch(e) {}
    }
    this.createFresh();
  }

  createFresh() {
    const now = new Date().toISOString();
    this.fs = {
      '/': {
        type: 'dir',
        name: '/',
        children: {},
        mtime: now
      }
    };

    // Create standard directory structure
    this.mkdir('/home');
    this.mkdir('/home/user');
    this.mkdir('/home/user/Desktop');
    this.mkdir('/home/user/Documents');
    this.mkdir('/home/user/Downloads');
    this.mkdir('/home/user/Music');
    this.mkdir('/home/user/Pictures');
    this.mkdir('/home/user/Videos');
    this.mkdir('/home/user/Templates');
    this.mkdir('/home/user/Public');
    this.mkdir('/etc');
    this.mkdir('/etc/apt');
    this.mkdir('/usr');
    this.mkdir('/usr/bin');
    this.mkdir('/usr/lib');
    this.mkdir('/usr/share');
    this.mkdir('/var');
    this.mkdir('/var/log');
    this.mkdir('/tmp');
    this.mkdir('/mnt');
    this.mkdir('/media');
    this.mkdir('/opt');
    this.mkdir('/srv');
    this.mkdir('/root');
    this.mkdir('/dev');
    this.mkdir('/proc');
    this.mkdir('/sys');

    // Create sample files
    this.writeFile('/home/user/Documents/welcome.txt', 
      'Welcome to Ubuntu Web OS!\n\nThis is a virtual filesystem running entirely in your browser.\nFeel free to explore and create files.\n\nBest regards,\nThe Ubuntu Web OS Team\n');
    
    this.writeFile('/home/user/Documents/notes.txt',
      'My Notes:\n- Remember to explore the terminal\n- Try the file manager\n- Check out the text editor\n');
    
    this.writeFile('/home/user/.bashrc',
      '# ~/.bashrc: executed by bash(1) for non-login shells.\nexport PS1="\\[\\e]0;\\u@\\h: \\w\\a\\]${debian_chroot:+($debian_chroot)}\\[\\033[01;32m\\]\\u@\\h\\[\\033[00m\\]:\\[\\033[01;34m\\]\\w\\[\\033[00m\\]\\$ "\nexport EDITOR=gedit\n');
    
    this.writeFile('/home/user/.profile',
      '# ~/.profile\nexport PATH="$HOME/bin:$PATH"\n');
    
    this.writeFile('/etc/hostname', 'ubuntu-web-os\n');
    this.writeFile('/etc/os-release',
      'NAME="Ubuntu Web OS"\nVERSION="24.04 LTS (Noble Numbat)"\nID=ubuntu-web\nPRETTY_NAME="Ubuntu Web OS 24.04 LTS"\nVERSION_ID="24.04"\nHOME_URL="https://ubuntu.com"\n');
    
    this.writeFile('/etc/apt/sources.list',
      '# Ubuntu Web OS repositories\ndeb http://archive.ubuntu.com/ubuntu/ noble main restricted\ndeb http://archive.ubuntu.com/ubuntu/ noble universe multiverse\n');

    this.save();
  }

  save() {
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem('ubuntu-web-os-fs', JSON.stringify(this.fs));
    } catch(e) {
      console.warn('Could not save filesystem to localStorage', e);
    }
  }

  resolvePath(path) {
    if (!path || path === '') return '/home/user';
    
    // Handle ~ as home
    if (path === '~') return '/home/user';
    if (path.startsWith('~/')) path = '/home/user' + path.substring(1);
    
    // Remove trailing slash except for root
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    
    // Make absolute
    if (!path.startsWith('/')) {
      // Relative paths resolve from current dir (default to home)
      path = '/home/user/' + path;
    }
    
    // Normalize
    const parts = path.split('/').filter(p => p !== '');
    const resolved = [];
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') {
        resolved.pop();
        continue;
      }
      resolved.push(part);
    }
    return '/' + resolved.join('/');
  }

  getNode(path) {
    path = this.resolvePath(path);
    if (path === '/') return this.fs['/'];
    
    const parts = path.split('/').filter(p => p !== '');
    let current = this.fs['/'];
    for (const part of parts) {
      if (!current.children || !current.children[part]) return null;
      current = current.children[part];
    }
    return current;
  }

  getParent(path) {
    path = this.resolvePath(path);
    if (path === '/') return this.fs['/'];
    const lastSlash = path.lastIndexOf('/');
    const parentPath = lastSlash === 0 ? '/' : path.substring(0, lastSlash);
    return this.getNode(parentPath);
  }

  listDir(path) {
    const node = this.getNode(path);
    if (!node || node.type !== 'dir') return null;
    
    const items = [];
    if (node.children) {
      for (const [name, child] of Object.entries(node.children)) {
        items.push({
          name,
          type: child.type,
          size: child.size || (child.type === 'dir' ? 4096 : 0),
          mtime: child.mtime || '',
          children: child.children ? Object.keys(child.children).length : 0
        });
      }
    }
    items.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return items;
  }

  mkdir(path) {
    path = this.resolvePath(path);
    if (this.getNode(path)) return false; // Already exists
    
    const lastSlash = path.lastIndexOf('/');
    const parentPath = lastSlash === 0 ? '/' : path.substring(0, lastSlash);
    const name = path.substring(lastSlash + 1);
    
    const parent = this.getNode(parentPath);
    if (!parent || parent.type !== 'dir') return false;
    
    if (!parent.children) parent.children = {};
    parent.children[name] = {
      type: 'dir',
      name,
      children: {},
      mtime: new Date().toISOString()
    };
    this.save();
    return true;
  }

  writeFile(path, content) {
    path = this.resolvePath(path);
    const lastSlash = path.lastIndexOf('/');
    const parentPath = lastSlash === 0 ? '/' : path.substring(0, lastSlash);
    const name = path.substring(lastSlash + 1);
    
    const parent = this.getNode(parentPath);
    if (!parent || parent.type !== 'dir') return false;
    
    if (!parent.children) parent.children = {};
    
    const existing = parent.children[name];
    if (existing && existing.type === 'dir') return false;
    
    parent.children[name] = {
      type: 'file',
      name,
      content: content,
      size: content.length,
      mtime: new Date().toISOString()
    };
    this.save();
    return true;
  }

  readFile(path) {
    const node = this.getNode(path);
    if (!node || node.type !== 'file') return null;
    return node.content || '';
  }

  remove(path) {
    path = this.resolvePath(path);
    const node = this.getNode(path);
    if (!node) return false;
    
    // Don't allow removing root or critical dirs
    if (path === '/' || path === '/home' || path === '/home/user') return false;
    
    const lastSlash = path.lastIndexOf('/');
    const parentPath = lastSlash === 0 ? '/' : path.substring(0, lastSlash);
    const name = path.substring(lastSlash + 1);
    
    const parent = this.getNode(parentPath);
    if (!parent || !parent.children) return false;
    
    // Don't allow removing non-empty dirs (for simplicity, though rm -rf would)
    if (node.type === 'dir' && node.children && Object.keys(node.children).length > 0) {
      return false;
    }
    
    delete parent.children[name];
    this.save();
    return true;
  }

  removeRecursive(path) {
    path = this.resolvePath(path);
    const node = this.getNode(path);
    if (!node) return false;
    if (node.type === 'dir' && node.children) {
      for (const [name, child] of Object.entries(node.children)) {
        this.removeRecursive(path + '/' + name);
      }
    }
    return this.remove(path);
  }

  exists(path) {
    return this.getNode(path) !== null;
  }

  isDir(path) {
    const node = this.getNode(path);
    return node && node.type === 'dir';
  }

  isFile(path) {
    const node = this.getNode(path);
    return node && node.type === 'file';
  }

  copy(src, dst) {
    const node = this.getNode(src);
    if (!node) return false;
    
    if (node.type === 'file') {
      return this.writeFile(dst, node.content || '');
    } else if (node.type === 'dir') {
      if (!this.mkdir(dst)) return false;
      if (node.children) {
        for (const [name, child] of Object.entries(node.children)) {
          this.copy(src + '/' + name, dst + '/' + name);
        }
      }
      return true;
    }
    return false;
  }

  move(src, dst) {
    if (this.copy(src, dst)) {
      return this.remove(src);
    }
    return false;
  }

  // Search files
  find(dirPath, pattern) {
    const results = [];
    const search = (path, node) => {
      if (node.children) {
        for (const [name, child] of Object.entries(node.children)) {
          const fullPath = path === '/' ? '/' + name : path + '/' + name;
          if (!pattern || name.toLowerCase().includes(pattern.toLowerCase())) {
            results.push({ path: fullPath, type: child.type, size: child.size || 0 });
          }
          if (child.type === 'dir') {
            search(fullPath, child);
          }
        }
      }
    };
    search(dirPath, this.getNode(dirPath));
    return results;
  }

  // Get the current username
  getUsername() {
    return 'user';
  }

  // Get hostname
  getHostname() {
    const hostnameFile = this.getNode('/etc/hostname');
    if (hostnameFile && hostnameFile.content) {
      return hostnameFile.content.trim();
    }
    return 'ubuntu-web-os';
  }

  reset() {
    if (typeof localStorage !== "undefined") localStorage.removeItem('ubuntu-web-os-fs');
    this.createFresh();
  }
}

// Export as global (and module-compatible)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VirtualFileSystem;
}
