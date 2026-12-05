import path from "node:path";
import fs from "node:fs";
import { AppError } from "@/lib/api/errors";

export interface ExcelConfig { filePath: string; backupDir: string; appOrigin: string; }

export function getExcelConfig(): ExcelConfig {
  let selectedFile = '';
  try {
    const saved = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'source.json'), 'utf8')) as { excelFile?: unknown };
    if (typeof saved.excelFile === 'string' && /^internships-[0-9a-f-]+\.xlsx$/.test(saved.excelFile)) selectedFile = saved.excelFile;
  } catch { /* Use the environment or default path. */ }
  const configuredPath = selectedFile ? path.join(process.cwd(), 'data', selectedFile) : process.env.EXCEL_FILE_PATH?.trim();
  const filePath = configuredPath || path.join(process.cwd(), 'data', 'internships.xlsx');
  if (!configuredPath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
    try {
      fs.copyFileSync(path.join(process.cwd(), 'templates', 'tech-internship-tracker-template.xlsx'), filePath, fs.constants.COPYFILE_EXCL);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
  if (!path.isAbsolute(filePath)) throw new AppError("INVALID_WORKBOOK", "EXCEL_FILE_PATH ต้องเป็น absolute path", 500, false);
  if (path.extname(filePath).toLowerCase() !== ".xlsx") throw new AppError("INVALID_WORKBOOK", "EXCEL_FILE_PATH ต้องชี้ไปยังไฟล์ .xlsx", 500, false);
  if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) throw new AppError("WORKBOOK_NOT_FOUND", "ไม่พบไฟล์ Excel ที่กำหนด", 404, false);
  return {
    filePath,
    backupDir: process.env.EXCEL_BACKUP_DIR || path.join(path.dirname(filePath), "backups"),
    appOrigin: process.env.APP_ORIGIN || "http://127.0.0.1:3000",
  };
}

export function safeSourceFileName(filePath: string) { return path.basename(filePath); }
