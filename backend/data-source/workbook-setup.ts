import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '@/backend/errors';
import { chooseWorkbookFolder } from '@/backend/excel/choose-folder';
import {
  managedWorkbookPath,
  MAX_WORKBOOK_BYTES,
  workbookFileName,
} from '@/backend/excel/managed-file';
import { blankWorkbook } from '@/backend/excel/template';
import { selectSource } from './source';

export async function createWorkbook(
  body: { name?: unknown; chooseFolder?: unknown } | null,
  signal: AbortSignal,
) {
  let directory: string | undefined;
  let createdFile: string | undefined;
  let selected = false;
  try {
    const name =
      body && (body.name === undefined || typeof body.name === 'string')
        ? workbookFileName(body.name ?? 'รายการฝึกงาน')
        : null;
    if (!name)
      throw new AppError(
        'VALIDATION_ERROR',
        'กรอกชื่อไฟล์ไม่เกิน 80 ตัวอักษร โดยไม่ใช้อักขระพิเศษ เช่น / หรือ ?',
        400,
        false,
      );
    const workbook = await blankWorkbook();
    const folder =
      body?.chooseFolder === true
        ? await chooseWorkbookFolder(signal)
        : undefined;
    if (folder === null) return null;
    const reference = `${randomUUID()}/${name}`;
    const filePath = folder
      ? path.join(folder, name)
      : managedWorkbookPath(reference)!;
    if (!folder) {
      directory = path.dirname(filePath);
      await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    }
    try {
      const handle = await fs.open(filePath, 'wx', 0o600);
      createdFile = filePath;
      try {
        await handle.writeFile(workbook);
      } finally {
        await handle.close();
      }
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'EEXIST')
        throw new AppError(
          'WORKBOOK_EXISTS',
          'มีไฟล์ชื่อนี้ในโฟลเดอร์แล้ว ลองเปลี่ยนชื่อหรือเลือกโฟลเดอร์อื่น',
          409,
          false,
        );
      if (code === 'EACCES' || code === 'EPERM' || code === 'EROFS')
        throw new AppError(
          'FOLDER_NOT_WRITABLE',
          'บันทึกไฟล์ในโฟลเดอร์นี้ไม่ได้ กรุณาเลือกโฟลเดอร์อื่น',
          403,
          false,
        );
      throw error;
    }
    await selectSource(
      'excel',
      folder ? { excelPath: filePath } : { excelFile: reference },
    );
    selected = true;
    return { fileName: name };
  } catch (error) {
    if (!selected) {
      if (createdFile)
        await fs.rm(createdFile, { force: true }).catch(() => {});
      if (directory) await fs.rmdir(directory).catch(() => {});
    }
    throw error;
  }
}

export async function importWorkbook(file: unknown) {
  let directory: string | undefined;
  let selected = false;
  try {
    const name =
      file instanceof File && /\.xlsx$/i.test(file.name)
        ? workbookFileName(file.name)
        : null;
    if (!(file instanceof File) || !file.size || !name)
      throw new AppError(
        'VALIDATION_ERROR',
        'เลือกไฟล์ Excel (.xlsx) ที่มีชื่อไฟล์ถูกต้อง',
        400,
        false,
      );
    if (file.size > MAX_WORKBOOK_BYTES)
      throw new AppError(
        'VALIDATION_ERROR',
        'ไฟล์ Excel ต้องมีขนาดไม่เกิน 20 MB',
        413,
        false,
      );
    const reference = `${randomUUID()}/${name}`;
    const filePath = managedWorkbookPath(reference)!;
    directory = path.dirname(filePath);
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    await fs.writeFile(filePath, Buffer.from(await file.arrayBuffer()), {
      mode: 0o600,
      flag: 'wx',
    });
    try {
      await selectSource('excel', { excelFile: reference });
    } catch (error) {
      if (error instanceof AppError && error.code === 'SOURCE_CONFIG')
        throw error;
      const detail =
        error instanceof AppError && error.code === 'INVALID_WORKBOOK'
          ? ` ${error.message}`
          : '';
      throw new AppError(
        'INVALID_WORKBOOK',
        `เปิดไฟล์นี้ไม่ได้ กรุณาใช้ไฟล์ .xlsx ของ Tech Intern Tracker${detail}`,
        400,
        false,
      );
    }
    selected = true;
    return { fileName: name };
  } catch (error) {
    if (directory && !selected)
      await fs.rm(directory, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}
