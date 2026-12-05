export function downloadFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function workbookFileName(input: string) {
  const stem = input
    .trim()
    .replace(/\.xlsx$/i, '')
    .trim();
  if (
    !stem ||
    /[<>:"/\\|?*\u0000-\u001f]/u.test(stem) ||
    /^[.]+$/.test(stem) ||
    stem.length > 100
  ) {
    throw new Error('กรุณาตั้งชื่อไฟล์ 1–100 ตัวอักษร โดยไม่ใช้อักขระพิเศษของชื่อไฟล์');
  }
  return `${stem}.xlsx`;
}
