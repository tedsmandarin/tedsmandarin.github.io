# 內容策略與治理手冊（Content Strategy & Governance）

本文件依據 Kristina Halvorson 與 Melissa Rach《*Content Strategy for the Web, 2nd Edition*》之「內容策略四象限（Content Strategy Quad）」建立，作為西三一大學三一神學院中文部網站（`tedsmandarin.ca`）後續編修、三語同步與AI協作的統一準則。

---

## 一、核心策略（Core Strategy）

- **網站定位**：以母語提供美加神學院協會（ATS）認證的北美正統神學教育資訊，清楚回答「我適合讀嗎？怎麼選？花多少錢？怎麼申請？如何支持？」。
- **主要受眾與首要行動**：
  1. **潛在學生（在職牧者、信徒領袖、海外與加拿大申請者）**：先讀 `programs/fit/`（適配與修讀節奏）→ `programs/degree/`／`programs/tuition/`／`programs/scholarships/`（學位、淨學費與資助）→ `programs/apply/`（圖文申請步驟）。
  2. **在讀學生**：透過 `student/` 快速完成開學準備、選課與退課、帳單繳費與學籍服務。
  3. **奉獻者與夥伴教會**：經由 `give/` 與最新一期通訊（`2026-11/`、`archive/`）了解異象、獎助學金進度與官方奉獻管道。
  4. **教會同工與學界讀者**：瀏覽 `publications/`、`events/`、`reports/preaching-2027/` 與 `ai/`。
- **語氣原則**：平實、準確、學術嚴謹，避免浮誇行銷用語；絕不使用「全線上」（統一用「線上／線上」）。

---

## 二、內容實質與單一事實來源（Substance & Single Source of Truth）

為避免同一項資訊在不同頁面出現版本衝突，以下關鍵數據須以單一權威頁面為準（其餘頁面以連結導流，避免重複抄寫過期數字）：

| 資訊類型 | 單一權威來源（Source of Truth） | 備註 |
| --- | --- | --- |
| 學位學分、最高年限、申請截止日 | `programs/degree/` | 三語同步 |
| 每學分學雜費與3學分估算 | `programs/tuition/` | 以西三一大學註冊部公告為準 |
| 獎助學金項目與申請條件 | `programs/scholarships/` | 籌款進度亦同步呈現於 `give/` |
| 修讀節奏與每週投入時數 | `programs/fit/#f-work` | 含1／2／3門課對照表 |
| 官方奉獻網址、支票抬頭與地址 | `give/` | 受 `scripts/security_audit.py` 第14道防竄改鎖保護 |
| 師資與研究領域 | `faculty/`、`staff/` | 出版書目題目不隨標籤調整改寫 |
| 過往活動與通訊歷史記錄 | `2026-11/`、`archive/` | 保留歷史日期，不在首頁或 `notices/` 殘留過期預告 |

---

## 三、內容結構與多語架構（Structure）

- **三語對稱**：所有正式內容頁皆維持簡體（`/`）、繁體（`/hk/`）、英文（`/en/`）一對一對稱（目前共138個正式內容頁、138個 `sitemap.xml` URL），並配置完整 `canonical` 與 `hreflang`。
- **受控詞彙（Controlled Vocabulary）**：站內搜尋索引（`assets/search-{zh,hk,en}.json`）統一採用**15個一對一對稱分類標籤**，新增頁面時不得隨意發明複合標籤（如「欄位A · 欄位B」）。
- **輔助導覽**：維護人類可讀三語網站地圖（`/sitemap/`、`/hk/sitemap/`、`/en/sitemap/`），新增頂層或主要子頁時同步更新。
- **短網址轉址原則**：舊路徑或行銷短網址（如 `/apply/`、`/fit/`、`/forum/`、`/info/`、`/2026-12/`、`/tw/*`）一律設為 `noindex`＋`canonical`＋`meta refresh`，且站內內部連結不得指向轉址頁。

---

## 四、編修流程與治理機制（Workflow & Governance）

- **變更流程**：所有內容與程式修改皆走分支＋PR，通過GitHub Actions三項自動檢查（`audit`、`browser-audit`、`parity-guard`）後方可合併至 `main`。
- **敏感頁面保護**：奉獻頁（`give/`、`hk/give/`、`en/give/`）受 `.github/CODEOWNERS`（`@JordanZXWang`）與 `scripts/security_audit.py` 第14道防竄改閘門保護，任何更動奉獻連結、支票抬頭或圖片雜湊的操作皆會自動阻斷。
- **自動維護與稽核指令**：
  - `python3 scripts/update_sri.py`：任何HTML／CSS／JS更動後重蓋SHA-384 SRI雜湊
  - `python3 scripts/security_audit.py`：14道安全與防竄改稽核
  - `python3 scripts/seo_audit.py`：15道SEO／GEO／AEO／PR與斷鏈稽核
  - `python3 scripts/multilingual_parity.py`：三語同步檢查
- **每學期內容盤點節奏（ROT審查：Redundant / Outdated / Trivial）**：
  - **開學前（1月、5月、9月）**：檢視 `notices/` 與首頁活動預告，將已結束活動移出或歸檔；核對 `programs/degree/` 截止日期與 `programs/tuition/` 學費數字是否與TWU官網一致。
  - **每年一次**：檢查低於400字的頁面（如 `spiritual-formation/*`、`vision/` 等樞紐頁），確認是否需要補充實質說明或與相鄰頁面整併。
  - **2026-12-20 盤點基準**：正式內容頁138頁；缺 `dateModified`：0頁；低於300字頁面：0頁；`notices/` 殘留過期活動：0筆。
