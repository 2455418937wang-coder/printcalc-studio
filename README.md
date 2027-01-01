# PrintCalc · PDF 省纸拼版与黑白打印价格核算台

**100% 浏览器本地处理 · 零上传云端 · 协同「一毛快印」80g 护眼加厚纸线上黑白打印**

- **在线使用**：https://2455418937wang-coder.github.io/printcalc-studio/
- **生态姐妹工具**：[墨卡 MoCard · Markdown 图文卡片与知识轮播工坊](https://2455418937wang-coder.github.io/mocard/)
- **官方爱发电主页**：https://ifdian.net/a/mocard
- **Pro 买断通道**：[爱发电自动发卡（¥19.9）](https://ifdian.net/item/b330d68c04ca11f2833e525400c8052f) · [闲鱼担保直拍（¥14.9）](https://www.goofish.com/item?id=1110698019365)

## 核心功能

- **PDF 页数自动核算与报价**：本地读取单/多份 PDF 页数，支持自定义单/双面单价（按面/按张）、装订费、基础运费与满减/包邮梯度，内置「一毛快印 · 80g 护眼纸」预设（黑白单面 ¥0.10/张、满 ¥20 包邮），一键复制客服核价报价单。
- **2合1 / 4合1 省纸拼版（矢量无损）**：基于 `pdf-lib` 在浏览器内直接重组 A4 横版 `2合1` / 竖版 `4合1`，保留文字与公式锐度，支持页边距、装订线留白、裁切虚线、单页细框线与双面装订镜像（Pro）。
- **黑白高对比去灰底省墨预览**：基于 `pdfjs-dist`（本地 Worker，零 CDN）+ Canvas 像素级白点阈值裁剪，实时展示原稿 vs 省墨后并排对比与预估省墨百分比。
- **零后端离线授权**：WebCrypto `ECDSA P-256` 本地验签，兼容 `PRINTCALC-PRO-...` 与 `MOCARD-PRO-...` 生态通用卡密，一卡双端解锁。

## 本地开发与验证

```bash
npm install
npm test          # Vitest 单元测试
npm run build     # TypeScript + Vite 生产构建
npm run verify:e2e # Playwright 无报错与导出验证
```

## 隐私声明

所有 PDF 解析、页面渲染、灰度去底与拼版导出均在用户当前浏览器内存中完成，不向任何服务器上传文件内容。
