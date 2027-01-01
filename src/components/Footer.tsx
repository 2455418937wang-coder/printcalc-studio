import { ExternalLink, ShieldCheck } from 'lucide-react';
import { COMMERCE_CONFIG } from '../config/commerce';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[#E4DFD3] bg-[#FBF9F5]">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-xs text-[#5B616A] sm:grid-cols-3 sm:px-6">
        <div>
          <div className="font-bold text-[#1B1D1F]">
            {COMMERCE_CONFIG.brandName} · {COMMERCE_CONFIG.brandSubtitle}
          </div>
          <p className="mt-1.5 leading-relaxed">
            专为考研/考公刷题党、教师与线上打印店主打造的零上传隐私 PDF 工具：算价、黑白省墨预览、2合1/4合1 拼版一步到位。
          </p>
          <p className="mt-2 inline-flex items-center gap-1 font-medium text-[#0F766E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>所有文件 100% 在本地浏览器内存处理</span>
          </p>
        </div>

        <div>
          <div className="font-bold text-[#1B1D1F]">生态工具互导</div>
          <ul className="mt-2 space-y-1.5">
            <li>
              <a
                href={COMMERCE_CONFIG.mocardSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:underline"
              >
                <span>墨卡 MoCard · Markdown 图文卡片与知识轮播工坊</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
            <li>
              <a
                href={COMMERCE_CONFIG.ifdianCreatorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#1B1D1F] hover:underline"
              >
                <span>官方爱发电创作者主页（认证核验）</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          </ul>
        </div>

        <div>
          <div className="font-bold text-[#1B1D1F]">Pro 授权与打印协同</div>
          <ul className="mt-2 space-y-1.5">
            <li>
              <a
                href={COMMERCE_CONFIG.ifdianUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#1B1D1F] hover:underline"
              >
                <span>爱发电自动发卡（{COMMERCE_CONFIG.pricing.ifdianPrice} 永久买断）</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
            <li>
              <a
                href={COMMERCE_CONFIG.xianyuUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#1B1D1F] hover:underline"
              >
                <span>闲鱼担保直拍（{COMMERCE_CONFIG.pricing.xianyuPrice} 早鸟特惠）</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
            <li>协同参考：{COMMERCE_CONFIG.partnerPrintShop}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#EFECE4] py-4 text-center text-[11px] text-[#5B616A]">
        © 2027 PrintCalc × MoCard 独立工具生态 · Zero Backend · Client-Side Only
      </div>
    </footer>
  );
}
