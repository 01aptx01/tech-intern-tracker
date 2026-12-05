import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { AppError } from '@/backend/errors';

const run = promisify(execFile);
const prompt = 'เลือกโฟลเดอร์สำหรับบันทึกไฟล์ Excel';

const macScript = `
try
  return POSIX path of (choose folder with prompt "${prompt}")
on error number -128
  return ""
end try
`;

const windowsScript = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Windows.Forms
$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true
$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
try {
  $dialog.Description = '${prompt}'
  $dialog.ShowNewFolderButton = $true
  if ($dialog.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::Write($dialog.SelectedPath)
  }
} finally {
  $dialog.Dispose()
  $owner.Dispose()
}
`;

export async function chooseWorkbookFolder(signal: AbortSignal) {
  const options = { signal, timeout: 120_000 };
  const platform = process.platform;
  try {
    let stdout: string;
    if (platform === 'darwin') {
      ({ stdout } = await run(
        '/usr/bin/osascript',
        ['-e', macScript],
        options,
      ));
    } else if (platform === 'win32') {
      const script = Buffer.from(windowsScript, 'utf16le').toString('base64');
      ({ stdout } = await run(
        'powershell.exe',
        ['-NoProfile', '-STA', '-EncodedCommand', script],
        options,
      ));
    } else {
      throw new Error('Folder picker unavailable');
    }
    const folder = platform === 'darwin' ? stdout.replace(/\n$/, '') : stdout;
    if (!folder) return null;
    if (path.isAbsolute(folder)) return folder;
    throw new Error('Folder picker did not return an absolute path');
  } catch {
    throw new AppError(
      'FOLDER_PICKER_UNAVAILABLE',
      'เปิดหน้าต่างเลือกโฟลเดอร์ไม่ได้ ลองใหม่หรือบันทึกในโฟลเดอร์ของแอป',
      503,
    );
  }
}
