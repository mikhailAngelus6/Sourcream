const { spawn } = require('child_process');
const electronPath = require('electron');

const args = ['.'];
if (process.platform === 'linux') {
  if (process.env.FLATPAK_ID) {
    console.log(`[desktop] Detected Flatpak (${process.env.FLATPAK_ID}); launching Electron with --no-sandbox for dev mode.`);
    args.unshift('--no-sandbox');
  }
  if (process.env.WAYLAND_DISPLAY && !process.env.DISPLAY) {
    console.log(`[desktop] Detected Wayland (${process.env.WAYLAND_DISPLAY}) without X11 DISPLAY; using --ozone-platform=wayland.`);
    args.unshift('--ozone-platform=wayland');
  } else if (process.env.WAYLAND_DISPLAY) {
    args.unshift('--ozone-platform-hint=auto');
  }
}

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, args, { stdio: 'inherit', env });

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
