# PrintCalc 交付状态（STATUS）

- **项目名称**：PrintCalc · PDF 省纸拼版与黑白打印价格核算台（协同「一毛快印」80g 护眼加厚纸线上黑白打印业务）
- **更新时间**：2027-01-01 18:32 CST
- **总投入成本**：`¥0 / $0`（纯前端静态站 + GitHub Pages 免费托管）
- **目录隔离**：全部代码与资源独立存放于 `d:\gemini\ventures\print-commerce-toolkit\`，未修改 `d:\gemini\` 根目录或 `src/`、`launch-kit/` 下的任何 MoCard 文件。

---

## 一、核心交付链接

| 项目 | 链接 / 状态 |
| :--- | :--- |
| **线上访问 URL** | https://2455418937wang-coder.github.io/printcalc-studio/ |
| **GitHub 仓库** | https://github.com/2455418937wang-coder/printcalc-studio |
| **GitHub Actions 部署** | Run `53125994228`（`build` 24s + `deploy` 9s，全部成功） |
| **线上 HTTP 核验** | `HTTP 200`（HTML 2385 bytes，Title 匹配；主 JS Bundle `assets/index-bjJjQOJE.js` 返回 `HTTP 200`） |
| **爱发电买断通道（¥19.9）** | https://ifdian.net/item/b330d68c04ca11f2833e525400c8052f |
| **闲鱼直拍通道（¥14.9）** | https://www.goofish.com/item?id=1110698019365 |
| **MoCard 互导链接** | https://2455418937wang-coder.github.io/mocard/ |
| **官方爱发电创作者主页** | https://ifdian.net/a/mocard |

---

## 二、核心功能实现清单

1. **浏览器本地 PDF 读页与打印价格计算器**
   - 纯前端拖放/选择单份或多份 PDF（`pdf-lib`），断网可用，100% 不上传云端；亦支持手动输入页数快捷报价。
   - 默认对齐「一毛快印」口径：80g 护眼加厚纸、黑白单面 `¥0.10/面`、双面 `¥0.08/面`（可切换按张计价）、满 `¥20` 包邮（不足 `¥20` 收基础运费 `¥6`），内置「线下校园打印店参考」「考研资料大单」预设。
   - 支持自定义单/双面单价、装订费、基础运费、包邮门槛以及增删启停满减梯度（配置持久化至 `localStorage`）。
   - 实时计算较原版 1合1 单面节省的纸张数、百分比与金额，提供包邮/满减进度条与**一键复制客服核价报价单**。
2. **纯前端 2合1 / 4合1 省纸拼版与导出**
   - 基于 `pdf-lib` `embedPages` 矢量无损拼版：1合1 竖版 / 2合1 横版 / 4合1 竖版 A4。
   - 支持页边距、装订线留白、裁切虚线、单页细框线、双面奇偶页装订线镜像（Pro）。
   - 内置「加载 8 页示例讲义」按钮（含浅灰底 PPT 风格卡片，方便访客免找文件一键体验）。
3. **黑白高对比去灰底省墨预览与烘焙导出**
   - 本地打包 `pdfjs-dist` Worker（`?url` 引入，零外部 CDN 依赖），Canvas 像素级执行灰度转换、白点阈值去灰底（`whiteClip`）、对比度/亮度调节与纯黑白锐利文字模式。
   - 支持「省墨预览 / 原稿 / 并排对比」三种视图切换，并实时显示预估省墨百分比。
   - Pro 支持将去灰底省墨滤镜直接烘焙写入导出 PDF 像素。
4. **免费基础版 + Pro 批量版卡密买断**
   - 免费版：无限页数算价、自定义规则、省墨实时预览、单文件 ≤ 40 页矢量 2合1/4合1 导出（带底部细角标）。
   - Pro 版：无限页数导出、多文件合并拼版、批量打包 ZIP、黑白省墨烘焙 PDF、双面装订线镜像留白、去除底部角标。
   - 离线密码学验签：浏览器 WebCrypto `ECDSA P-256`，同时兼容独立签发的 `PRINTCALC-PRO-...` 与墨卡生态通用 `MOCARD-PRO-...` 卡密（一卡双端解锁）。私钥仅保存于本地 `.secrets/`（已 `.gitignore` 忽略，未提交至仓库）。
5. **SEO 与生态互导**
   - 完善中文 Meta、OpenGraph、`SoftwareApplication` JSON-LD、免费 vs Pro 对比表与 FAQ。
   - 底部互导至 MoCard · 墨卡、官方爱发电主页及闲鱼直拍通道。

---

## 三、测试与验证结果

| 验证项 | 命令 / 范围 | 结果 |
| :--- | :--- | :--- |
| **Vitest 单元测试** | `npm test`（`pricing.test.ts`、`imposition.test.ts`、`inkSaver.test.ts`、`license.test.ts`） | **通过**：4 个测试文件，18 / 18 用例通过（857 ms） |
| **TypeScript & Vite 构建** | `npm run build`（`tsc -b && vite build`） | **通过**：零 TS/构建报错，6.12 s 生成 `dist/`（含本地 `pdf.worker.min-*.mjs`） |
| **Playwright E2E 验证** | `node scripts/verify-e2e.mjs`（本地静态服 `dist/` + 桌面 `1440×900` / 手机 `390×844`） | **通过**：`consoleErrors: 0`、`pageErrors: 0`；示例 8 页 PDF 加载、省墨预览（预估省墨 29%）、4合1 并排对比、PDF 下载（`27,857 bytes`）、双渠道买断链接与 MoCard 互导链接校验、真实 ECDSA Pro 卡密激活全部通过 |
| **截图目检** | `verify-screenshots/`（桌面 2合1、4合1 对比、Pro 弹窗、移动端 390px） | **通过**：已修复移动端头部 `Pro 已激活` 换行与对比表表头换行 |
| **GitHub Actions & 线上核验** | Run `53125994228` + `Invoke-WebRequest` | **通过**：CI 全绿，线上 HTML 与主 JS 资源均返回 `HTTP 200` |

---

## 四、后续无需介入即可运行；需用户介入的变现节点

当前工具站已零成本全自动上线并接通现有爱发电（`¥19.9`）与闲鱼（`¥14.9`）自动/担保发卡通道。如需进一步放大转化，可在方便时执行以下操作（不阻塞当前站点运行）：

1. **在 MoCard 底部增加反向互导链接**（因工作区隔离铁律，本次未修改 MoCard 源码）：可于 `d:\gemini\src\components\LandingFooter.tsx` 添加 `PrintCalc · PDF 省纸拼版与打印算价` 链接，指向 `https://2455418937wang-coder.github.io/printcalc-studio/`，形成双向流量闭环。
2. **线上打印店铺协同**：将工具站链接配合「一毛快印」80g 护眼纸宣传发至考研/考公/教师交流场景（如小红书、知乎），提示买家先在浏览器本地用 PrintCalc 拼版省纸算价并复制核价单下单，兼得 **打印业务成交** 与 **Pro 卡密买断收入**。
3. **独立 SKU 签发（可选）**：如需为 PrintCalc 单独上架新商品，可使用本地 `d:\gemini\ventures\print-commerce-toolkit\.secrets\sample-keys.json` 中已签发的 5 枚独立 `PRINTCALC-PRO-...` 卡密或重新运行 `node scripts/generate-keys.mjs`（切勿上传 `.secrets/` 目录）。
