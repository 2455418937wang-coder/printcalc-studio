import { useState } from 'react';
import { CheckCircle2, Crown, ExternalLink, KeyRound, ShieldCheck, X } from 'lucide-react';
import { COMMERCE_CONFIG } from '../config/commerce';
import type { LicenseVerificationResult } from '../lib/license';

interface UpgradeModalProps {
  open: boolean;
  isPro: boolean;
  licenseInfo: LicenseVerificationResult | null;
  onClose: () => void;
  onActivateKey: (rawKey: string) => Promise<LicenseVerificationResult>;
  onClearLicense: () => void;
}

export function UpgradeModal({
  open,
  isPro,
  licenseInfo,
  onClose,
  onActivateKey,
  onClearLicense,
}: UpgradeModalProps) {
  const [inputKey, setInputKey] = useState('');
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  if (!open) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setMessage(null);
    const res = await onActivateKey(inputKey);
    setChecking(false);

    if (res.valid) {
      setMessage({
        type: 'success',
        text: `激活成功！编号 ${res.serial ?? ''}（${
          res.edition === 'mocard-ecosystem' ? '墨卡生态通用卡密' : 'PrintCalc 专属卡密'
        }）已永久解锁 Pro 功能。`,
      });
      setInputKey('');
    } else if (res.reason === 'empty') {
      setMessage({ type: 'error', text: '请先粘贴您的 Pro 激活卡密' });
    } else if (res.reason === 'signature') {
      setMessage({ type: 'error', text: '卡密签名校验未通过，请确认未漏复制字符' });
    } else {
      setMessage({
        type: 'error',
        text: '卡密格式不正确，支持 PRINTCALC-PRO-... 或 MOCARD-PRO-... 开头卡密',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1D1F]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E4DFD3] bg-[#FBF9F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E4DFD3] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 id="upgrade-modal-title" className="text-base font-bold text-[#1B1D1F]">
                {isPro ? 'PrintCalc Pro 已永久激活' : '升级 PrintCalc Pro · 批量省纸拼版版'}
              </h2>
              <p className="text-xs text-[#5B616A]">一次买断 · 离线密码学验签 · 一卡同时解锁墨卡 MoCard Pro</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5B616A] transition hover:bg-[#F6F4EE] hover:text-[#1B1D1F] cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          {/* Already active */}
          {isPro && licenseInfo?.valid ? (
            <div className="rounded-xl border border-[#CBE4DF] bg-[#E6F4F2] p-4">
              <div className="flex items-center gap-2 font-bold text-[#0F766E]">
                <CheckCircle2 className="h-4 w-4" />
                <span>当前设备已解锁全部 Pro 权益</span>
              </div>
              <p className="mt-1 text-[#1B1D1F]">
                序列号：<strong className="tabular-nums">{licenseInfo.serial}</strong> ｜ 批次：{licenseInfo.batch} ｜ 类型：
                {licenseInfo.edition === 'mocard-ecosystem' ? 'MoCard 生态通用卡密' : 'PrintCalc 专属卡密'}
              </p>
              <button
                type="button"
                onClick={onClearLicense}
                className="mt-3 rounded-lg border border-[#CBE4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#5B616A] hover:text-red-600 cursor-pointer"
              >
                退出当前卡密
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[#E4DFD3] bg-white p-3.5">
                <p className="mb-2 font-bold text-[#1B1D1F]">Pro 买断解锁权益：</p>
                <ul className="grid gap-1.5 text-[#5B616A] sm:grid-cols-2">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    <span>无限页数超大资料拼版导出</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    <span>多文件批量合并 / 打包 ZIP</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    <span>黑白去灰底省墨像素烘焙 PDF</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    <span>双面装订线镜像留白 & 无角标</span>
                  </li>
                </ul>
              </div>

              {/* Dual Checkout Links */}
              <div className="grid gap-3 sm:grid-cols-2">
                <a
                  href={COMMERCE_CONFIG.ifdianUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border-2 border-[#0F766E] bg-white p-3.5 transition hover:bg-[#E6F4F2]/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-[#E6F4F2] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                        自动发卡
                      </span>
                      <span className="text-[11px] text-[#5B616A] line-through">
                        {COMMERCE_CONFIG.pricing.originalPrice}
                      </span>
                    </div>
                    <div className="mt-2 text-lg font-extrabold text-[#1B1D1F] tabular-nums">
                      {COMMERCE_CONFIG.pricing.ifdianPrice}
                      <span className="ml-1 text-xs font-normal text-[#5B616A]">爱发电买断</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5B616A]">微信 / 支付宝付款，即时获取通用卡密</p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 font-bold text-[#0F766E] group-hover:underline">
                    <span>前往爱发电获取</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </div>
                </a>

                <a
                  href={COMMERCE_CONFIG.xianyuUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border-2 border-[#D9B97E] bg-[#FFFDF7] p-3.5 transition hover:bg-[#FEF3C7]/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                        早鸟特惠
                      </span>
                      <span className="text-[11px] text-[#5B616A]">省 ¥5</span>
                    </div>
                    <div className="mt-2 text-lg font-extrabold text-[#1B1D1F] tabular-nums">
                      {COMMERCE_CONFIG.pricing.xianyuPrice}
                      <span className="ml-1 text-xs font-normal text-[#5B616A]">闲鱼直拍</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#5B616A]">平台担保交易，一卡解锁双端 Pro</p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 font-bold text-[#B45309] group-hover:underline">
                    <span>前往闲鱼直拍</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </div>
                </a>
              </div>
            </>
          )}

          {/* Offline Key Activation Form */}
          <form onSubmit={(e) => void handleActivate(e)} className="rounded-xl border border-[#E4DFD3] bg-white p-3.5">
            <label className="mb-1.5 flex items-center gap-1.5 font-bold text-[#1B1D1F]">
              <KeyRound className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>已有卡密？在此离线激活</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="粘贴 PRINTCALC-PRO-... 或 MOCARD-PRO-..."
                className="flex-1 rounded-lg border border-[#D8D2C4] bg-[#FBFAF6] px-3 py-2 font-mono text-xs text-[#1B1D1F] outline-none focus:border-[#0F766E]"
              />
              <button
                type="submit"
                disabled={checking}
                className="shrink-0 rounded-lg bg-[#1B1D1F] px-4 py-2 font-bold text-white transition hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
              >
                {checking ? '校验中...' : '立即激活'}
              </button>
            </div>
            {message && (
              <p
                className={`mt-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                  message.type === 'success'
                    ? 'bg-[#E6F4F2] text-[#0F766E]'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {message.text}
              </p>
            )}
            <p className="mt-2 flex items-center gap-1 text-[11px] text-[#5B616A]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>采用浏览器 WebCrypto ECDSA P-256 离线签名校验，卡密仅保存在当前浏览器 localStorage。</span>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
