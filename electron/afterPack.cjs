const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const LAUNCHER_CS = `using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class Program {
    [STAThread]
    static void Main(string[] args) {
        try {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string core = Path.Combine(baseDir, "eridani-core.exe");
            if (!File.Exists(core)) {
                MessageBox.Show("未找到展馆内核文件：\\n" + core + "\\n\\n请确认完整解压整个文件夹后再双击启动。", "去波江座典藏展馆", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
            string extra = args.Length > 0 ? " " + string.Join(" ", args) : "";
            var psi = new ProcessStartInfo {
                FileName = core,
                Arguments = "--no-sandbox" + extra,
                WorkingDirectory = baseDir,
                UseShellExecute = false
            };
            Process.Start(psi);
        } catch (Exception ex) {
            MessageBox.Show("启动展馆失败：\\n" + ex.Message, "去波江座典藏展馆", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
`;

function wrapUnpackedDir(appOutDir, productName = '去波江座典藏展馆') {
  const csc = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';
  if (!fs.existsSync(csc)) {
    console.warn('[afterPack] csc.exe not found, skipping native launcher wrapper');
    return;
  }

  const exePath = path.join(appOutDir, `${productName}.exe`);
  const corePath = path.join(appOutDir, 'eridani-core.exe');

  if (!fs.existsSync(exePath)) {
    throw new Error(`[afterPack] Executable not found: ${exePath}`);
  }

  // 若当前 exe 体积大于 1MB，说明它是裸 Electron 内核，将其重命名为 eridani-core.exe
  const stat = fs.statSync(exePath);
  if (stat.size > 1024 * 1024) {
    if (fs.existsSync(corePath)) fs.unlinkSync(corePath);
    fs.renameSync(exePath, corePath);
  }

  const tmpCs = path.join(appOutDir, '.eridani_launcher.cs');
  fs.writeFileSync(tmpCs, LAUNCHER_CS, 'utf8');
  try {
    execFileSync(
      csc,
      [
        '/nologo',
        '/target:winexe',
        '/platform:x64',
        '/r:System.Windows.Forms.dll',
        `/out:${exePath}`,
        tmpCs,
      ],
      { stdio: 'inherit' }
    );
  } finally {
    if (fs.existsSync(tmpCs)) fs.unlinkSync(tmpCs);
  }
  console.log(`[afterPack] Wrapped native Win64 --no-sandbox launcher: ${exePath}`);
}

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const productName = context.packager?.appInfo?.productName || '去波江座典藏展馆';
  wrapUnpackedDir(context.appOutDir, productName);
};

// 允许直接通过 node electron/afterPack.cjs <appOutDir> 手动执行
if (require.main === module) {
  const targetDir = process.argv[2] || path.resolve(__dirname, '..', 'release', 'win-unpacked');
  wrapUnpackedDir(targetDir);
}
