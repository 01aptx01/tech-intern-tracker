<div align="center">

# Tech Intern Tracker

เว็บภาษาไทยสำหรับติดตามการสมัครฝึกงานและสหกิจสายเทค<br>
รวมรายชื่อบริษัท ตำแหน่ง กำหนดส่ง และความคืบหน้าไว้ในเบราว์เซอร์

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

**[เปิด intern-tracker](https://intern-tracker.teerananpakdeekhan.chatgpt.site/)** · [ภาพหน้าจอ](docs/screenshots/README.md) · [สำหรับนักพัฒนา](#สำหรับนักพัฒนา)

</div>

## เริ่มใช้งาน

เมื่อเปิดเว็บครั้งแรก เลือกวิธีเริ่มได้จากหน้าเดียว

- **สร้าง Excel ใหม่** ตั้งชื่อแล้วดาวน์โหลดไฟล์เปล่าพร้อมเริ่มใช้งาน
- **อัปโหลด Excel** เลือกไฟล์ `.xlsx` ของ Tracker จากเครื่อง
- **ใช้ Google Sheets** วางลิงก์ชีตของ Tracker ที่เปิดอ่านได้ ระบบจะนำเข้าสำเนาไว้ในเบราว์เซอร์

หากย้ายมาจากเบราว์เซอร์อื่น ให้เลือก **กู้คืนไฟล์สำรอง JSON**

## ติดตามการสมัคร

- **ภาพรวม** ดูวันติดตามที่ครบกำหนด วันสัมภาษณ์ วันตอบรับ และกำหนดส่งใบสมัคร
- **บริษัท** เพิ่มหรือค้นหารายการ อัปเดตสถานะ และบันทึกตำแหน่ง ลิงก์สมัคร เบี้ยเลี้ยง การเดินทาง หรือหมายเหตุ
- **เปรียบเทียบ** เลือกบริษัทเพื่อดูเงื่อนไขเคียงกัน กรองหรือเรียงเบี้ยเลี้ยงเมื่อใช้หน่วยเดียวกัน
- **การตั้งค่า** นำเข้าจากลิงก์ Google Sheets ของ Tracker, ไฟล์ Excel หรือไฟล์สำรอง JSON ดาวน์โหลด Excel หรือไฟล์สำรอง และเลือกธีม

![หน้าภาพรวมพร้อมตัวอย่างบริษัทที่ต้องติดตามและนัดสัมภาษณ์](docs/screenshots/dashboard.jpg)

## ที่เก็บข้อมูลและการสำรอง

เข้าสู่ระบบด้วย ChatGPT บน Site เพื่อใช้ข้อมูลการสมัครชุดเดียวกันบนทุกเครื่อง หากมีข้อมูลเดิมอยู่ในเบราว์เซอร์ ให้เข้าสู่ระบบจากเครื่องนั้นแล้วเลือก **การตั้งค่า → ย้ายข้อมูลจากเบราว์เซอร์นี้** ข้อมูลจะถูกคัดลอกเข้าบัญชี โดยข้ามชื่อบริษัทที่มีอยู่ในบัญชีแล้ว

หากใช้งานโดยไม่เข้าสู่ระบบ ข้อมูลการสมัครจะอยู่ในเบราว์เซอร์นั้น ดาวน์โหลด Excel หรือไฟล์สำรอง JSON ของข้อมูลที่กำลังใช้ได้จาก **การตั้งค่า**

## สำหรับนักพัฒนา

| โฟลเดอร์ | หน้าที่ |
| --- | --- |
| `site/` | เวอร์ชัน ChatGPT Sites การจัดเก็บในเบราว์เซอร์ และ Worker สำหรับซิงก์ข้อมูลตามบัญชี |
| `app/` | หน้า Next.js และเส้นทาง HTTP API |
| `frontend/` | หน้าจอ ฟอร์ม hooks และ HTTP client |
| `backend/` | การเชื่อมแหล่งข้อมูล งาน Excel และ Google Sheets การสำรองไฟล์และแจ้งการเปลี่ยนแปลง |
| `shared/` | ชนิดข้อมูล กฎตรวจข้อมูล และตรรกะที่ใช้ร่วมกัน |

[คู่มือนักพัฒนาและโครงสร้างระบบ](docs/guide.md#architecture) · [แจ้งปัญหาหรือเสนอฟีเจอร์](https://github.com/01aptx01/tech-intern-tracker/issues) · [สัญญาอนุญาต MIT](LICENSE)

ไอคอนใช้ [Material Symbols](https://developers.google.com/fonts/docs/material_symbols) ภายใต้ [Apache License 2.0](public/fonts/material-symbols-LICENSE.txt)
