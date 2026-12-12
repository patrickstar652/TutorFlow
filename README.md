# TutorFlow 補習班務管理平台

**TutorFlow — Course, Classroom & Payment Management**

整合課程時段、班級座位、提醒事項與分期收費紀錄，協助補習班將日常班務集中管理。

## 專案簡介

TutorFlow 以課程為班務管理的入口：使用者登入後建立每週課表，再進入各班級查看學生座位、管理提醒及記錄繳費狀態。系統以使用者身分區分資料，前端透過 Express API 存取 Supabase 提供的 PostgreSQL 資料庫。

收費功能以「期別」保存當時的班級名單與應繳金額，讓後續座位異動與歷史收費紀錄各自維持完整。

## 核心功能

| 模組 | 功能 |
| --- | --- |
| 帳號登入 | 帳號密碼登入、JWT 驗證、受保護頁面與逾期登入狀態處理 |
| 課程管理 | 新增與刪除課程，設定星期、開始與結束時間，查看每週課表 |
| 班級與座位 | 班級列表、學生人數、教室座位表、指派或清除座位上的學生 |
| 提醒事項 | 依課程新增提醒，記錄標題、內容與時間，查看詳情及刪除 |
| 繳費管理 | 建立收費期別、查詢歷史期別、更新已繳／未繳狀態及統計應收、已收與未收金額 |
| 操作介面 | 響應式頁面、表單與選單動畫、首頁 Three.js 視覺 |

### 收費期別流程

1. 在班級座位表建立目前的學生名單。
2. 建立收費期別，填寫起訖日期、實際堂數與每堂單價。
3. 系統快照當下名單，每位學生的應繳金額為「實際堂數 × 每堂單價」。
4. 逐一更新學生的已繳／未繳狀態，查看款項與人數統計，並可切換歷史期別。

同一班級的期別日期不可重疊，沒有學生時不可建立期別。只要期別內仍有任一學生標記為已繳，日期、堂數與單價便不可修改；後續座位名單異動不會改動已建立的期別快照。

## 技術架構

```mermaid
flowchart TB
    User["補習班務管理者"] --> Web["React Web 介面"]
    Web -->|HTTP API／JWT| API["Express 後端"]
    API -->|pg 資料庫連線| DB[("Supabase<br/>PostgreSQL")]
```

Supabase 提供資料庫服務，Express 負責登入驗證、資料存取及業務規則；前端統一透過 Axios 呼叫後端 API。

| 層級 | 技術 |
| --- | --- |
| 前端 | React 18、Vite 6、React Router 7、Tailwind CSS 3、Ant Design、Axios |
| 互動與視覺 | Framer Motion、Three.js、Lucide React、React Icons |
| 後端 | Node.js、Express 5、pg、dotenv、jsonwebtoken、CORS |
| 資料庫 | Supabase（PostgreSQL） |
| 開發工具 | ESLint、PostCSS、Nodemon |

套件版本以 [前端套件清單](client/package.json)、[後端套件清單](server/package.json) 與 [根目錄共用套件](package.json) 為準。

## 專案結構

```text
.
├── client/
│   ├── src/
│   │   ├── api/                # API 請求、驗證標頭與錯誤處理
│   │   ├── component/          # 課表、座位、提醒與繳費元件
│   │   ├── context/            # 登入狀態
│   │   ├── graphics/           # 首頁 Three.js 視覺
│   │   ├── hooks/              # 課程、座位、提醒與繳費資料邏輯
│   │   ├── pages/              # 首頁、登入、課程與班級頁面
│   │   ├── style/              # 全域與介面樣式
│   │   └── App.jsx             # 前端路由
│   └── package.json
├── server/
│   ├── config/                 # 連接埠、CORS 與 JWT 設定
│   ├── controllers/            # 請求處理與業務流程
│   ├── middleware/             # 驗證與錯誤處理
│   ├── models/                 # SQL 資料存取
│   ├── routes/                 # 各功能 API 路由
│   ├── utils/                  # 回應格式與交易工具
│   ├── validators/             # 輸入格式與規則驗證
│   ├── db.js                   # PostgreSQL 連線池
│   └── server.js               # Express 入口
├── supabase/migrations/        # 既有資料庫結構的遷移紀錄
├── FRONTEND_BACKEND_FLOW.md    # 前後端資料流與檔案對照
├── package.json               # 共用相依套件
└── README.md
```

## 本機開發

### 環境需求

- Node.js 22.12 以上與 npm。
- 已建置相容資料結構的 Supabase PostgreSQL 資料庫。
- 資料庫中的登入帳號，以及供 Express 簽發 JWT 的金鑰。

### 1. 取得專案與安裝套件

```bash
git clone https://github.com/patrickstar652/TutorFlow.git
cd TutorFlow
npm ci
cd client
npm ci
cd ../server
npm ci
cd ..
```

根目錄包含前後端會使用的共用套件，因此根目錄、`client/` 與 `server/` 的相依套件都需要安裝。

### 2. 準備資料庫

核心資料包含 `users`、`schedule`、`class`、`students`、`class_members`、`reminders`、`billing_periods` 與 `payments`。

[supabase/migrations/](supabase/migrations/) 目前保存既有資料庫的結構演進，未附完整初始建庫腳本與預設帳號。首次建置需先取得相容的基礎資料結構，準備 `users` 帳號，再依已套用的版本核對遷移紀錄。

| 遷移檔案 | 用途 |
| --- | --- |
| `20260705074404_normalize_class_members_and_payments.sql` | 正規化學生與班級座位關聯、整理原有付款欄位 |
| `20260707083542_drop_legacy_class_members_column.sql` | 移除舊版班級名單欄位 |
| `20260717143545_add_billing_period_payments.sql` | 建立收費期別與學生付款快照 |

最後一份遷移會刪除並重建 `payments` 與 `billing_periods`，套用前需備份現有收費資料。遷移不會在 `npm run dev` 時自動執行。

### 3. 設定並啟動後端

自行建立 `server/.env`，填入開發環境設定：

```dotenv
PORT=3000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
SECRET_KEY=replace-with-your-jwt-secret
JWT_EXPIRES_IN=12h
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/postgres
DB_SSL=true
```

`DATABASE_URL` 請使用 Supabase 專案提供的資料庫連線資訊，依實際連線方式填寫使用者、主機與連接埠；此處使用 PostgreSQL 連線字串。

[db.js](server/db.js) 也支援 `db_user`、`db_password`、`db_host`、`db_port`、`db_database` 分開設定；可用的 `DATABASE_URL` 優先。SSL 設定以 `DB_SSL` 優先，其次為 `PGSSLMODE`。

```bash
cd server
npm run dev
```

後端預設位於 `http://localhost:3000`。可開啟 `http://localhost:3000/success`，確認收到 API 運作狀態；此端點不需要登入。

### 4. 啟動前端

另開終端機，自專案根目錄進入前端：

```bash
cd client
```

自行建立 `client/.env`：

```dotenv
VITE_API_BASE_URL=http://localhost:3000
```

API 位址由 [axiosClient.js](client/src/api/axiosClient.js) 統一設定，不需加上 `/api` 前綴。

```bash
npm run dev
```

瀏覽 `http://localhost:5173`，使用資料庫中已建立的帳號登入。Vite 若使用其他連接埠，需同步調整後端 `CLIENT_ORIGIN`。

### 常用指令

| 目錄 | 指令 | 用途 |
| --- | --- | --- |
| `client/` | `npm run dev` | 啟動前端開發伺服器 |
| `client/` | `npm run build` | 產生 `dist/` 建置結果 |
| `client/` | `npm run preview` | 預覽前端建置結果 |
| `client/` | `npm run lint` | 執行 ESLint |
| `server/` | `npm run dev` | 使用 Nodemon 啟動後端 |
| `server/` | `npm start` | 使用 Node.js 啟動後端 |

後端 `npm test` 目前為尚未實作的 placeholder，不能作為測試通過的依據。

## 部署到 Vercel

前端與 Express API 部署在同一個 Vercel 專案。專案根目錄維持 repo 根目錄，`vercel.json` 會安裝三個 package 的套件、建置 `client/dist`，並將 `/api/*` 交給 `api/index.js`。其餘頁面使用 React Router，支援直接開啟與重新整理。

1. 在 Vercel 匯入此 GitHub repo，使用 Node.js 22。
2. 在專案的 Settings → Environment Variables 設定以下正式環境變數。
3. 部署後檢查 `/api/success`，並使用既有帳號登入，確認資料庫連線正常。

| 環境變數 | 設定 |
| --- | --- |
| `DATABASE_URL` | Supabase Connect 提供的 PostgreSQL Transaction Pooler 連線字串（通常為 `6543` port），填入實際資料庫密碼 |
| `DB_SSL` | `true` |
| `SECRET_KEY` | 隨機產生的 JWT 簽章金鑰，使用 Sensitive 類型儲存 |
| `JWT_EXPIRES_IN` | `12h`（未設定時的預設值） |
| `CLIENT_ORIGIN` | 正式網站的完整 HTTPS 網址；多個來源以逗號分隔 |

正式版前端預設呼叫同網域 `/api`，不必設定 `VITE_API_BASE_URL`。本機仍預設呼叫 `http://localhost:3000`；`server/server.js` 負責本機啟動，`server/app.js` 匯出可供 Vercel 重用的 Express app，既有本機 API 路徑也維持可用。

資料庫沿用現有 Supabase 專案，部署不會自動套用 migration。請勿將資料庫連線字串或 JWT 金鑰提交至 Git；變更 Vercel 環境變數後需重新部署才會生效。

## 主要入口與 API

| 前端入口 | 路徑 |
| --- | --- |
| 平台首頁／登入 | `/`、`/login` |
| 課程管理 | `/course` |
| 班級列表 | `/class` |
| 班級座位、提醒與繳費 | `/class/seat/:scheduleId` |

| 方法 | API | 用途 |
| --- | --- | --- |
| POST | `/login` | 帳號密碼登入並取得 JWT |
| GET | `/success` | 檢查後端是否啟動 |
| GET／POST | `/courses` | 查詢與新增課程 |
| DELETE | `/courses/:scheduleId` | 刪除課程 |
| GET | `/classes` | 查詢班級與學生人數 |
| GET | `/classes/:scheduleId/seats` | 取得班級座位資料 |
| PATCH | `/classes/:scheduleId/seats/:seatId` | 更新或清除座位學生 |
| GET／POST | `/reminder` | 查詢與新增提醒，可用 `scheduleId` 篩選 |
| DELETE | `/reminder/:id` | 刪除提醒 |
| GET | `/classes/:scheduleId/payments?periodId=<id>` | 查詢最新或指定期別的繳費總覽 |
| POST | `/classes/:scheduleId/billing-periods` | 建立收費期別與名單快照 |
| PATCH | `/classes/:scheduleId/billing-periods/:periodId` | 編輯目前尚無學生已繳費的期別 |
| PATCH | `/classes/:scheduleId/payments/:paymentId` | 更新單一學生的已繳／未繳狀態 |

課程、班級、提醒與繳費 API 需要 `Authorization: Bearer <token>`。前端請求攔截器會讀取登入後儲存的 token，自動加入驗證標頭。

課程與座位 API 仍保留部分舊路徑，新開發可使用上表列出的路由。完整前後端呼叫關係請參閱 [資料流說明](FRONTEND_BACKEND_FLOW.md) 與 [後端路由](server/routes/)。
