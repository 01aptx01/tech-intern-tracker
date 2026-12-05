<div align="center">

# Tech Intern Tracker

เว็บภาษาไทยสำหรับติดตามการสมัครฝึกงานและสหกิจสายเทค<br>
รวมรายชื่อบริษัท ตำแหน่ง กำหนดส่ง และความคืบหน้าไว้ใน Excel หรือ Google Sheets

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Google Sheets](https://img.shields.io/badge/Google_Sheets-34A853?style=flat-square&logo=googlesheets&logoColor=white)](https://www.google.com/sheets/about/)
[![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

[เริ่มใช้งาน](#เริ่มใช้งาน) · [เชื่อมต่อ Google Sheets](#เชื่อมต่อ-google-sheets) · [ภาพหน้าจอ](docs/screenshots/README.md) · [สำหรับนักพัฒนา](#สำหรับนักพัฒนา)

</div>

แอปออกแบบให้ใช้คนเดียวบนเครื่องตัวเอง เปิดผ่าน `127.0.0.1` โดยไม่ต้องสร้างบัญชีในแอป

## เริ่มใช้งาน

ต้องมี **Node.js 22.13 ขึ้นไป** พร้อม npm เปิดเทอร์มินัลแล้วรัน

```sh
git clone https://github.com/01aptx01/tech-intern-tracker.git
cd tech-intern-tracker
npm ci
npm run dev
```

เปิด [http://127.0.0.1:3000](http://127.0.0.1:3000) ครั้งแรกจะเห็นตัวเลือกทั้งสามแบบ ใช้ Excel ได้ทันทีโดยไม่ต้องตั้งค่า `.env` หรือติดตั้ง Microsoft Excel

![หน้าเริ่มต้นที่ให้เลือกสร้าง Excel อัปโหลด Excel หรือใช้ Google Sheets](docs/screenshots/onboarding.jpg)

| ตัวเลือก | วิธีเริ่ม |
| --- | --- |
| **สร้าง Excel ใหม่** | ตั้งชื่อไฟล์แล้วกด **สร้างและเริ่มใช้งาน** เพื่อเก็บในโฟลเดอร์ของแอป หรือกด **เลือกโฟลเดอร์และสร้าง** เพื่อเลือกโฟลเดอร์บน Windows หรือ macOS |
| **อัปโหลด Excel** | เลือกไฟล์ `.xlsx` ตามโครงสร้างของ Tracker จากเครื่อง ขนาดสูงสุด 20 MB แอปจะใช้สำเนาของไฟล์ |
| **ใช้ Google Sheets** | วางลิงก์ชีตที่เตรียมไว้ แล้วเชื่อมต่อผ่านบัญชีที่มีสิทธิ์แก้ไขตามขั้นตอนด้านล่าง |

ครั้งถัดไปแอปจะเปิดแหล่งข้อมูลล่าสุดให้เอง หากย้ายหรือเปลี่ยนชื่อไฟล์จนแอปเปิดไม่ได้ ให้เลือกแหล่งข้อมูลใหม่ สามารถกลับมาที่ **การตั้งค่า → เปลี่ยนแหล่งข้อมูล** ได้ทุกเมื่อ การสลับแหล่งข้อมูลจะเปิดชุดข้อมูลของแหล่งที่เลือกโดยตรง

![หน้าสร้างไฟล์ Excel พร้อมช่องตั้งชื่อและปุ่มเลือกโฟลเดอร์](docs/screenshots/excel-create.jpg)

## เชื่อมต่อ Google Sheets

1. เลือก **ใช้ Google Sheets** แล้วเปิด **วิธีเตรียม Google Sheets ครั้งแรก** ดาวน์โหลดไฟล์ต้นแบบ นำเข้า Google Drive แล้วบันทึกเป็น Google Sheets โดยคงแท็บ `บริษัทฝึกงาน` และคอลัมน์ `_record_id` ไว้
2. เปิด Google Sheets API ในโปรเจกต์ Google Cloud และเตรียมไฟล์กุญแจ JSON ของ service account หากยังไม่มี ดู [คู่มือสร้าง credentials ของ Google](https://developers.google.com/workspace/guides/create-credentials)
3. เลือกไฟล์ JSON ในแอป แล้วแชร์ชีตให้อีเมลที่แอปแสดงด้วยสิทธิ์ **Editor**
4. วางลิงก์ Google Sheets แล้วกด **เชื่อมต่อ Google Sheets** แอปจะตรวจชีตก่อนเปิดใช้งาน และจำกุญแจไว้สำหรับครั้งถัดไป

เมื่อแก้จาก Google Sheets ให้กด **ซิงก์ตอนนี้** ในหน้าตั้งค่าเพื่ออ่านข้อมูลล่าสุด หรือรอให้แอปตรวจซ้ำขณะเปิดอยู่ หากต้องการเพิ่มบริษัท ให้เพิ่มผ่านหน้าเว็บเพื่อให้แอปออก `_record_id` ให้แต่ละแถว ใช้ประวัติเวอร์ชันของ Google Sheets หากต้องการย้อนกลับ

## ติดตามการสมัคร

- **ภาพรวม** ดูวันติดตามที่ครบกำหนด วันสัมภาษณ์ วันตอบรับ และกำหนดส่งใบสมัคร
- **บริษัท** เพิ่มหรือค้นหารายการ อัปเดตสถานะ และบันทึกตำแหน่ง ลิงก์สมัคร เบี้ยเลี้ยง การเดินทาง หรือหมายเหตุ
- **เปรียบเทียบ** เลือกบริษัทเพื่อดูเงื่อนไขเคียงกัน กรองหรือเรียงเบี้ยเลี้ยงเมื่อใช้หน่วยเดียวกัน
- **การตั้งค่า** เปลี่ยนแหล่งข้อมูล ซิงก์ ดาวน์โหลด Excel หรือเลือกธีม

![หน้าภาพรวมพร้อมตัวอย่างบริษัทที่ต้องติดตามและนัดสัมภาษณ์](docs/screenshots/dashboard.jpg)

ดู [ภาพหน้าจอเวอร์ชันล่าสุด](docs/screenshots/README.md) สำหรับขั้นตอนอัปโหลด เชื่อม Google Sheets แก้ไขรายการ เปรียบเทียบ และใช้งานบนมือถือ ทุกภาพใช้ข้อมูลสมมติ

## ที่เก็บข้อมูลและการสำรอง

- Excel ที่สร้างในโฟลเดอร์ของแอปหรืออัปโหลดจะอยู่ใน `data/workbooks/` ส่วนไฟล์ที่สร้างด้วย **เลือกโฟลเดอร์และสร้าง** จะอยู่ในตำแหน่งที่เลือก
- แอปสำรอง Excel ก่อนบันทึกลงไฟล์ หาก Excel ล็อกไฟล์อยู่ ให้บันทึกและปิดไฟล์แล้วลองอีกครั้ง
- การตั้งค่าแหล่งข้อมูลและกุญแจ Google จะเก็บในโฟลเดอร์ `data/` บนเครื่อง เก็บโฟลเดอร์นี้และไฟล์กุญแจไว้เป็นส่วนตัว

หากต้องการนำเข้า Excel เดิมหรือกู้คืนไฟล์สำรอง ดู [โครงสร้าง workbook และคู่มือแก้ปัญหา](docs/guide.md)

## สำหรับนักพัฒนา

| โฟลเดอร์ | หน้าที่ |
| --- | --- |
| `app/` | หน้า Next.js และเส้นทาง HTTP API |
| `frontend/` | หน้าจอ ฟอร์ม hooks และ HTTP client |
| `backend/` | การเชื่อมแหล่งข้อมูล งาน Excel และ Google Sheets การสำรองไฟล์และแจ้งการเปลี่ยนแปลง |
| `shared/` | ชนิดข้อมูล กฎตรวจข้อมูล และตรรกะที่ใช้ร่วมกัน |

ทั้งสองฝั่งรันผ่าน Next.js ในโปรเซสเดียว สั่ง `npm run verify` เพื่อตรวจ lint, TypeScript, ชุดทดสอบ และ production build ชุดทดสอบใช้ workbook ชั่วคราวแยกจากไฟล์ส่วนตัว

[คู่มือนักพัฒนาและโครงสร้างระบบ](docs/guide.md#architecture) · [แจ้งปัญหาหรือเสนอฟีเจอร์](https://github.com/01aptx01/tech-intern-tracker/issues) · [สัญญาอนุญาต MIT](LICENSE)

ไอคอนใช้ [Material Symbols](https://developers.google.com/fonts/docs/material_symbols) ภายใต้ [Apache License 2.0](public/fonts/material-symbols-LICENSE.txt)
