import path from 'node:path';

export const MAX_WORKBOOK_BYTES = 20 * 1024 * 1024;

export function workbookFileName(input: string) {
  const name = input
    .trim()
    .replace(/\.xlsx$/i, '')
    .trim();
  if (
    !name ||
    name.length > 80 ||
    /[<>:"/\\|?*\p{Cc}]/u.test(name) ||
    name === '.' ||
    name.endsWith('.') ||
    /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(name)
  )
    return null;
  return `${name}.xlsx`;
}

export function managedWorkbookPath(reference: unknown) {
  if (typeof reference !== 'string') return undefined;
  const parts = reference.split('/');
  if (parts.length === 1 && /^internships-[0-9a-f-]+\.xlsx$/.test(reference))
    return path.join(process.cwd(), 'data', reference);
  if (
    parts.length === 2 &&
    /^[0-9a-f-]{36}$/.test(parts[0]) &&
    workbookFileName(parts[1]) === parts[1]
  )
    return path.join(process.cwd(), 'data', 'workbooks', ...parts);
  return undefined;
}

export function selectedWorkbookPath(selection: {
  excelFile?: unknown;
  excelPath?: unknown;
}) {
  const { excelPath } = selection;
  if (
    typeof excelPath === 'string' &&
    path.isAbsolute(excelPath) &&
    path.extname(excelPath).toLowerCase() === '.xlsx'
  )
    return excelPath;
  return managedWorkbookPath(selection.excelFile);
}
