import { Check, Crown, HelpCircle, Minus } from 'lucide-react';
import { COMMERCE_CONFIG } from '../config/commerce';

interface ComparisonAndFaqProps {
  onOpenUpgrade: () => void;
}

const COMPARE_ROWS = [
  { feature: '本地读取 PDF 页数 & 打印价格核算', free: true, pro: true },
  { feature: '自定义单双面单价、运费与满减梯度', free: true, pro: true },
  { feature: '一键复制客服核价报价单', free: true, pro: true },
  { feature: '黑白高对比去灰底实时省墨预览', free: true, pro: true },
  { feature: `矢量 2合1 / 4合1 拼版 PDF 导出`, free: `单文件 ≤ ${COMMERCE_CONFIG.pricing.freeMaxExportPages} 页`, pro: '无限页数' },
  { feature: '多文件队列合并拼版 / 批量 ZIP 打包', free: false, pro: true },
  { feature: '黑白去灰底省墨像素烘焙 PDF 导出', free: false, pro: true },
  { feature: '双面奇偶页装订线镜像留白', free: false, pro: true },
  { feature: '去除导出文件底部角标', free: false, pro: true },
  { feature: '一卡双端通用（附赠墨卡 MoCard Pro）', free: false, pro: true },
];

const FAQS = [
  {
    q: '我的考研讲义/合同/隐私 PDF 会被上传到服务器吗？',
    a: '绝对不会。PrintCalc 是纯前端静态应用，PDF 解析（pdf-lib）、页面渲染（pdfjs-dist）和拼版导出全部在您的浏览器本地内存中完成，断网后同样可正常算价和导出，零云端上传。',
  },
  {
    q: '为什么「一毛快印」默认单面 0.1 元/张、满 20 元包邮？',
    a: '该预设对齐线上黑白打印高频真实价格（80g 护眼加厚纸高清激光打印，1 元 = 10 张，双面更省纸省钱）。您也可以点击「自定义单价、运费与满减梯度」随时改成您本地或自家店铺的价格规则。',
  },
  {
    q: '矢量拼版 PDF 和黑白省墨栅格 PDF 有什么区别？',
    a: '矢量拼版保留原始 PDF 的文字曲线和公式，放大不糊且文件体积最小，适合 Word/LaTeX 导出的复习资料与试卷；黑白省墨栅格 PDF 会先将页面渲染并去除浅灰 PPT 底色，再重新拼版打包，适合深底色课件/扫描件实打省碳粉。',
  },
  {
    q: 'Pro 永久买断是一次付费吗？爱发电和闲鱼买哪个更划算？',
    a: '均为一次买断永久使用，无订阅扣费。爱发电（¥19.9）支持微信/支付宝自动发卡；闲鱼担保直拍（¥14.9）为早鸟特惠通道。两者发放的生态通用卡密可同时解锁 PrintCalc Pro 与墨卡 MoCard Pro。',
  },
];

export function ComparisonAndFaq({ onOpenUpgrade }: ComparisonAndFaqProps) {
  return (
    <div className="mx-auto mt-10 max-w-7xl space-y-10 px-4 sm:px-6">
      {/* Free vs Pro Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E4DFD3] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#1B1D1F]">免费基础版 vs Pro 批量买断版</h2>
            <p className="text-xs text-[#5B616A]">核心算价与单文件拼版永久免费；高频批量资料党一次买断终身使用</p>
          </div>
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#0D5E58] cursor-pointer"
          >
            <Crown className="h-3.5 w-3.5" />
            <span>查看 Pro 买断通道（低至 {COMMERCE_CONFIG.pricing.xianyuPrice}）</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFECE4] bg-[#FBFAF6] text-[#5B616A]">
                <th className="px-4 py-3 font-semibold sm:px-5">功能项</th>
                <th className="whitespace-nowrap px-3 py-3 text-center font-semibold sm:px-4">免费版 ¥0</th>
                <th className="whitespace-nowrap px-3 py-3 text-center font-semibold text-[#0F766E] sm:px-4">Pro 买断版</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {COMPARE_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-[#FBFAF6]">
                  <td className="px-4 py-2.5 text-[#1B1D1F] sm:px-5">{row.feature}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-center sm:px-4">
                    {row.free === true ? (
                      <Check className="mx-auto h-4 w-4 text-[#0F766E]" />
                    ) : row.free === false ? (
                      <Minus className="mx-auto h-4 w-4 text-[#C7C0B0]" />
                    ) : (
                      <span className="font-medium text-[#5B616A]">{row.free}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-center sm:px-4">
                    {row.pro === true ? (
                      <Check className="mx-auto h-4 w-4 text-[#0F766E]" />
                    ) : (
                      <span className="font-semibold text-[#0F766E]">{row.pro}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SEO FAQ */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#1B1D1F]">常见问题（FAQ）</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {FAQS.map((item) => (
            <article key={item.q} className="rounded-xl border border-[#E4DFD3] bg-white p-4">
              <h3 className="text-sm font-bold text-[#1B1D1F]">{item.q}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5B616A]">{item.a}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
