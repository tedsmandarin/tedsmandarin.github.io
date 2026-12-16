# 网站交接说明 · Handover Notes

> 本文件对公众可见（仓库是公开的，`/HANDOVER.md` 也会被网站发布）。**这里只写“在哪里、怎么做”，绝不写任何密码、密钥或私人联络方式。** 密码和账号恢复方式请另存在密码管理器或纸本中，并告知可信的人。
>
> **English summary for TWU IT / successors:** `tedsmandarin.ca` is a static site (plain HTML/CSS/JS, trilingual: Simplified at `/`, Traditional at `/hk/`, English at `/en/`) served by GitHub Pages from the `main` branch of `tedsmandarin/tedsmandarin.github.io`. DNS/CDN is on Cloudflare. The contact form and AI assistant call a separate Cloudflare Worker at `chat.tedsmandarin.ca` whose source code is **not** in this repository. Everything needed to keep the pages online is below; see sections 2, 3 and 7 first.

---

## 1. 三十秒版 · 先读这里

- 这是三一神学院中文部（TEDS Mandarin Theology Program, TWU）的官方网站，地址 **https://tedsmandarin.ca**，有简体（根目录）、繁體（`/hk/`）、英文（`/en/`）三个版本。
- 它是**静态网站**：没有数据库，没有用户账号。页面文件就在这个 GitHub 仓库里，推送到 `main` 分支后，GitHub Pages 约 1–2 分钟内自动发布。
- **只要域名不过期、GitHub 账号还在，网站就会一直在线**，不需要任何人天天照看。
- 最容易出事的不是技术，而是：**域名到期没续费**、**唯一的管理员账号无人能登录**、**网站上的日期和通知过期**。

## 2. 网站由哪几部分组成

| 部分 | 在哪里 | 要注意什么 |
| :--- | :--- | :--- |
| 页面与文件 | GitHub 仓库 `tedsmandarin/tedsmandarin.github.io`（公开），分支 `main` | 推送即发布。历史记录里有所有旧版本，改错了可以回退。 |
| 域名 `tedsmandarin.ca` | 注册商：**____（待填）**；DNS 在 Cloudflare | 需要每年续费，建议打开**自动续费**。仓库里的 `CNAME` 文件不要删。 |
| 网站证书（HTTPS） | GitHub Pages 自动申请和续期 | 不需要手动处理；若某天提示证书问题，先检查 GitHub 仓库 Settings → Pages 里域名是否还绑定。 |
| 联络表单与 AI 小助手 | Cloudflare Worker，地址 `chat.tedsmandarin.ca` | **这部分的程序代码不在本仓库里。** 表单把留言发到哪个邮箱、AI 用的是哪个账号和额度：**____（待填）**。如果它停了，网页本身仍然能看，只是“在线留言”和小助手不能用。 |
| 访问统计 | Cloudflare Web Analytics | 匿名、不用 cookie，只是计数。 |
| 中文部公开邮箱 | `mandarin.teds@twu.ca` | 由 TWU 管理，网站上多处写了这个地址。 |
| 搜索引擎验证 | 根目录里的 `google…html`、`BingSiteAuth.xml`、一个 `.txt` 验证文件（IndexNow） | 不要删，删了会失去 Google / Bing 的站长权限。 |

更详细的技术与安全设计见 [`SECURITY.md`](SECURITY.md)，视觉和排版规范见 [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md)。

## 3. 账号清单（请在这里补全；不要写密码）

| 账号 | 用途 | 现在谁能登录 | 备用管理员 | 忘记密码时怎么恢复 |
| :--- | :--- | :--- | :--- | :--- |
| GitHub（组织 `tedsmandarin`） | 存放并发布网站 | ____ | ____ | ____ |
| Cloudflare | DNS、联络表单/AI 小助手、统计 | ____ | ____ | ____ |
| 域名注册商 | 域名续费 | ____ | ____ | ____ |
| Google Search Console / Bing Webmaster | 搜索引擎收录 | ____ | ____ | ____ |

**强烈建议（几分钟就能做完）：**

- [ ] GitHub 组织里再加**至少一位**可信的人作为 Owner。
- [ ] Cloudflare 账号里再加一位管理员。
- [ ] 域名注册商开启自动续费，并把续费通知邮件发给不止一个人。
- [ ] 把上表“忘记密码时怎么恢复”填好，并把密码管理器的**紧急联系人 / 家人访问**设置好。
- [ ] 与 TWU 相关部门确认：如果中文部主任无法继续管理，由谁接手这个域名和网站。

## 4. 如果没人再更新，会发生什么

- **会继续正常显示**：所有已发布的页面，直到域名到期。
- **会逐渐“过期”**：首页和“最新消息”里的活动日期、招生截止日期、学费数字。这些需要人定期更新（见第 6 节）。
- **会自动运行的检查**（GitHub Actions）：每周一次的链接与线上健康检查、每月一次的内容新鲜度检查，另有推送时的安全与三语一致性检查。它们只是检查和报错，不会改动网站内容；出错时 GitHub 会给仓库管理员发邮件。
- **会停用**：联络表单和 AI 小助手，如果 Cloudflare 那边的账号或额度出了问题（见第 2 节）。

## 5. 小改动怎么做（不需要懂编程）

1. 登录 GitHub，打开仓库，进入要改的文件（例如中文首页 `index.html`），点右上角的**铅笔图标**编辑。
2. **三种语言都要改：** 简体在根目录（如 `faculty/index.html`），繁體在 `hk/` 下（`hk/faculty/index.html`），英文在 `en/` 下（`en/faculty/index.html`）。
3. 点 “Commit changes”，直接提交到 `main`。约 1–2 分钟后刷新网站即可看到。
4. 改错了：在仓库的 Commits 页面找到出错的那一次，点 “Revert”。

写作规则（网站有自动检查，不遵守会在检查中报错）：

- **中文与英文字母、数字之间不加空格**（写“2027年春季”，不写“2027 年春季”）。
- 简体与繁體文字中不使用直角引号「」，用 “ ”。
- 中文页面里英文单词内的撇号，要写成 `<span class="ap">’</span>`（例如 `St. George<span class="ap">’</span>s`），否则会被中文字体拉得很宽。可运行 `scripts/normalize_punct.py` 自动处理。
- **不要把学生或会友的姓名、私人链接（SharePoint、Forms、Teams）、问卷回复的个人信息放到网站上。** 网站是公开的。
- 不要在网页里加入内联脚本（页面有严格的安全策略，会直接被浏览器拦下）。

## 6. 定期要更新的内容

- **活动结束后撤下通知：** 首页和“最新消息”页（`notices/`）里已结束的活动要删除，并把下一个重要活动置顶（三种语言都要改）。
- **招生信息：** 申请截止日期、开课时间、学费数字（`programs/` 下各页）。若年度有变，请逐页核对。
- **新一期通讯：** 在 `archive/` 与首页登记；PDF 放在对应的期号目录里，单个简章 PDF 不要超过 3.5 MB（有自动检查）。
- **师资与行政团队：** `faculty/`、`staff/`。
- **灵命塑造、国度视野两个栏目：** `spiritual-formation/` 和 `vision/` 下的各子页面；活动结束后可改成“已举行”的写法，或补充新的一期。

新增整个页面时，还要同时更新：顶部与页脚导航（所有页面）、`assets/search-zh.json` / `search-hk.json` / `search-en.json`（站内搜索）、`sitemap.xml`、`llms.txt`。这几处容易漏；自动检查能发现其中一部分（例如网站地图和孤立页面），但不是全部，请逐项核对。

## 7. 如果要用命令行大改（给会写代码的接手人）

先准备：`git clone` 本仓库；Python 3；字体工具需要 `fontTools` 和 `brotli`（`pip install fonttools brotli`）。

> **注意：** `scripts/fonts_sync.py` 里写死了中文部主任电脑上的两个路径（字体工具环境 `…/tools/fv` 和字体源文件 `…/tools/fontsrc`）。换了电脑要把这两个路径改成新电脑上的位置，并重新下载开源字体源文件：Noto Sans SC / TC、Noto Serif SC / TC（Google Fonts）、Inter、Source Serif 4。网站上已发布的字体子集文件都在 `assets/fonts/`，不会丢；只有“新增了字体里没有的汉字”时才需要重新生成。

每次修改后，按顺序运行：

```bash
git pull --rebase
python3 scripts/fonts_sync.py            # 补足新出现的汉字，并自动整理英文撇号
python3 scripts/fonts_sync.py --check    # 必须输出 FONT COVERAGE OK
python3 scripts/update_sri.py            # 更新脚本与样式的完整性校验码
python3 scripts/security_audit.py        # 安全检查（13 项），必须全部通过
python3 scripts/seo_audit.py             # 内容、三语对应与排版检查（15 项），必须全部通过
git add -A && git commit -m "说明改了什么" && git push
```

- 改了样式文件 `assets/style.css` 之后，必须同时复制一份：`cp assets/style.css assets/style.hk.css`，并在所有页面里同步更新样式文件后面的版本号（`style.css?v=…`）。
- 三项检查有任何一项报错，**先不要推送**，按提示修好再推。
- 旧的本地源码目录（`teds-mandarin-site` 和其中的 `tools/build.py`）**已经作废**，不要用它生成页面覆盖这个仓库；以这个仓库为准，直接改 HTML。

## 8. 谁可以联系

| 事项 | 联系 |
| :--- | :--- |
| 课程、招生、网站内容 | 中文部：`mandarin.teds@twu.ca` |
| 域名、DNS、Cloudflare、GitHub 账号 | **____（待填：请写下具体负责人和他们的职位，不要只写“某同事”）** |
| TWU 官方网站 / 信息技术 | **____（待填）** |

---

*最后更新：2026 年 12 月 16 日。上表中标有“待填”的地方，是我在写这份说明时无法从仓库里查到的信息，需要中文部主任补上。*
