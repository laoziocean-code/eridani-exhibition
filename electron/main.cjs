const { app, BrowserWindow, ipcMain, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// 绿色便携数据目录：将 Electron userData / 缓存落在程序同级目录（避开系统 C:\Users\...\AppData 权限或安全软件阻塞）
(function configurePortableUserData() {
  const candidates = [
    path.join(path.dirname(app.getPath('exe')), '.eridani_data'),
    path.join(os.tmpdir(), 'eridani-exhibition-data'),
  ];
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, '.write_probe');
      fs.writeFileSync(probe, 'ok');
      fs.unlinkSync(probe);
      app.setPath('userData', dir);
      app.setPath('sessionData', dir);
      break;
    } catch {
      // 尝试下一个可写目录
    }
  }
})();

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.flac': 'audio/flac',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
};

function getMime(filePath) {
  return MIME_MAP[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function hasMediaAnchors(dir) {
  if (!dir || !fs.existsSync(dir)) return false;
  return (
    fs.existsSync(path.join(dir, 'Outer_Wilds_Assets')) ||
    fs.existsSync(path.join(dir, 'SPACE_WONDER_ARCHIVE')) ||
    fs.existsSync(path.join(dir, 'Outer Wilds - Original Soundtrack')) ||
    fs.existsSync(path.join(dir, '融合风格'))
  );
}

/**
 * 智能定位馆藏媒体库根目录：
 * 1. ERIDANI_MEDIA_ROOT 环境变量
 * 2. EXE 同级 media/ 目录（便携分享包模式）
 * 3. 从 EXE 目录与工程目录向上逐级探测，自动命中《音乐收藏》完整馆藏库
 */
function resolveMediaRoot() {
  const candidates = [];
  if (process.env.ERIDANI_MEDIA_ROOT) candidates.push(process.env.ERIDANI_MEDIA_ROOT);
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    candidates.push(path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'media'));
    candidates.push(process.env.PORTABLE_EXECUTABLE_DIR);
  }

  const exeDir = path.dirname(app.getPath('exe'));
  candidates.push(path.join(exeDir, 'media'));
  candidates.push(path.join(process.resourcesPath || exeDir, 'media'));

  let cur = exeDir;
  for (let i = 0; i < 5; i++) {
    candidates.push(cur);
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }

  let devCur = path.resolve(__dirname, '..');
  for (let i = 0; i < 4; i++) {
    candidates.push(devCur);
    const parent = path.dirname(devCur);
    if (parent === devCur) break;
    devCur = parent;
  }

  // 若存在本地自有素材目录则自动挂载，否则运行开源演示模式
  for (const dir of candidates) {
    if (hasMediaAnchors(dir)) return dir;
  }
  return path.join(exeDir, 'media');
}

function resolveDistDir() {
  const packaged = path.join(app.getAppPath(), 'dist');
  if (fs.existsSync(path.join(packaged, 'index.html'))) return packaged;
  return path.resolve(__dirname, '..', 'dist');
}

/** 安全解析子路径，防止目录穿越 */
function safeResolve(baseDir, relPath) {
  const cleaned = relPath.replace(/^\/+/, '');
  const full = path.resolve(baseDir, cleaned);
  const rel = path.relative(baseDir, full);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return full;
}

/** 支持 HTTP Range 的高效静态与流媒体文件响应（保障 FLAC 拖动与 51MB PDF 流式翻页） */
function streamFile(req, res, filePath, cacheControl = 'no-cache') {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const total = stat.size;
    const mime = getMime(filePath);
    const range = req.headers.range;

    const baseHeaders = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Encoding, Content-Length, Content-Range',
    };

    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      const start = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);
      const end = m[2] === '' ? total - 1 : Math.min(total - 1, Number(m[2]));
      if (start > end || start >= total) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': end - start + 1,
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const rangeStream = fs.createReadStream(filePath, { start, end });
      req.on('close', () => rangeStream.destroy());
      rangeStream.on('error', () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      rangeStream.pipe(res);
      return;
    }

    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': total,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const fullStream = fs.createReadStream(filePath);
    req.on('close', () => fullStream.destroy());
    fullStream.on('error', () => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
    fullStream.pipe(res);
  });
}

/** 专用于 app.asar 内 dist/ 静态资源的极速安全响应 */
function sendBundledFile(req, res, filePath, cacheControl = 'no-cache') {
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': getMime(filePath),
      'Content-Length': buf.length,
      'Cache-Control': cacheControl,
      'Access-Control-Allow-Origin': '*',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(buf);
  });
}

function startLocalServer(distDir, mediaRoot) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const parsed = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = decodeURIComponent(parsed.pathname);

        if (pathname === '/api/manifest') {
          const manifestPath = path.join(distDir, 'manifest.json');
          const demoPath = path.join(distDir, 'manifest.demo.json');
          const chosen = fs.existsSync(manifestPath) ? manifestPath : demoPath;
          sendBundledFile(req, res, chosen, 'no-cache');
          return;
        }

        if (pathname.startsWith('/media/')) {
          const rel = pathname.slice('/media/'.length);
          const target = safeResolve(mediaRoot, rel);
          if (!target) {
            res.writeHead(403);
            res.end('Forbidden');
            return;
          }
          streamFile(req, res, target, 'public, max-age=3600');
          return;
        }

        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        let target = safeResolve(distDir, rel);
        if (!target || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
          if (!path.extname(rel)) {
            target = path.join(distDir, 'index.html');
          } else {
            res.writeHead(404);
            res.end('Not Found');
            return;
          }
        }
        const cache = rel.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
        sendBundledFile(req, res, target, cache);
      } catch {
        res.writeHead(500);
        res.end('Internal Error');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

let mainWindow = null;
let localServer = null;

async function createWindow() {
  const distDir = resolveDistDir();
  const mediaRoot = resolveMediaRoot();
  const started = await startLocalServer(distDir, mediaRoot);
  localServer = started.server;

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    frame: false,
    backgroundColor: '#0b1320',
    show: false,
    title: '去波江座 · 电子声画典藏展馆',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      plugins: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(`http://127.0.0.1:${started.port}`)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    if (/\.pdf(?:[?#]|$)/i.test(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1280,
          height: 860,
          frame: true,
          autoHideMenuBar: true,
          backgroundColor: '#0b1320',
          title: '去波江座 · PDF 典藏原件',
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            plugins: true,
          },
        },
      };
    }
    return { action: 'allow' };
  });

  await mainWindow.loadURL(`http://127.0.0.1:${started.port}`);
}

ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:toggle-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());

app.whenReady().then(() => {
  createWindow().catch((err) => {
    console.error('[Eridani Desktop] Failed to start:', err);
    app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
  if (process.platform !== 'darwin') app.quit();
});
