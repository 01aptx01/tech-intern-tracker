import { importWorkbook, maxWorkbookBytes } from './import-workbook';

function exportUrl(value: string) {
  const invalidLink = 'กรุณาวางลิงก์ Google Sheets จาก docs.google.com';
  let source: URL;
  try {
    source = new URL(value.trim());
  } catch {
    throw new Error(invalidLink);
  }
  const sheet = source.pathname.match(
    /^\/spreadsheets\/d\/([A-Za-z0-9_-]{10,150})(?:\/|$)/,
  );
  if (source.origin !== 'https://docs.google.com' || !sheet) {
    throw new Error(invalidLink);
  }
  const url = new URL(
    `https://docs.google.com/spreadsheets/d/${sheet[1]}/export?format=xlsx`,
  );
  const resourceKey = source.searchParams.get('resourcekey');
  if (resourceKey) url.searchParams.set('resourcekey', resourceKey);
  return url;
}

export async function importGoogleSheet(link: string) {
  const url = exportUrl(link);
  let response: Response;
  const accessError =
    'เปิดไฟล์จากลิงก์นี้ไม่ได้ กรุณาใช้ลิงก์ Google Sheets ที่เปิดอ่านและดาวน์โหลดได้';
  try {
    response = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error(accessError);
  }
  if (
    !response.ok ||
    response.headers.get('content-type')?.includes('text/html')
  ) {
    throw new Error(accessError);
  }
  if (Number(response.headers.get('content-length')) > maxWorkbookBytes) {
    throw new Error('เลือกไฟล์ขนาดไม่เกิน 20 MB');
  }
  return importWorkbook(await response.blob(), { google: true });
}
