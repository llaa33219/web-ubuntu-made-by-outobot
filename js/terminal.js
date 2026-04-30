// Virtual Terminal Emulator
class Terminal {
  constructor(container, fs) {
    this.container = container;
    this.fs = fs;
    this.cwd = '/home/user';
    this.username = fs.getUsername();
    this.hostname = fs.getHostname();
    this.history = [];
    this.historyIndex = -1;
    this.currentInput = '';
    this.commands = {};
    this.aliases = {};
    
    this.initCommands();
    this.initDOM();
  }

  initDOM() {
    this.container.innerHTML = '';
    this.container.classList.add('terminal-emulator');
    
    this.output = document.createElement('div');
    this.output.classList.add('terminal-output');
    this.container.appendChild(this.output);
    
    this.inputLine = document.createElement('div');
    this.inputLine.classList.add('terminal-input-line');
    
    this.promptSpan = document.createElement('span');
    this.promptSpan.classList.add('terminal-prompt');
    this.inputLine.appendChild(this.promptSpan);
    
    this.inputField = document.createElement('input');
    this.inputField.type = 'text';
    this.inputField.classList.add('terminal-input');
    this.inputField.autofocus = true;
    this.inputField.spellcheck = false;
    this.inputLine.appendChild(this.inputField);
    
    this.container.appendChild(this.inputLine);
    
    this.updatePrompt();
    this.bindEvents();
    this.printHeader();
    this.focus();
  }

  printHeader() {
    this.println('<span style="color:#E95420">Welcome to Ubuntu Web OS Terminal</span>', false);
    this.println('<span style="color:#888">Type <span style="color:#fff">help</span> for available commands</span>', false);
    this.println('', false);
  }

  updatePrompt() {
    const cwdDisplay = this.cwd.replace('/home/user', '~');
    const git = '';
    this.promptSpan.innerHTML = `<span style="color:#4E9A06">${this.username}@${this.hostname}</span>:<span style="color:#3465A4">${cwdDisplay}</span>${git}$ `;
  }

  bindEvents() {
    this.inputField.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = this.inputField.value;
        if (cmd.trim()) {
          this.history.push(cmd);
          this.historyIndex = this.history.length;
          this.executeCommand(cmd);
        }
        this.inputField.value = '';
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.inputField.value = this.history[this.historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.inputField.value = this.history[this.historyIndex];
        } else {
          this.historyIndex = this.history.length;
          this.inputField.value = this.currentInput;
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.autocomplete();
      }
    });

    this.container.addEventListener('click', () => this.focus());
  }

  focus() {
    this.inputField.focus();
  }

  autocomplete() {
    const input = this.inputField.value;
    this.currentInput = input;
    const args = input.split(/\s+/);
    const lastArg = args[args.length - 1];
    
    if (args.length === 1 && !input.includes(' ')) {
      // Command completion
      const matches = Object.keys(this.commands).filter(c => c.startsWith(lastArg));
      if (matches.length === 1) {
        this.inputField.value = matches[0];
      } else if (matches.length > 0) {
        this.println('');
        this.println(matches.join('  '), false);
        this.updatePromptAndInput();
        // Find common prefix
        let commonPrefix = matches[0];
        for (const m of matches) commonPrefix = commonPrefix.slice(0, [...commonPrefix].findIndex((c, i) => c !== m[i]) !== -1 ? [...commonPrefix].findIndex((c, i) => c !== m[i]) : commonPrefix.length);
        this.inputField.value = commonPrefix || lastArg;
      }
    } else {
      // Path completion
      const path = this.resolvePath(lastArg);
      const dir = path.substring(0, path.lastIndexOf('/') + 1) || '/';
      const partial = path.substring(path.lastIndexOf('/') + 1);
      
      const items = this.fs.listDir(dir);
      if (items) {
        const matches = items.filter(i => i.name.startsWith(partial));
        if (matches.length === 1) {
          args[args.length - 1] = lastArg.substring(0, lastArg.lastIndexOf('/') + 1) + matches[0].name + (matches[0].type === 'dir' ? '/' : '');
          this.inputField.value = args.join(' ');
        } else if (matches.length > 0) {
          this.println('');
          this.println(matches.map(m => (m.type === 'dir' ? m.name + '/' : m.name)).join('  '), false);
          this.updatePromptAndInput();
        }
      }
    }
  }

  updatePromptAndInput() {
    // Re-focus and restore input value
    this.inputField.value = this.currentInput;
    this.inputField.focus();
  }

  println(text, addToHistory = true) {
    const line = document.createElement('div');
    line.classList.add('terminal-line');
    if (addToHistory && text.startsWith('$ ')) {
      line.innerHTML = text;
    } else {
      line.innerHTML = text;
    }
    this.output.appendChild(line);
    this.output.scrollTop = this.output.scrollHeight;
  }

  resolvePath(path) {
    if (!path || path === '') return this.cwd;
    if (path === '~') return '/home/user';
    if (path.startsWith('~/')) path = '/home/user' + path.substring(1);
    if (!path.startsWith('/')) path = this.cwd + '/' + path;
    return this.fs.resolvePath(path);
  }

  executeCommand(cmdStr) {
    this.printPrompt(cmdStr);
    
    // Check for piping
    if (cmdStr.includes('|')) {
      return this.executePipe(cmdStr);
    }
    
    // Check for redirect
    if (cmdStr.includes('>')) {
      return this.executeRedirect(cmdStr);
    }
    
    const parts = cmdStr.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const args = parts.map(p => p.replace(/^["']|["']$/g, ''));
    const cmd = args[0];
    
    if (this.aliases[cmd]) {
      const aliasCmd = this.aliases[cmd];
      return this.executeCommand(aliasCmd + ' ' + args.slice(1).join(' '));
    }
    
    if (this.commands[cmd]) {
      try {
        this.commands[cmd](args.slice(1));
      } catch (e) {
        this.println(`<span style="color:#CC0000">Error: ${e.message}</span>`, false);
      }
    } else if (cmd.trim() === '') {
      // Do nothing
    } else {
      this.println(`<span style="color:#CC0000">${cmd}: command not found</span>`, false);
    }
  }

  executePipe(cmdStr) {
    const cmds = cmdStr.split('|').map(s => s.trim());
    this.println(`<span style="color:#888">pipe not fully implemented, running first command</span>`, false);
    this.executeCommand(cmds[0]);
  }

  executeRedirect(cmdStr) {
    const parts = cmdStr.split('>');
    const cmd = parts[0].trim();
    const file = parts[1].trim();
    
    // Capture output
    const oldPrintln = this.println.bind(this);
    let captured = '';
    this.println = (text, addToHistory) => {
      if (addToHistory === false) {
        captured += text.replace(/<[^>]+>/g, '') + '\n';
      }
    };
    this.executeCommand(cmd);
    this.println = oldPrintln;
    
    if (file) {
      const path = this.resolvePath(file);
      this.fs.writeFile(path, captured);
      this.println(`<span style="color:#888">Output redirected to ${file}</span>`, false);
    }
  }

  printPrompt(cmdStr) {
    const cwdDisplay = this.cwd.replace('/home/user', '~');
    this.println(`<span style="color:#4E9A06">${this.username}@${this.hostname}</span>:<span style="color:#3465A4">${cwdDisplay}</span>$ ${cmdStr}`, false);
  }

  initCommands() {
    this.commands = {
      'help': (args) => {
        if (args.length === 0) {
          this.println('<span style="color:#E95420;font-weight:bold">Available commands:</span>', false);
          const cmds = Object.keys(this.commands).sort();
          const cols = 5;
          const rows = Math.ceil(cmds.length / cols);
          for (let r = 0; r < rows; r++) {
            let line = '';
            for (let c = 0; c < cols; c++) {
              const idx = r + c * rows;
              if (idx < cmds.length) {
                line += cmds[idx].padEnd(18);
              }
            }
            this.println(`<span style="color:#fff">${line}</span>`, false);
          }
          this.println('', false);
          this.println('Type <span style="color:#E95420">man &lt;command&gt;</span> for more info.', false);
        } else {
          this.man(args);
        }
      },

      'man': (args) => {
        const manualPages = {
          'ls': 'ls - list directory contents\nUsage: ls [OPTIONS] [PATH]\n  -l  long format\n  -a  show hidden files\n  -h  human readable sizes',
          'cd': 'cd - change directory\nUsage: cd [PATH]\n  cd ~  go to home\n  cd .. go up one level',
          'pwd': 'pwd - print working directory',
          'cat': 'cat - concatenate and print files\nUsage: cat FILE...',
          'echo': 'echo - display a line of text\nUsage: echo [STRING]',
          'mkdir': 'mkdir - make directories\nUsage: mkdir PATH...',
          'touch': 'touch - create empty file or update timestamp\nUsage: touch FILE...',
          'rm': 'rm - remove files or directories\nUsage: rm [-rf] PATH',
          'cp': 'cp - copy files and directories\nUsage: cp SRC DST',
          'mv': 'mv - move (rename) files\nUsage: mv SRC DST',
          'whoami': 'whoami - print effective user name',
          'date': 'date - print or set the system date and time',
          'clear': 'clear - clear the terminal screen',
          'find': 'find - search for files\nUsage: find [PATH] [PATTERN]',
          'hostname': 'hostname - show or set the system host name',
          'uname': 'uname - print system information',
          'df': 'df - report file system disk space usage',
          'du': 'du - estimate file space usage',
          'ps': 'ps - report process status',
          'top': 'top - display system processes (simulated)',
          'grep': 'grep - search for patterns\nUsage: grep PATTERN [FILE]',
          'wc': 'wc - word, line, and byte count\nUsage: wc [FILE]',
          'sort': 'sort - sort lines of text\nUsage: sort [FILE]',
          'head': 'head - output the first part of files\nUsage: head [-n N] [FILE]',
          'tail': 'tail - output the last part of files\nUsage: tail [-n N] [FILE]',
          'alias': 'alias - create command aliases\nUsage: alias NAME=COMMAND',
          'history': 'history - display command history',
          'exit': 'exit - exit the terminal',
          'tree': 'tree - list contents of directories in a tree-like format',
          'neofetch': 'neofetch - display system information (fun!)',
        };
        
        const cmd = args[0];
        if (manualPages[cmd]) {
          this.println(`<span style="color:#E95420;font-weight:bold">MANUAL: ${cmd}</span>`, false);
          this.println(manualPages[cmd].replace(/\n/g, '<br>'), false);
        } else {
          this.println(`<span style="color:#CC0000">No manual entry for ${cmd}</span>`, false);
        }
      },

      'ls': (args) => {
        let long = false, all = false, human = false;
        let path = '.';
        for (const arg of args) {
          if (arg.startsWith('-')) {
            if (arg.includes('l')) long = true;
            if (arg.includes('a')) all = true;
            if (arg.includes('h')) human = true;
          } else {
            path = arg;
          }
        }
        
        const resolvedPath = this.resolvePath(path);
        const items = this.fs.listDir(resolvedPath);
        
        if (items === null) {
          this.println(`<span style="color:#CC0000">ls: cannot access '${path}': No such file or directory</span>`, false);
          return;
        }
        
        if (long) {
          let total = 0;
          items.forEach(i => total += i.size);
          this.println(`total ${human ? this.humanSize(total) : total}`, false);
        }
        
        const filtered = all ? items : items.filter(i => !i.name.startsWith('.'));
        
        if (long) {
          for (const item of filtered) {
            const perms = item.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--';
            const size = human ? this.humanSize(item.size).padStart(6) : String(item.size).padStart(8);
            const date = item.mtime ? new Date(item.mtime).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) : '---';
            const time = item.mtime ? new Date(item.mtime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '---';
            const color = item.type === 'dir' ? 'color:#3465A4;font-weight:bold' : 'color:#fff';
            const displayName = item.type === 'dir' ? `<span style="${color}">${item.name}/</span>` : `<span style="${color}">${item.name}</span>`;
            this.println(`${perms} 1 user user ${size} ${date} ${time} ${displayName}`, false);
          }
        } else {
          const names = filtered.map(item => {
            if (item.type === 'dir') return `<span style="color:#3465A4;font-weight:bold">${item.name}/</span>`;
            if (item.name.endsWith('.sh') || item.name.endsWith('.bash')) return `<span style="color:#4E9A06">${item.name}*</span>`;
            if (item.name.endsWith('.tar.gz') || item.name.endsWith('.zip')) return `<span style="color:#C4A000">${item.name}</span>`;
            return `<span style="color:#D3D7CF">${item.name}</span>`;
          });
          this.println(names.join('  '), false);
        }
      },

      'cd': (args) => {
        let target = args[0] || '~';
        if (target === '-') {
          if (this.previousCwd) {
            target = this.previousCwd;
            this.println(target, false);
          } else {
            return;
          }
        }
        
        const resolved = this.resolvePath(target);
        const node = this.fs.getNode(resolved);
        
        if (!node || node.type !== 'dir') {
          this.println(`<span style="color:#CC0000">cd: ${target}: No such file or directory</span>`, false);
          return;
        }
        
        this.previousCwd = this.cwd;
        this.cwd = resolved;
        this.updatePrompt();
      },

      'pwd': () => {
        this.println(this.cwd, false);
      },

      'cat': (args) => {
        if (args.length === 0) {
          this.println('usage: cat FILE...', false);
          return;
        }
        
        for (const file of args) {
          const resolved = this.resolvePath(file);
          const content = this.fs.readFile(resolved);
          if (content === null) {
            this.println(`<span style="color:#CC0000">cat: ${file}: No such file</span>`, false);
          } else {
            const lines = content.split('\n');
            for (const line of lines) {
              this.println(`<span style="color:#D3D7CF">${this.escapeHtml(line)}</span>`, false);
            }
          }
        }
      },

      'echo': (args) => {
        this.println(`<span style="color:#D3D7CF">${this.escapeHtml(args.join(' '))}</span>`, false);
      },

      'mkdir': (args) => {
        if (args.length === 0) {
          this.println('usage: mkdir DIRECTORY...', false);
          return;
        }
        for (const dir of args) {
          const resolved = this.resolvePath(dir);
          if (!this.fs.mkdir(resolved)) {
            this.println(`<span style="color:#CC0000">mkdir: cannot create directory '${dir}': File exists</span>`, false);
          }
        }
      },

      'touch': (args) => {
        if (args.length === 0) {
          this.println('usage: touch FILE...', false);
          return;
        }
        for (const file of args) {
          const resolved = this.resolvePath(file);
          const existing = this.fs.getNode(resolved);
          if (existing) {
            existing.mtime = new Date().toISOString();
            this.fs.save();
          } else {
            this.fs.writeFile(resolved, '');
          }
        }
      },

      'rm': (args) => {
        let recursive = false, force = false;
        const files = [];
        
        for (const arg of args) {
          if (arg === '-rf' || arg === '-fr') { recursive = true; force = true; }
          else if (arg === '-r') recursive = true;
          else if (arg === '-f') force = true;
          else files.push(arg);
        }
        
        if (files.length === 0) {
          this.println('usage: rm [-rf] FILE...', false);
          return;
        }
        
        for (const file of files) {
          const resolved = this.resolvePath(file);
          const success = (recursive && force) ? this.fs.removeRecursive(resolved) : this.fs.remove(resolved);
          if (!success && !force) {
            this.println(`<span style="color:#CC0000">rm: cannot remove '${file}': Directory not empty or no such file</span>`, false);
          }
        }
      },

      'cp': (args) => {
        if (args.length < 2) {
          this.println('usage: cp SOURCE DEST', false);
          return;
        }
        const src = this.resolvePath(args[0]);
        const dst = this.resolvePath(args[1]);
        
        if (!this.fs.exists(src)) {
          this.println(`<span style="color:#CC0000">cp: cannot stat '${args[0]}': No such file or directory</span>`, false);
          return;
        }
        
        if (this.fs.copy(src, dst)) {
          this.println(`Copied ${args[0]} to ${args[1]}`, false);
        } else {
          this.println(`<span style="color:#CC0000">cp: failed to copy</span>`, false);
        }
      },

      'mv': (args) => {
        if (args.length < 2) {
          this.println('usage: mv SOURCE DEST', false);
          return;
        }
        const src = this.resolvePath(args[0]);
        const dst = this.resolvePath(args[1]);
        
        if (!this.fs.exists(src)) {
          this.println(`<span style="color:#CC0000">mv: cannot stat '${args[0]}': No such file or directory</span>`, false);
          return;
        }
        
        if (this.fs.move(src, dst)) {
          this.println(`Moved ${args[0]} to ${args[1]}`, false);
        } else {
          this.println(`<span style="color:#CC0000">mv: failed to move</span>`, false);
        }
      },

      'whoami': () => {
        this.println(this.username, false);
      },

      'date': () => {
        this.println(new Date().toString(), false);
      },

      'clear': () => {
        this.output.innerHTML = '';
      },

      'find': (args) => {
        const dir = args.length > 0 && !args[0].startsWith('-') ? this.resolvePath(args[0]) : this.cwd;
        const pattern = args.length > 0 && !args[0].startsWith('-') ? (args[1] || '') : (args[0] || '');
        const results = this.fs.find(dir, pattern);
        for (const r of results) {
          const color = r.type === 'dir' ? 'color:#3465A4' : 'color:#D3D7CF';
          this.println(`<span style="${color}">${r.path}</span>`, false);
        }
      },

      'hostname': () => {
        this.println(this.hostname, false);
      },

      'uname': (args) => {
        if (args.includes('-a')) {
          this.println(`Ubuntu-Web-OS ${this.hostname} 6.8.0-31-generic #31-Ubuntu-Web SMP PREEMPT_DYNAMIC ${new Date().toISOString().split('T')[0]} x86_64 x86_64 x86_64 GNU/Linux`, false);
        } else {
          this.println('Ubuntu-Web-OS', false);
        }
      },

      'df': () => {
        this.println('Filesystem     1K-blocks    Used Available Use% Mounted on', false);
        this.println('/dev/sda1       102400000 4234567  98165433   5% /', false);
        this.println('tmpfs            8192000       0   8192000   0% /dev/shm', false);
      },

      'du': (args) => {
        const dir = args[0] ? this.resolvePath(args[0]) : this.cwd;
        const node = this.fs.getNode(dir);
        if (!node || node.type !== 'dir') {
          this.println(`<span style="color:#CC0000">du: cannot access '${args[0]}'</span>`, false);
          return;
        }
        this.calcDirSize(dir, node, 0);
      },

      'ps': () => {
        this.println('  PID TTY          TIME CMD', false);
        this.println('    1 ?        00:00:01 systemd', false);
        this.println('  420 ?        00:00:00 gnome-terminal', false);
        this.println('  421 pts/0    00:00:00 bash', false);
        this.println('  422 pts/0    00:00:00 ps', false);
      },

      'top': () => {
        this.println('<span style="color:#E95420;font-weight:bold">top - Simulated System Monitor</span>', false);
        this.println(`top - ${new Date().toLocaleTimeString()} up 2 days, 4:23, 1 user, load average: 0.12, 0.08, 0.03`, false);
        this.println('Tasks: 183 total, 1 running, 182 sleeping', false);
        this.println('%Cpu(s):  5.2 us,  2.1 sy,  0.0 ni, 92.4 id,  0.3 wa', false);
        this.println('MiB Mem :  15984.2 total,  1234.5 free,  8765.4 used,  5984.3 buff/cache', false);
        this.println('', false);
        this.println('  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND', false);
        this.println('  420 user      20   0  450000  82000  34000 S   5.6   0.5   0:01.23 gnome-terminal-', false);
        this.println('  421 user      20   0   23500   8900   4500 S   0.3   0.1   0:00.45 bash', false);
        this.println('  100 user      20   0  980000 234000  88000 S   2.1   1.4   0:45.23 firefox', false);
      },

      'grep': (args) => {
        if (args.length < 1) {
          this.println('usage: grep PATTERN [FILE]', false);
          return;
        }
        const pattern = args[0];
        const file = args[1];
        
        if (file) {
          const resolved = this.resolvePath(file);
          const content = this.fs.readFile(resolved);
          if (content === null) {
            this.println(`<span style="color:#CC0000">grep: ${file}: No such file</span>`, false);
            return;
          }
          const lines = content.split('\n');
          for (const line of lines) {
            if (line.includes(pattern)) {
              this.println(this.escapeHtml(line).replace(new RegExp(pattern, 'g'), `<span style="color:#CC0000;font-weight:bold">${pattern}</span>`), false);
            }
          }
        } else {
          this.println('(Reading from stdin not supported in this terminal)', false);
        }
      },

      'wc': (args) => {
        const file = args[args.length - 1];
        const resolved = this.resolvePath(file);
        const content = this.fs.readFile(resolved);
        if (content === null) {
          this.println(`<span style="color:#CC0000">wc: ${file}: No such file</span>`, false);
          return;
        }
        const lines = content.split('\n').length - (content.endsWith('\n') ? 1 : 0);
        const words = content.trim().split(/\s+/).filter(w => w).length;
        const bytes = content.length;
        
        let result = '';
        if (args.includes('-l')) result += `${lines} `;
        if (args.includes('-w')) result += `${words} `;
        if (args.includes('-c')) result += `${bytes} `;
        if (!args.includes('-l') && !args.includes('-w') && !args.includes('-c')) {
          result = `${lines} ${words} ${bytes} `;
        }
        this.println(`${result}${file}`, false);
      },

      'sort': (args) => {
        const file = args[args.length - 1];
        const resolved = this.resolvePath(file);
        const content = this.fs.readFile(resolved);
        if (content === null) {
          this.println(`<span style="color:#CC0000">sort: ${file}: No such file</span>`, false);
          return;
        }
        const lines = content.split('\n').filter(l => l);
        lines.sort();
        for (const line of lines) {
          this.println(this.escapeHtml(line), false);
        }
      },

      'head': (args) => {
        let n = 10;
        let fileIndex = 0;
        
        if (args[0] === '-n') {
          n = parseInt(args[1]) || 10;
          fileIndex = 2;
        }
        
        const file = args[fileIndex];
        const resolved = this.resolvePath(file);
        const content = this.fs.readFile(resolved);
        if (content === null) {
          this.println(`<span style="color:#CC0000">head: ${file}: No such file</span>`, false);
          return;
        }
        
        const lines = content.split('\n');
        for (let i = 0; i < Math.min(n, lines.length); i++) {
          this.println(this.escapeHtml(lines[i]), false);
        }
      },

      'tail': (args) => {
        let n = 10;
        let fileIndex = 0;
        
        if (args[0] === '-n') {
          n = parseInt(args[1]) || 10;
          fileIndex = 2;
        }
        
        const file = args[fileIndex];
        const resolved = this.resolvePath(file);
        const content = this.fs.readFile(resolved);
        if (content === null) {
          this.println(`<span style="color:#CC0000">tail: ${file}: No such file</span>`, false);
          return;
        }
        
        const lines = content.split('\n');
        if (lines[lines.length - 1] === '') lines.pop();
        const start = Math.max(0, lines.length - n);
        for (let i = start; i < lines.length; i++) {
          this.println(this.escapeHtml(lines[i]), false);
        }
      },

      'alias': (args) => {
        if (args.length === 0) {
          for (const [key, val] of Object.entries(this.aliases)) {
            this.println(`alias ${key}='${val}'`, false);
          }
          return;
        }
        const arg = args[0];
        const eqIdx = arg.indexOf('=');
        if (eqIdx === -1) {
          this.println(`alias ${arg}='${this.aliases[arg] || 'not found'}'`, false);
        } else {
          const name = arg.substring(0, eqIdx);
          const value = arg.substring(eqIdx + 1).replace(/^['"]|['"]$/g, '');
          this.aliases[name] = value;
          this.println(`alias ${name}='${value}'`, false);
        }
      },

      'history': () => {
        this.history.forEach((cmd, i) => {
          this.println(`${String(i + 1).padStart(4)}  ${cmd}`, false);
        });
      },

      'exit': () => {
        this.println('Session ended.', false);
        // Signal to close terminal window
        const event = new CustomEvent('terminal-exit');
        this.container.dispatchEvent(event);
      },

      'tree': (args) => {
        const dir = args[0] ? this.resolvePath(args[0]) : this.cwd;
        const node = this.fs.getNode(dir);
        if (!node || node.type !== 'dir') {
          this.println(`<span style="color:#CC0000">tree: '${args[0]}': No such directory</span>`, false);
          return;
        }
        this.println(`<span style="color:#3465A4">${dir === '/' ? '/' : dir.split('/').pop() || '/'}</span>`, false);
        this.printTree(dir, '', true);
      },

      'neofetch': () => {
        const colors = ['#E95420', '#77216F', '#E95420', '#77216F'];
        this.println('', false);
        this.println('            .-/+oossssoo+/-.               <span style="color:#E95420">user</span>@<span style="color:#E95420">ubuntu-web-os</span>', false);
        this.println('        ´:+ssssssssssssssssss+:`           <span style="color:#888">-------------------</span>', false);
        this.println('      -+ssssssssssssssssssyyssss+-         <span style="color:#E95420">OS:</span> Ubuntu Web OS 24.04 LTS', false);
        this.println('    .ossssssssssssssssssdMMMNysssso.       <span style="color:#E95420">Host:</span> Browser Virtual Machine', false);
        this.println('   /ssssssssssshdmmNNmmyNMMMMhssssss/      <span style="color:#E95420">Kernel:</span> 6.8.0-31-generic', false);
        this.println('  +ssssssssshmydMMMMMMMNddddyssssssss+     <span style="color:#E95420">Shell:</span> bash 5.2.21', false);
        this.println(' /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/    <span style="color:#E95420">Terminal:</span> Ubuntu Web Terminal', false);
        this.println('.ssssssssdMMMNhsssssssssshNMMMdssssssss.   <span style="color:#E95420">CPU:</span> Virtual x86_64 (8 cores)', false);
        this.println('+sssshhhyNMMNyssssssssssssyNMMMysssssss+   <span style="color:#E95420">Memory:</span> 1234MiB / 15984MiB', false);
        this.println('ossyNMMMNyMMhsssssssssssssshmmmhssssssso   ', false);
        this.println('ossyNMMMNyMMhsssssssssssssshmmmhssssssso   <span style="color:#888">████████████████████</span>', false);
        this.println('+sssshhhyNMMNyssssssssssssyNMMMysssssss+   <span style="color:#E95420">██  ██  ██  ██  ██</span>', false);
        this.println('.ssssssssdMMMNhsssssssssshNMMMdssssssss.   <span style="color:#77216F">██  ██  ██  ██  ██</span>', false);
        this.println(' /sssssssshNMMMyhhyyyyhdNMMMNhssssssss/    <span style="color:#E95420">██  ██  ██  ██  ██</span>', false);
        this.println('  +ssssssssshmydMMMMMMMNddddyssssssss+     <span style="color:#77216F">██  ██  ██  ██  ██</span>', false);
        this.println('   /ssssssssssshdmmNNmmyNMMMMhssssss/      <span style="color:#E95420">██  ██  ██  ██  ██</span>', false);
        this.println('    .ossssssssssssssssssdMMMNysssso.       <span style="color:#77216F">████████████████████</span>', false);
        this.println('      -+ssssssssssssssssssyyssss+-         ', false);
        this.println('        `:+ssssssssssssssssss+:`           ', false);
        this.println('            .-/+oossssoo+/-.               ', false);
        this.println('', false);
      },

      'sudo': () => {
        this.println('<span style="color:#CC0000">sudo: unable to resolve host: Permission denied</span>', false);
        this.println('<span style="color:#888">(This is a sandboxed environment - root access not available)</span>', false);
      },

      'su': () => {
        this.println('<span style="color:#CC0000">su: Authentication failure</span>', false);
      },

      'apt': () => {
        this.println('Reading package lists... Done', false);
        this.println('Building dependency tree... Done', false);
        this.println('<span style="color:#CC0000">E: Unable to locate package (sandboxed environment)</span>', false);
      },

      'clearall': () => {
        this.fs.reset();
        this.cwd = '/home/user';
        this.output.innerHTML = '';
        this.println('<span style="color:#E95420">Filesystem reset successfully!</span>', false);
        this.updatePrompt();
      },
    };
  }

  printTree(dir, prefix, isLast) {
    const items = this.fs.listDir(dir);
    if (!items) return;
    
    const visible = items.filter(i => !i.name.startsWith('.'));
    for (let i = 0; i < visible.length; i++) {
      const item = visible[i];
      const last = i === visible.length - 1;
      const connector = last ? '└── ' : '├── ';
      const color = item.type === 'dir' ? 'color:#3465A4' : 'color:#D3D7CF';
      this.println(`<span style="color:#888">${prefix}${connector}</span><span style="${color}">${item.name}</span>`, false);
      
      if (item.type === 'dir' && !item.name.startsWith('.') && item.children > 0) {
        const newPrefix = prefix + (last ? '    ' : '│   ');
        this.printTree(dir + '/' + item.name, newPrefix, last);
      }
    }
  }

  calcDirSize(path, node, depth) {
    let size = 0;
    if (node.children) {
      for (const [name, child] of Object.entries(node.children)) {
        if (!name.startsWith('.')) {
          if (child.type === 'file') {
            size += child.size || 0;
          } else if (child.type === 'dir') {
            size += this.calcDirSize(path + '/' + name, child, depth + 1);
          }
        }
      }
    }
    if (depth === 0) {
      this.println(`${this.humanSize(size).padStart(8)}  ${path}`, false);
    } else {
      this.println(`${this.humanSize(size).padStart(8)}  ${path}`, false);
    }
    return size;
  }

  humanSize(bytes) {
    if (bytes < 1024) return bytes + 'B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'K';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + 'M';
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + 'G';
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Terminal;
}
