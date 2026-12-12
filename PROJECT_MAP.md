# PROJECT MAP: Hệ thống quản lý nhà trọ

> Cập nhật: 08/12/2026. Tài liệu này là điểm vào duy nhất để người hoặc AI review hệ thống.
> Quy ước: **[ĐÃ CÓ]** = đã viết, **[KẾ HOẠCH]** = đã thiết kế nhưng chưa code, **[CHƯA CHỐT]** = còn là câu hỏi mở.

## 1. Tóm tắt

Ứng dụng web (mobile-first) giúp **chủ trọ** thay sổ sách: quản lý phòng, người thuê, ghi điện nước hàng tháng, tạo hóa đơn, theo dõi thanh toán, xem thống kê. Hóa đơn gửi cho người thuê bằng **ảnh** (kèm mã QR VietQR) qua Zalo, bằng Web Share API.

- Người dùng duy nhất: **chủ trọ**. Người thuê không có tài khoản.
- Mô hình kinh doanh: SaaS nhiều chủ trọ dùng chung một hệ thống, mỗi chủ trọ chỉ thấy dữ liệu của mình. Có thể mở rộng thêm admin hệ thống sau (chưa làm).
- Thị trường: Việt Nam, tiếng Việt, VNĐ (số nguyên), điện giá cố định (chưa làm bậc thang).
- Dự án cá nhân, một lập trình viên, mới học (chưa biết Next.js, từng gặp lỗi Prisma bản mới nên bỏ ORM).

## 2. Trạng thái hiện tại

| Hạng mục | Trạng thái |
|---|---|
| Thiết kế sản phẩm, backlog, wireframe | [ĐÃ CÓ] (trong hội thoại, tóm tắt ở mục 7-9) |
| Cài thư viện backend (express, cors, cookie-parser, zod, pg, dotenv, typescript, tsx, các `@types/*`) | [ĐÃ CÓ] |
| `db/schema.sql` (12 bảng, 4 unique index, 8 index) | [ĐÃ CÓ], đã review cú pháp và chạy migrate trên Neon |
| Backend nền: `src/db.ts`, `src/migrate.ts`, `src/index.ts` (`/api/health`), `.env`, `tsconfig.json`, scripts `dev`/`build`/`start`/`migrate` | [ĐÃ CÓ] |
| Frontend `frontend/`: React + Vite + TypeScript + Tailwind + TanStack Query, trang gọi thử `/api/health` | [ĐÃ CÓ] (Sprint 0 phần local hoàn tất) |
| Auth (đăng nhập SĐT, JWT cookie, rate limit), script `create-owner`, API nhà trọ, API phòng, test cách ly dữ liệu (9 test pass) | [ĐÃ CÓ] |
| Frontend: đăng nhập, khung ứng dụng mobile, cài đặt nhà trọ, quản lý phòng; icon `lucide-react`; bộ màu riêng (`brand`, `ink`, `success`, `warning`, `danger`) khai báo trong `index.css` | [ĐÃ CÓ] (chưa xác nhận đủ 11 bước test của Sprint 1.3b) |
| API người thuê và hợp đồng (Sprint 1.4a) | [ĐANG LÀM] |
| Các API nghiệp vụ còn lại (dịch vụ và giá, chỉ số, hóa đơn, thanh toán, dashboard) | [KẾ HOẠCH] (Sprint 2+) |
| Deploy (Render + Vercel) | [KẾ HOẠCH] |

## 3. Thuật ngữ (dùng thống nhất để khỏi nhầm)

| Từ | Nghĩa | Bảng |
|---|---|---|
| **Chủ trọ** (owner) | Khách hàng của hệ thống, người đăng nhập | `users` |
| **Nhà trọ** (property) | Một khu trọ của chủ trọ (một chủ có thể có nhiều) | `properties` |
| **Người thuê** (tenant) | Người ở trọ, không đăng nhập | `tenants` |
| **Hợp đồng** (lease) | Một lần thuê của một người thuê ở một phòng | `leases` |
| **Kỳ** (period) | Tháng tính tiền, dạng chuỗi `YYYY-MM` (vd `2026-12`) | nhiều bảng |

## 4. Tech stack

| Lớp | Lựa chọn |
|---|---|
| Backend | Node 22, Express 5, TypeScript 5, `pg` (SQL thuần, **không ORM**) |
| Validate | Zod |
| Database | PostgreSQL trên Neon (gói free) |
| Frontend | React + Vite + TypeScript, TanStack Query, Tailwind CSS [ĐÃ CÓ]; React Router (đã cài, chưa dùng), shadcn/ui [KẾ HOẠCH] |
| Sinh ảnh hóa đơn [KẾ HOẠCH] | `html-to-image` + thư viện `qrcode` |
| Auth [KẾ HOẠCH] | JWT trong cookie httpOnly, mật khẩu băm bằng bcrypt hoặc argon2 |
| Test [KẾ HOẠCH] | Vitest (ưu tiên hàm tính tiền và test cách ly dữ liệu) |
| Deploy [KẾ HOẠCH] | Backend: Render (Root Directory = `backend`). Frontend: Vercel (Root Directory = `frontend`; rewrite `/api/*` sang backend để cùng origin, cookie chạy được) |

Đã loại bỏ: Next.js (không quen), Prisma (lỗi phiên bản bản 7/8-rc).
Lưu ý phiên bản: ghim `typescript@5`, `@types/node@22`, `express@5`.

## 5. Cấu trúc repo

```
D:\nha-tro\
  backend\                 [ĐÃ CÓ]
    db\schema.sql          # toàn bộ schema + index
    src\
      db.ts                # Pool pg (SSL cho Neon)
      migrate.ts           # chạy schema.sql một lần
      index.ts             # Express: /api/health
      lib\phone.ts         # [KẾ HOẠCH, Sprint 1.1] normalizePhone, phoneSchema (Zod)
      lib\billing\         # [KẾ HOẠCH] calcUsage, tạo hóa đơn (hàm thuần, có test)
      lib\vietqr.ts        # [KẾ HOẠCH] sinh chuỗi VietQR
      routes\              # [KẾ HOẠCH] auth, rooms, tenants, leases, services, readings, invoices, payments, dashboard
      middleware\          # [KẾ HOẠCH] auth, kiểm tra quyền sở hữu, rate limit
    .env                   # DATABASE_URL, PORT=4000, WEB_ORIGIN (KHÔNG commit)
    tsconfig.json
  frontend\                # [ĐÃ CÓ] React + Vite + Tailwind (thư mục tên `frontend`, không phải `web`)
  _backup\                 # bản sao lưu cũ, không thuộc dự án
```

Scripts backend: `dev` (tsx watch), `build` (tsc), `start`, `migrate` (tsx src/migrate.ts).

## 6. Mô hình dữ liệu

### 6.1 Quan hệ

```
users 1──* properties 1──* rooms 1──* leases *──1 tenants
                  │              │        │
                  │              │        ├──* lease_services *──1 services
                  │              │        └──* invoices 1──* invoice_items
                  │              │                    └──* payments
                  │              └──* meter_readings
                  ├──* tenants
                  └──* services 1──* service_prices
```

### 6.2 Các bảng

| Bảng | Vai trò | Cột đáng chú ý |
|---|---|---|
| `users` | Chủ trọ | `phone` (UNIQUE, CHECK `^0[35789][0-9]{8}$`), `password_hash`, `plan` (ENUM), `plan_expires_at`, `is_active` |
| `properties` | Nhà trọ | `owner_id`, thông tin ngân hàng nhận tiền: `bank_bin`, `bank_account`, `bank_account_name` |
| `rooms` | Phòng | `base_price` (giá niêm yết), UNIQUE `(property_id, name)`. Không xóa mềm |
| `tenants` | Người thuê | `property_id`, `full_name`, `phone`, `id_number` (CCCD, tùy chọn). Không lưu ảnh CCCD |
| `leases` | Hợp đồng | `rent_price` (giá thực tế, dùng để tính hóa đơn), `deposit`, `people_count`, `status` ACTIVE/ENDED |
| `services` | Dịch vụ của nhà | `type` (ENUM), `note` (bắt buộc khi OTHER), `unit`, `calc_type` |
| `service_prices` | Lịch sử đơn giá | `unit_price`, `effective_from`, UNIQUE `(service_id, effective_from)` |
| `lease_services` | Dịch vụ áp dụng cho hợp đồng | `quantity` (vd 2 xe) |
| `meter_readings` | Chỉ số điện/nước | `period`, `old_value`, `new_value`, `replaced_final`, `replaced_start`, `usage_override`, `note` |
| `invoices` | Hóa đơn (phần tổng) | `period`, `subtotal`, `previous_debt`, `total`, `status` ISSUED/VOID, `deleted_at` |
| `invoice_items` | Các dòng của hóa đơn (**bản chụp**) | `kind`, `description`, `quantity`, `unit_price`, `amount` (giảm trừ là số âm) |
| `payments` | Khoản thu | `amount > 0`, `method`, `paid_at`, `deleted_at` |

### 6.3 ENUM

`user_plan` (TRIAL, PAID), `lease_status` (ACTIVE, ENDED), `service_type` (ELECTRIC, WATER, WIFI, TRASH, PARKING, OTHER), `calc_type` (METERED, PER_ROOM, PER_PERSON, PER_ITEM), `meter_type` (ELECTRIC, WATER), `invoice_status` (ISSUED, VOID), `item_kind` (RENT, SERVICE, ADJUSTMENT, DISCOUNT), `pay_method` (CASH, BANK).

Nhãn hiển thị tiếng Việt nằm ở code giao diện, không nằm trong DB: ELECTRIC→Điện, WATER→Nước, WIFI→Wifi, TRASH→Rác, PARKING→Gửi xe, OTHER→hiện `note`.

### 6.4 Ràng buộc và index quan trọng

| Tên | Loại | Mục đích |
|---|---|---|
| `uq_one_active_lease_per_room` | unique một phần (`status='ACTIVE'`) | Mỗi phòng tối đa 1 hợp đồng đang hoạt động |
| `uq_service_standard` | unique một phần (`type<>'OTHER'`) | Mỗi nhà 1 dịch vụ cho mỗi loại chuẩn |
| `uq_service_other` | unique một phần (`type='OTHER'`) | Dịch vụ "Khác" không trùng ghi chú |
| `uq_invoice_lease_period` | unique một phần (`status<>'VOID' AND deleted_at IS NULL`) | 1 hóa đơn còn hiệu lực mỗi hợp đồng mỗi kỳ; hủy xong tạo lại được |
| `chk_metered_type` | CHECK | Chỉ ELECTRIC, WATER được tính theo công tơ |
| `chk_other_note` | CHECK | OTHER phải có ghi chú |
| `chk_reading_order` | CHECK | Số mới < số cũ chỉ hợp lệ khi có `replaced_final` hoặc `usage_override` |
| `chk_special_note` | CHECK | Trường hợp đặc biệt (thay đồng hồ, nhập tay) bắt buộc có ghi chú |
| `chk_invoice_total` | CHECK | Hiện là `total = subtotal + previous_debt`; **phải đổi thành `total = subtotal` bằng migration ở Sprint 3** theo quyết định ở mục 7.4 |
| `chk_period_*` | CHECK | Kỳ đúng dạng `YYYY-MM` |

Index hiệu năng: `properties(owner_id)`, `tenants(property_id)`, `leases(room_id, start_date DESC)`, `leases(tenant_id)`, `services(property_id)`, `invoices(period, lease_id)` (một phần), `invoice_items(invoice_id)`, `payments(invoice_id) INCLUDE (amount)` (một phần, bỏ khoản đã hủy).

### 6.5 Quyết định thiết kế và lý do

1. **Tiền là số nguyên VNĐ**, không dùng float.
2. **Kỳ dạng `YYYY-MM`**, vì `MM-YYYY` làm sai thứ tự sắp xếp khi qua năm.
3. **Hóa đơn là bản chụp**: `invoice_items` lưu sẵn mô tả, đơn giá, thành tiền. Đổi giá hay sửa chỉ số sau này không làm sai hóa đơn cũ.
4. **Trạng thái thanh toán suy ra** từ tổng `payments` (loại `deleted_at`) so với `total`, không lưu cột trạng thái.
5. **Hủy hóa đơn bằng `status='VOID'`**, không xóa cứng; unique index một phần cho phép tạo lại cùng kỳ.
6. **`rooms.base_price` (niêm yết) khác `leases.rent_price` (thực tế)**: tiền phòng trên hóa đơn lấy từ `lease.rent_price`.
7. **Đơn giá có `effective_from`**: giá đầu tiên của dịch vụ ghi `effective_from = '2000-01-01'` để áp dụng cho mọi kỳ.
8. **Chỉ số không ghi đè**: mỗi kỳ một dòng; số cũ kỳ sau lấy từ số mới kỳ trước.
9. **Không có `public_token`/trang công khai**: hóa đơn gửi bằng ảnh, hệ thống không có endpoint nào mở không cần đăng nhập.
10. **Không lưu ảnh CCCD** (giảm rủi ro dữ liệu nhạy cảm); chỉ lưu `id_number`, tùy chọn.
11. **Không xóa mềm `rooms` và `tenants`**: chỉ cho xóa khi chưa có lịch sử; DB có khóa ngoại chặn nếu sót.

## 7. Quy tắc nghiệp vụ

### 7.1 Lấy đơn giá của một kỳ

Dùng **ngày cuối của kỳ** để so với `effective_from`:

```sql
SELECT unit_price FROM service_prices
WHERE service_id = $1 AND effective_from <= $2   -- $2 = ngày cuối kỳ
ORDER BY effective_from DESC LIMIT 1;
```

Không có dòng nào thì **báo lỗi** ("Chưa có đơn giá"), không được coi là 0 đồng.

### 7.2 Tính tiêu thụ (điện/nước)

```ts
export function calcUsage(r: {
  oldValue: number; newValue: number;
  replacedFinal?: number | null; replacedStart?: number | null;
  usageOverride?: number | null;
}): number {
  if (r.usageOverride != null) return r.usageOverride;
  if (r.replacedFinal != null) {
    const start = r.replacedStart ?? 0;
    if (r.replacedFinal < r.oldValue) throw new Error("Số cuối đồng hồ cũ nhỏ hơn số kỳ trước");
    if (r.newValue < start) throw new Error("Số mới nhỏ hơn số đầu đồng hồ mới");
    return (r.replacedFinal - r.oldValue) + (r.newValue - start);
  }
  if (r.newValue < r.oldValue) throw new Error("Số mới nhỏ hơn số cũ");
  return r.newValue - r.oldValue;
}
```

Các tình huống: nhập nhầm (sửa lại), thay đồng hồ giữa kỳ, quay vòng (X=10.000, Y=0), đồng hồ hỏng (nhập tay, hóa đơn ghi "ước tính"). Test bắt buộc: bình thường, thay đồng hồ, quay vòng, nhập tay, lỗi số mới < số cũ, lỗi `replacedFinal` < số cũ. Giao diện nên cảnh báo thêm khi mức dùng > 3 lần trung bình (bắt lỗi gõ thừa số).

### 7.3 Cách tính từng dòng hóa đơn

| `calc_type` | Số lượng | Thành tiền |
|---|---|---|
| `METERED` | `calcUsage(...)` | số lượng × đơn giá |
| `PER_ROOM` | 1 | đơn giá |
| `PER_PERSON` | `leases.people_count` | số lượng × đơn giá |
| `PER_ITEM` | `lease_services.quantity` | số lượng × đơn giá |

Tiền phòng: dòng `RENT` lấy `leases.rent_price`. `subtotal` = tổng `amount` các dòng (giảm trừ là số âm). `total = subtotal`. `previous_debt` (nợ các kỳ trước còn lại tại thời điểm tạo hóa đơn) chỉ là số hiển thị để nhắc, không nằm trong `total`.

### 7.4 Thanh toán và công nợ

- Mỗi khoản thu ghi vào **đúng hóa đơn khách đang trả**. Đã thu = `SUM(payments.amount) WHERE deleted_at IS NULL`. Còn nợ của hóa đơn = `total − đã thu`.
- Nợ các kỳ trước hiển thị trên hóa đơn mới chỉ để nhắc (`previous_debt`, chụp lại lúc tạo), **không cộng vào `total`**. Nhờ vậy doanh thu và công nợ từng tháng không bị đếm trùng. Muốn xóa nợ cũ thì ghi khoản thu vào chính hóa đơn cũ đó.
- Tổng nợ hiện tại của một khách = tổng "còn nợ" của các hóa đơn còn hiệu lực (loại `VOID`).
- Khoản thu ghi nhầm thì xóa mềm (`deleted_at`), không xóa cứng.

## 8. Luồng chính "Chốt tháng"

1. Nhập chỉ số điện/nước tất cả phòng đang có người (một màn hình dạng bảng, bàn phím số, tự nhảy ô, tự lưu nháp).
2. "Tạo hóa đơn tháng": xem trước tổng tiền từng phòng.
3. Rà soát, thêm phát sinh/giảm trừ, xác nhận phát hành. Ghi hóa đơn và các dòng trong **một transaction**.
4. Từng phòng: bấm Gửi, hệ thống dựng ảnh hóa đơn, mở bảng chia sẻ, chủ trọ chọn Zalo và người nhận.
5. Khách chuyển khoản hoặc đưa tiền mặt: chủ trọ ghi nhận thanh toán.
6. Dashboard cập nhật: phải thu, đã thu, còn nợ, phòng chưa đóng.

Gửi ảnh: chụp ảnh sẵn khi mở hóa đơn, `navigator.share({files})` gọi ngay trong sự kiện bấm (yêu cầu của Safari); không hỗ trợ thì tải ảnh về. Mã QR vẽ bằng thư viện trong app (không tải từ domain ngoài). Ảnh chỉ chứa: tên nhà trọ, số phòng, tên khách, kỳ, các dòng tiền, tổng, QR, thông tin chuyển khoản; **không có CCCD hay SĐT**. Hệ thống không chọn được người nhận Zalo thay chủ trọ.

## 9. Thiết kế API [KẾ HOẠCH] (REST, tiền tố `/api`)

| Nhóm | Endpoint |
|---|---|
| Hệ thống | `GET /health` [ĐÃ CÓ] |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Nhà trọ | `GET/PUT /property` (gồm thông tin ngân hàng) |
| Phòng | `GET/POST /rooms`, `GET/PUT/DELETE /rooms/:id` |
| Người thuê | `GET/POST /tenants`, `GET/PUT/DELETE /tenants/:id` |
| Hợp đồng | `POST /rooms/:id/leases` (gán khách), `POST /leases/:id/end` (trả phòng) |
| Dịch vụ & giá | `GET/PUT /services`, `POST /services/:id/prices` |
| Chỉ số | `GET /readings?period=2026-12`, `PUT /readings/bulk` |
| Hóa đơn | `POST /invoices/generate` (preview/commit cả tháng), `GET /invoices?period=&status=`, `GET/PATCH /invoices/:id`, `POST /invoices/:id/void` |
| Thanh toán | `POST /invoices/:id/payments`, `DELETE /payments/:id` |
| Dashboard | `GET /dashboard?period=`, `GET /dashboard/revenue?months=6` |
| Admin (sau này) | `/api/admin/*` tách hẳn, middleware `requireAdmin` |

## 10. Bảo mật và đa chủ trọ

1. **Cách ly dữ liệu là yêu cầu số 1.** Mọi truy vấn phải ràng buộc theo chủ trọ đang đăng nhập (qua `properties.owner_id`), id lấy từ phiên đăng nhập, không tin id client gửi. Ví dụ:
   ```sql
   SELECT r.* FROM rooms r JOIN properties p ON p.id = r.property_id
   WHERE r.id = $1 AND p.owner_id = $2;
   ```
2. Gom kiểm tra quyền vào hàm dùng chung (vd `getRoomForOwner`); cần **test cách ly** (chủ A thử đọc dữ liệu chủ B phải bị từ chối).
3. DB **chưa** chặn chéo nhà (phòng nhà A gán khách nhà B; dịch vụ nhà này vào hợp đồng nhà khác). API phải kiểm tra `property_id` khớp.
4. Đăng nhập bằng **SĐT + mật khẩu**, SĐT chuẩn hóa về `0xxxxxxxxx` trước khi lưu và tra cứu. Rate limit đăng nhập, cookie httpOnly.
5. Không đưa CCCD vào ảnh hóa đơn, log hay phản hồi không cần thiết; hiển thị CCCD dạng che (`0791****4521`).
6. `.env` không commit; `is_active=false` khóa tài khoản.
7. Dữ liệu cá nhân của người thuê (họ tên, SĐT, CCCD) chịu quy định bảo vệ dữ liệu cá nhân ở Việt Nam; cần điều khoản sử dụng và cách xóa dữ liệu khi chủ trọ ngừng dùng. Cần tư vấn pháp lý trước khi mở bán.

## 11. Giao diện [KẾ HOẠCH]

Điều hướng dưới cùng (mobile): Tổng quan, Phòng, Chỉ số, Hóa đơn; Cài đặt ở menu góc trên.
Màn hình: Login, Dashboard, Danh sách phòng, Chi tiết phòng, Nhập chỉ số (quan trọng nhất), Danh sách hóa đơn theo tháng (kèm trạng thái "đã gửi"), Chi tiết hóa đơn (ghi nhận thanh toán, gửi ảnh), Cài đặt nhà trọ và ngân hàng, Cài đặt dịch vụ và giá.
Đổi giá: chọn "áp dụng từ tháng nào" (lưu ngày 1 của tháng), mặc định tháng hiện tại; cảnh báo nếu tháng đó đã phát hành hóa đơn (hóa đơn cũ không đổi).

## 12. Lộ trình

| Sprint | Nội dung |
|---|---|
| 0 | Dựng nền: schema, backend `/health`, frontend gọi thử, deploy trống |
| 1 | Đăng nhập SĐT, kiểm tra quyền sở hữu, rate limit, quản lý nhà trọ/phòng/người thuê/hợp đồng |
| 2 | Dịch vụ và giá, nhập chỉ số, tạo hóa đơn hàng loạt, unit test hàm tính tiền |
| 3 | Thanh toán, công nợ, ảnh hóa đơn + QR VietQR, gửi Zalo |
| 4 | Dashboard, biểu đồ, sửa lỗi, thử với chủ trọ thật |
| 5 | Onboarding, quên mật khẩu (cần SMS/Zalo OTP), gói và hạn dùng, trang admin, điều khoản |

## 13. Vấn đề mở và rủi ro đã biết (reviewer nên chú ý)

**Cần chốt thiết kế**

1. **[ĐÃ CHỐT] Nợ cộng dồn và thanh toán:** mỗi khoản thu ghi vào đúng hóa đơn đang trả; `previous_debt` chỉ để nhắc, không nằm trong `total` (xem mục 7.4). Việc còn lại: migration đổi `chk_invoice_total` ở Sprint 3.
2. **[ĐÃ CHỐT] `lease_services` là opt-in:** dịch vụ chỉ tính cho hợp đồng khi có dòng trong `lease_services` (kể cả điện và nước); giao diện tích sẵn các dịch vụ đang bật khi tạo hợp đồng, chủ trọ bỏ tích cái không dùng.
3. **Chỉ số đầu kỳ khi khách mới vào:** không lưu lúc tạo hợp đồng. Ở lần nhập chỉ số đầu tiên của phòng (chưa có dòng nào trong `meter_readings`), giao diện cho nhập cả "số cũ" lẫn "số mới" (Sprint 2).
4. **Khách vào/ra giữa tháng:** MVP chưa tính theo ngày lẻ; chỉ số gắn với phòng chứ không gắn với hợp đồng nên chưa tách tiền điện giữa hai khách trong cùng kỳ.
5. **Tên cột giá phòng:** giữ `base_price` hay đổi `list_price`. Cột `users.role` (OWNER/ADMIN) chưa thêm, sẽ thêm bằng migration khi làm admin.

**Điểm yếu kỹ thuật cần kiểm tra**

6. `src/db.ts` (bản mới nhất) dựa vào `sslmode=require` trong `DATABASE_URL` của Neon, không còn `rejectUnauthorized: false`. Cần xác nhận chuỗi kết nối thật sự có `sslmode=require`.
7. `migrate.ts` chạy cả file một lượt và **chạy lại sẽ lỗi** "already exists". Chưa có hệ thống migration theo phiên bản (dự kiến thêm `db/002_*.sql` khi sửa schema).
8. `invoices` có cả `status='VOID'` lẫn `deleted_at`, hai cách trùng ý; nên chọn một (đề xuất chỉ dùng `VOID`).
9. DB **không** ép `subtotal = SUM(invoice_items.amount)` và không ép dấu của `amount` theo `kind` (DISCOUNT âm); phụ thuộc code và unit test.
10. `uq_service_other` phân biệt hoa thường (`"Gửi xe"` khác `"gửi xe"`).
11. Đăng ký tài khoản: **chưa có đăng ký công khai** (giả định MVP tạo tay bằng script), chưa được xác nhận. Quên mật khẩu cần OTP (có phí) nên chưa giải quyết.
12. Gói free: Render ngủ sau thời gian không dùng (lần gọi đầu chậm); Neon free có giới hạn dung lượng; cần bật và thử khôi phục backup.
13. Web Share chỉ chạy trên HTTPS và trình duyệt hỗ trợ chia sẻ file; **chưa kiểm chứng trên máy thật** (Android, iPhone) việc Zalo xuất hiện trong bảng chia sẻ và QR trong ảnh quét được.
14. Chưa có thông tin từ khách dùng thử cho các câu hỏi nghiệp vụ: điện cố định hay bậc thang, nước tính theo m³ hay đầu người, quy tắc vào/ra giữa tháng, cách xử lý trả thiếu, số nhà mỗi chủ trọ, ngày chốt tiền, có thay đồng hồ không.

## 14. Checklist cho AI reviewer

- [ ] Mọi truy vấn trong code có ràng buộc `owner_id` (hoặc join tới `properties.owner_id`) lấy từ phiên đăng nhập?
- [ ] Mọi cộng tiền đã thu có lọc `payments.deleted_at IS NULL`? Mọi danh sách hóa đơn có loại `VOID` và `deleted_at`?
- [ ] Tạo hóa đơn và các dòng nằm trong một transaction? `subtotal` bằng tổng `amount`?
- [ ] Hóa đơn lấy tiền phòng từ `leases.rent_price`, đơn giá theo `effective_from` đúng kỳ, và lỗi rõ ràng khi thiếu giá?
- [ ] Không có chỗ nào tính tiền bằng số thực (float)? Kỳ luôn dạng `YYYY-MM`?
- [ ] SĐT luôn qua `normalizePhone` trước khi lưu và so khớp?
- [ ] API gán khách vào phòng kiểm tra `room.property_id = tenant.property_id` và cùng thuộc chủ trọ đang đăng nhập?
- [ ] Không lộ CCCD, `password_hash`, id nội bộ không cần thiết trong phản hồi hay log?
- [ ] Mật khẩu băm đúng cách, cookie httpOnly, có rate limit đăng nhập?
- [ ] Các điểm ở mục 13 (đặc biệt 1, 2, 6) đã được quyết định và ghi lại?
