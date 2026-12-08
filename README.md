# Tối ưu quán ăn sinh viên – Hướng dẫn sử dụng web

Trang web minh họa đề tài **"Ứng dụng quy hoạch tuyến tính trong tối ưu hóa lợi nhuận kinh doanh quán ăn sinh viên"** (học phần Tối ưu hóa – MAT2407, Khoa Toán - Cơ - Tin học, Trường Đại học Khoa học Tự nhiên, ĐHQGHN).

Trang giải mô hình quy hoạch tuyến tính **ngay trong trình duyệt**, không cần cài đặt, không cần máy chủ. Kết quả đã được đối chiếu với Gurobi (file `quan_an_lp.py`) và khớp với số liệu trên slide.

> **Lưu ý về số liệu:** đơn giá, định lượng, nhu cầu và các thông số vận hành đều là **số liệu giả định có căn cứ** (ước tính theo mặt bằng giá Hà Nội), chưa phải số liệu khảo sát một quán thực tế.

---

## Mục lục

1. [Cách mở trang](#1-cách-mở-trang)
2. [Cấu trúc thư mục](#2-cấu-trúc-thư-mục)
3. [Tab Mô phỏng](#3-tab-mô-phỏng)
4. [Tab Đơn hình từng bước](#4-tab-đơn-hình-từng-bước)
5. [Tab Thử thách](#5-tab-thử-thách)
6. [Tab Kế hoạch hôm nay và xuất Excel](#6-tab-kế-hoạch-hôm-nay-và-xuất-excel)
7. [Mô hình toán học được giải](#7-mô-hình-toán-học-được-giải)
8. [Sửa số liệu](#8-sửa-số-liệu)
9. [Kiểm chứng với Gurobi](#9-kiểm-chứng-với-gurobi)
10. [Dùng trên điện thoại](#10-dùng-trên-điện-thoại)
11. [Xử lý sự cố](#11-xử-lý-sự-cố)
12. [Hạn chế](#12-hạn-chế)

---

## 1. Cách mở trang

**Cách 1 – Mở bằng link (cần mạng): Mở bằng link web-quan-an.vercel.app.

**Cách 2 – Mở trên máy (không cần mạng):**

1. Giải nén `web_quan_an_tach.zip`.
2. Giữ **đủ 6 file trong cùng một thư mục** (xem mục 2).
3. Bấm đúp vào `index.html` để mở bằng trình duyệt (Chrome, Edge, Firefox, Safari).

Khi không có mạng, trang vẫn chạy đầy đủ; chỉ phông chữ Be Vietnam Pro (tải từ Google Fonts) được thay bằng phông có sẵn của máy.

**Cách 3 – Dùng VS Code:** mở thư mục bằng VS Code, chuột phải vào `index.html` → *Open with Live Server* (cần tiện ích Live Server). Trang tự tải lại mỗi khi lưu file.

---

## 2. Cấu trúc thư mục

```
web_quan_an_tach/
├── index.html       Cấu trúc trang: tiêu đề, 4 tab, hộp xem trước Excel
├── style.css        Toàn bộ giao diện: màu sáng/tối, bố cục máy tính và điện thoại, hiệu ứng
├── solver.js        Lõi toán học: đơn hình 2 pha, độ nhạy, nhánh và cận, DỮ LIỆU MÔ HÌNH
├── app.js           Điều khiển 4 tab: chuyển tab, thanh trượt, bảng, kết quả
├── export.js        Tạo file Excel, xem trước, tải file
└── exceljs.min.js   Thư viện ExcelJS 4.4.0 (để tạo và đọc file .xlsx), chỉ tải khi bấm xuất Excel
```

Các file được nạp theo thứ tự: `solver.js` → `app.js` → `export.js`. Không đổi thứ tự này vì file sau dùng hàm của file trước.

---

## 3. Tab Mô phỏng

Dùng để trả lời các câu hỏi **"Nếu … thì sao?"** khi thuyết trình.

### Thanh điều khiển (bên phải; trên điện thoại nằm dưới kết quả)

| Thanh trượt | Ý nghĩa | Mặc định |
|---|---|---|
| Số khách trong ngày | Vế phải của ràng buộc tổng số khách (D) | 110 |
| Tỉ lệ khách giờ trưa θ | Tỉ lệ suất bán trong 10h–14h, dùng cho chảo xào, nhân lực, chỗ ngồi | 0,65 |
| Thịt bò nhập tối đa | Vế phải ràng buộc thịt bò | 4 kg |
| Giá thịt bò | Làm thay đổi chi phí 1 suất của các món có bò | 260.000 đ/kg |
| Tiền nhập hàng tối đa | Vế phải ràng buộc tiền nhập hàng | 2.600.000 đ |
| Số họng bếp xào | 1 họng = 240 phút xào giờ trưa | 1 |
| Giá bán 6 món | Giá bán g<sub>i</sub>, làm thay đổi tiền lãi mỗi suất p<sub>i</sub> | 35k / 35k / 30k / 25k / 30k / 40k |

**Các nút kịch bản có sẵn:** Ngày vắng (100), Cơ sở (110), Ngày đông (120), Bò lên 300k/kg, Bún bò 37k, 2 họng xào và 150 khách. Bấm một nút sẽ đưa mọi thông số về kịch bản cơ sở rồi áp thay đổi của nút đó. Nút **Cơ sở (110)** dùng để quay về số liệu ban đầu.

### Kết quả (bên trái)

- **Tổng tiền lãi trong ngày (Z\*)**: giá trị tối ưu của hàm mục tiêu (chưa trừ chi phí cố định).
- **Lãi thực (Z\* − F)**: sau khi trừ chi phí cố định F ≈ 586.333 đ/ngày.
- **Số suất hòa vốn**: F chia cho tiền lãi trung bình mỗi suất, làm tròn lên.
- **Số suất tối ưu của từng món**: thanh đỏ là số suất nên làm; thanh vàng là món đã bán hết nhu cầu; nền xám nhạt là khoảng từ 8 suất đến nhu cầu tối đa; vạch đen là mức tối thiểu 8 suất.
- **Nguồn lực đã dùng**: lượng đã dùng so với giới hạn. Nguồn lực **dùng hết** được tô vàng, kèm câu *"thêm 1 đơn vị thì lãi tăng … đ"* (giá trị đối ngẫu) và khoảng mà con số đó còn đúng.
- **Khoảng giá bán giữ nguyên số suất tối ưu** (bảng phía dưới): đổi giá một món, giữ nguyên các số khác; nếu giá mới nằm trong khoảng thì số suất của cả 6 món không đổi.

Nếu số liệu không cho phép có phương án (ví dụ dưới 48 khách, hoặc thịt bò dưới 1,52 kg không đủ cho 8 suất mỗi món), trang hiện thông báo thay cho kết quả.

### Số liệu kịch bản cơ sở (để đối chiếu khi thuyết trình)

| Chỉ tiêu | Giá trị |
|---|---|
| Số suất tối ưu (dưa bò, cải bò, xá xíu, thập cẩm, bún bò, mì xào) | 30; 18,6; 20,4; 8; 8; 25 |
| Tổng tiền lãi Z\* | 1.344.330 đ |
| Lãi thực | 757.997 đ |
| Số suất hòa vốn | 48 suất |
| Thịt bò | dùng hết; thêm 1 kg → lãi +76.000 đ (đúng trong khoảng 3,77–4,32 kg) |
| Tổng số khách | dùng hết; thêm 1 khách → lãi +9.710 đ |

---

## 4. Tab Đơn hình từng bước

Trình bày phương pháp đơn hình trên **bài toán đã rút gọn giống slide**: đổi biến x<sub>i</sub> = 8 + y<sub>i</sub>, giữ 4 ràng buộc chính (thịt bò, tiền nhập hàng, tổng khách, chảo xào) và 6 giới hạn trên; kịch bản D = 110; đơn vị tiền là nghìn đồng.

- Bấm **Bước tiếp →** / **← Bước trước**, hoặc bấm thẳng vào **Bảng 0 … Bảng 3, Kết thúc**.
- **Cột vàng**: biến vào. **Hàng hồng**: biến ra. **Ô đỏ**: phần tử xoay.
- Hàng cuối Δ<sub>j</sub> = z<sub>j</sub> − c<sub>j</sub>; số âm tô đỏ. Bài toán max đạt tối ưu khi mọi Δ<sub>j</sub> ≥ 0.
- Khung bên phải giải thích vì sao chọn biến vào, biến ra, và hiện phương án x, tổng lãi Z ở bước đó.

Bài toán cần **4 lần xoay**: y₁ thay s₅, y₆ thay s₁₀, y₂ thay s₁, y₃ thay s₃. Bảng cuối cho Z = 536,88 + 807,45 = **1.344,33 nghìn đồng**.

Tab này luôn dùng số liệu cơ sở, không chịu ảnh hưởng của các thanh trượt ở tab Mô phỏng. Trên điện thoại, vuốt ngang để xem hết bảng; cột "Cơ sở" luôn dính ở bên trái.

---

## 5. Tab Thử thách

Trò chơi để mở đầu buổi thuyết trình: **người xem tự xếp số suất và so với phương án tối ưu của mô hình**.

1. Nhập số suất (số nguyên) cho 6 món bằng nút **−** / **+** hoặc gõ trực tiếp.
2. Bảng **Kiểm tra các điều kiện** hiện từng ràng buộc với lượng đang dùng và giới hạn; ràng buộc bị vượt tô đỏ.
3. Ô kết quả cho biết:
   - phương án vi phạm bao nhiêu điều kiện, hoặc
   - phương án đạt bao nhiêu % so với lãi tối ưu và kém bao nhiêu tiền mỗi ngày, mỗi tháng, hoặc
   - đã bằng phương án tối ưu.

Các nút: **Phương án ngẫu nhiên**, **Chia đều** (18 suất mỗi món), **Xem đáp án** (phương án nguyên tối ưu 30; 18; 21; 8; 8; 25 với tổng lãi 1.342.050 đ).

Tab này dùng kịch bản cơ sở 110 khách.

---

## 6. Tab Kế hoạch hôm nay và xuất Excel

Công cụ cho chủ quán: nhập số liệu thực tế của ngày, nhận về **số suất nguyên** cần nấu và **danh sách đi chợ**.

### Nhập số liệu

- **Hôm nay:** số khách dự kiến, thịt bò mua được tối đa (kg), tiền nhập hàng tối đa (đ).
- **Giá bán** 6 món.
- **Giá nguyên liệu ở chợ:** 11 nguyên liệu và giá gas.
- Nút **Về giá mặc định** đưa mọi ô về số liệu ban đầu.

Kết quả tính lại ngay mỗi khi sửa một ô. Tỉ lệ khách giờ trưa cố định θ = 0,65 và 1 họng xào.

**Cách gõ số:** nhập theo kiểu Việt Nam hoặc gõ liền đều được.

- Ô tiền và số khách: `2.600.000` hay `2600000` đều là hai triệu sáu trăm nghìn. Số khách phải là số nguyên.
- Ô thịt bò (kg): `4,5` hay `4.5` đều là 4,5 kg.
- Ô gõ sai (có chữ, để trống, số âm…) được tô đỏ và có dòng cảnh báo ở đầu khung nhập. Khi rời khỏi ô, giá trị tự trở về số trước khi sửa, để kết quả luôn khớp với số đang hiện trên màn hình.

**Khi đổi số liệu, bài toán thay đổi như sau:**

| Ô nhập | Phần thay đổi trong mô hình |
|---|---|
| Số khách dự kiến | Vế phải ràng buộc tổng số khách (R15) |
| Thịt bò mua được tối đa | Vế phải ràng buộc thịt bò (R1) |
| Tiền nhập hàng tối đa | Vế phải ràng buộc tiền nhập hàng (R12) |
| Giá bán một món | Tiền lãi 1 suất p<sub>i</sub> của món đó (hệ số hàm mục tiêu) |
| Giá một nguyên liệu | Chi phí 1 suất c<sub>i</sub> của các món dùng nguyên liệu đó, nên đổi cả p<sub>i</sub> và hệ số của ràng buộc tiền nhập hàng (R12) |
| Giá gas | Chi phí 1 suất của cả 6 món (mỗi suất dùng gas) |

Định lượng mỗi suất, lượng tối đa của các nguyên liệu khác, nhu cầu từng món, thời gian xào, nhân lực, chỗ ngồi và chi phí cố định **không đổi** khi sửa các ô này.

### Kết quả

- Tổng tiền lãi dự kiến, lãi thực sau chi phí cố định, tiền đi chợ.
- Bảng **Số suất cần chuẩn bị** (số nguyên, giải bằng nhánh và cận).
- Bảng **Danh sách đi chợ**: lượng cần mua, đơn giá, thành tiền của từng nguyên liệu, cùng dầu ăn – gia vị, gas, vật tư tiêu hao và nước rửa bát.
- Nút **Chép kế hoạch**: chép toàn bộ kế hoạch dạng chữ để dán vào tin nhắn, Zalo, ghi chú…

### Xuất và xem trước file Excel

1. Bấm **Xem trước và xuất Excel**.
2. Khung xem trước mở ra, trông giống Excel: tên cột A, B, C…, số hàng, các tab trang tính ở dưới.
3. **Chạm hoặc bấm vào một ô** để xem nội dung hoặc công thức của ô đó trên thanh *fx* (ví dụ `F14: =SUM(F8:F13)`).
4. Bấm **Tải file .xlsx** để lưu file. Tên file có dạng `Ke_hoach_quan_an_NĂM-THÁNG-NGÀY.xlsx`.
5. Đóng khung bằng nút **✕**, nút **Đóng**, bấm ra ngoài khung hoặc phím **Esc**.

Bản xem trước được dựng bằng cách **đọc lại chính file vừa tạo**, nên những gì thấy trên màn hình đúng là nội dung file tải về.

**Nội dung file Excel (3 trang tính):**

| Trang tính | Nội dung |
|---|---|
| Kế hoạch | Ngày lập, số khách, thịt bò, tiền nhập hàng; bảng 6 món (số suất, giá bán, chi phí 1 suất, lãi 1 suất, tiền lãi); dòng tổng; chi phí cố định; lãi thực; tiền đi chợ |
| Đi chợ | Từng mặt hàng: lượng, đơn vị, đơn giá, thành tiền; tổng tiền đi chợ |
| Thông số | Giá nguyên liệu, chi phí cố định theo ngày, θ, ghi chú về số liệu |

Các cột *Lãi 1 suất*, *Tiền lãi*, *Thành tiền* và các dòng tổng là **công thức Excel thật** (`=C8-D8`, `=B8*E8`, `=SUM(...)`, tham chiếu sang trang *Đi chợ*). Sửa giá hoặc số suất ngay trong Excel thì các tổng tự tính lại. Lưu ý: sửa trong Excel **không** giải lại bài toán tối ưu; muốn có phương án mới thì nhập lại trên web.

**Cách tải file theo từng nơi mở trang:**

| Nơi mở | Cách tải |
|---|---|
| Trình duyệt máy tính (link claude.ai) | Trình duyệt hỏi xác nhận trước khi lưu |
| Ứng dụng Claude trên iPhone, iPad | File mở qua bảng chia sẻ của máy (lưu vào Tệp, gửi Zalo, mail…) |
| Ứng dụng Claude trên Android | Một số bản ứng dụng chưa lưu được file; trang sẽ báo, khi đó mở link bằng trình duyệt |
| File `index.html` mở trên máy | Tải thẳng về thư mục Tải xuống, không cần mạng |

---

## 7. Mô hình toán học được giải

**Ẩn:** x<sub>i</sub> là số suất món i trong ngày (1: cơm rang dưa bò, 2: cơm rang cải bò, 3: cơm rang xá xíu, 4: cơm rang thập cẩm, 5: bún bò, 6: mì xào bò).

**Hàm mục tiêu:** max Z = Σ p<sub>i</sub>x<sub>i</sub>, với p<sub>i</sub> = g<sub>i</sub> − c<sub>i</sub> (giá bán trừ chi phí làm 1 suất).

**Ràng buộc** (đánh số như slide):

| Ký hiệu | Ràng buộc | Vế phải |
|---|---|---|
| (R1)–(R11) | 11 nguyên liệu: thịt bò, gạo, xá xíu, trứng, dưa chua, rau cải, rau củ, xúc xích, bún, mì, nước dùng | Lượng nhập tối đa |
| (R12) | Tiền nhập hàng: Σ c<sub>i</sub>x<sub>i</sub> | 2.600.000 đ |
| (R13) | Chảo xào giờ trưa: θ × phút xào mỗi suất | 240 phút × số họng |
| (R14) | Nhân lực giờ trưa: θ × người-phút mỗi suất | 720 người-phút (3 người × 240 phút) |
| (R15) | Tổng số khách: Σ x<sub>i</sub> | D |
| (R16) | Chỗ ngồi giờ trưa: θ × Σ x<sub>i</sub> | 192 lượt (20 chỗ × 240 : 25 phút) |
| (R17) | Từng món: 8 ≤ x<sub>i</sub> ≤ d<sub>i</sub> | d = 30, 25, 25, 30, 30, 25 |

**Thuật toán trong `solver.js`:**

- `simplex()` – phương pháp đơn hình dạng bảng, **2 pha** (pha 1 dùng biến giả khi vế phải âm); chọn biến vào có Δ âm nhất, biến ra theo tỉ số θ nhỏ nhất; chuyển sang quy tắc Bland sau 60 vòng để tránh xoay vòng.
- `solveLP()` – đổi biến x = 8 + y, giải, rồi tính **giá trị đối ngẫu** của từng ràng buộc, **khoảng vế phải** và **khoảng hệ số lãi** giữ nguyên phương án tối ưu.
- `solveMILP()` – **nhánh và cận** cho số suất nguyên: duyệt nút có cận trên lớn nhất trước, bắt đầu từ một nghiệm làm tròn để cắt nhánh sớm; dừng ở 20.000 nút và báo nếu chưa chứng minh được tối ưu.

---

## 8. Sửa số liệu

Toàn bộ dữ liệu nằm ở cuối file **`solver.js`**, phần *DỮ LIỆU MÔ HÌNH*:

| Biến | Nội dung |
|---|---|
| `MON` | Tên 6 món |
| `NL` | Mỗi nguyên liệu: mã, tên, đơn vị, **đơn giá mặc định**, **định lượng cho 1 suất của 6 món**, **lượng tối đa mỗi ngày** |
| `GIA0` | Giá bán mặc định của 6 món |
| `PHU` | Chi phí phụ mỗi suất: dầu ăn – gia vị, gas (kg), vật tư tiêu hao (900 đ), nước rửa (290 đ) |
| `DMAX`, `DMIN` | Nhu cầu tối đa từng món, số suất tối thiểu (8) |
| `TCHAO`, `SCONG` | Phút chảo xào và người-phút công cho 1 suất |
| `F0` | Chi phí cố định mỗi ngày |

Ví dụ: muốn đổi định lượng thịt bò của bún bò từ 40 g xuống 30 g, sửa dòng `['bo', 'Thịt bò', 'kg', 260000, [0.05, 0.05, 0, 0, 0.04, 0.05], 4]` thành `[..., [0.05, 0.05, 0, 0, 0.03, 0.05], 4]`.

Các mặc định của thanh trượt và kịch bản nằm trong **`app.js`**: `BASE` (kịch bản cơ sở), `RG` (giới hạn và bước của thanh trượt), `PRE` (các nút kịch bản). Tab *Đơn hình từng bước* dùng bảng số cố định `RA`, `RB`, `RC` trong `app.js`; nếu đổi dữ liệu mô hình thì cần tính lại các bảng này cho khớp.

Sau khi sửa, nên chạy lại file Gurobi với cùng số liệu để đối chiếu (mục 9).

---

## 9. Kiểm chứng với Gurobi

Bộ giải JavaScript đã được so sánh với Gurobi (`quan_an_lp.py`) trên **92 bộ số liệu** (12 kịch bản chọn sẵn và 80 bộ ngẫu nhiên: số khách, θ, lượng bò, giá bò, tiền nhập hàng, số họng xào, giá bán):

- **Tổng lãi** của bài toán liên tục và bài toán nguyên **khớp ở cả 92 bộ**.
- Riêng tab *Kế hoạch hôm nay*, phương án số nguyên được so thêm với Gurobi trên **300 bộ số liệu ngẫu nhiên** (đổi cả 11 giá nguyên liệu, giá gas, giá bán, số khách, lượng bò, tiền nhập hàng; 251 bộ có món bán lỗ). Tổng lãi **khớp ở cả 300 bộ** (Gurobi đặt sai số tối ưu bằng 0), và phương án của web luôn thỏa mọi ràng buộc.
- Số suất, giá trị đối ngẫu và khoảng giá khớp ở 90 bộ. 2 bộ còn lại cho cùng tổng lãi nhưng khác số suất hoặc giá trị đối ngẫu, do bài toán **có nhiều phương án tối ưu** (hai món có lãi mỗi suất bằng nhau) hoặc **suy biến** (giá trị đối ngẫu không duy nhất). Cả hai cách trả lời đều đúng về mặt toán.

Chạy file Gurobi:

```bash
pip install gurobipy
python quan_an_lp.py
```

---

## 10. Dùng trên điện thoại

- Thanh tab **dính ở đầu màn hình** khi cuộn; nếu không đủ chỗ thì vuốt ngang thanh tab.
- Ở tab Mô phỏng có **thanh tổng lãi dính ở đáy màn hình**, để vừa kéo thanh trượt vừa thấy kết quả.
- Nội dung chừa vùng tai thỏ, góc bo và vạch Home của iPhone.
- Bảng rộng (bảng đơn hình, bảng giá, bảng Excel) **vuốt ngang** để xem hết.
- Trang tự theo **chế độ sáng/tối** của máy.
- Nếu máy bật **giảm chuyển động** (iPhone: Cài đặt → Trợ năng → Chuyển động; Android: mục Hỗ trợ tiếp cận, bật tùy chọn tắt hoặc xóa hiệu ứng ảnh động; tên mục khác nhau tùy hãng máy), mọi hiệu ứng tự tắt.

Trang đã được thử trên giả lập iPhone 13 và Pixel 7 (trình duyệt Chromium), ở cả nền sáng và nền tối. **Chưa thử trên Safari của iPhone thật**; nên mở thử một lần trước buổi thuyết trình.

---

## 11. Xử lý sự cố

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Trang trắng hoặc không có kết quả | Thiếu file hoặc sai thứ tự file. Kiểm tra đủ 6 file trong cùng thư mục, mở `index.html` bằng trình duyệt |
| Bấm "Xem trước và xuất Excel" báo không tải được thư viện | Thiếu `exceljs.min.js` trong thư mục |
| Nút "Tải file .xlsx" bị mờ, có thông báo chưa được phép tải | Trang đang chạy ở nơi chưa cho phép tải file; mở link bằng trình duyệt hoặc mở `index.html` trên máy |
| Ứng dụng Claude trên Android không lưu được file | Mở link bằng trình duyệt (Chrome) để tải |
| Ô nhập bị tô đỏ | Số gõ chưa đúng dạng (có chữ, để trống, số âm, số khách không nguyên). Sửa lại, hoặc rời ô để trở về số trước khi sửa |
| "Không có phương án thỏa mọi điều kiện" | Số khách, thịt bò, tiền nhập hàng hoặc thời gian xào không đủ cho 8 suất mỗi món. Tăng các giá trị đó hoặc bấm nút Cơ sở (110) |
| Kết quả khác Gurobi khi đổi số liệu | Kiểm tra tổng lãi trước: nếu tổng lãi bằng nhau thì đó là trường hợp nhiều phương án tối ưu hoặc suy biến (mục 9) |
| Nút "Chép kế hoạch" báo trình duyệt chặn | Bôi đen bảng kết quả rồi chép thủ công |
| Chữ khác phông so với link | Đang mở trên máy không có mạng, phông Be Vietnam Pro không tải được; nội dung không ảnh hưởng |

---

## 12. Hạn chế

- **Giá bán là tham số** (Cách A): mô hình chưa chọn giá tốt nhất. Khoảng giá ở tab Mô phỏng chỉ cho biết giá thay đổi đến đâu thì cơ cấu món chưa đổi, vì mô hình giả định nhu cầu không phụ thuộc giá.
- Số liệu là **giả định có căn cứ**, cần khảo sát quán thực tế.
- Mô hình chưa tính việc nấu theo mẻ (nồi nước dùng) và rủi ro món làm ra bị ế.
- Tab *Đơn hình từng bước* và tab *Thử thách* luôn dùng kịch bản cơ sở 110 khách.
