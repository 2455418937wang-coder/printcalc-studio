import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import type { UploadedPdfItem } from '../types/print';

interface DropZoneQueueProps {
  items: UploadedPdfItem[];
  activeId: string | null;
  loading: boolean;
  error: string | null;
  isPro: boolean;
  onFilesSelected: (files: FileList | File[]) => void;
  onLoadSample: () => void;
  onSelectActive: (id: string) => void;
  onMoveItem: (index: number, direction: -1 | 1) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function DropZoneQueue({
  items,
  activeId,
  loading,
  error,
  isPro,
  onFilesSelected,
  onLoadSample,
  onSelectActive,
  onMoveItem,
  onRemoveItem,
  onClearAll,
}: DropZoneQueueProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const totalPages = items.reduce((sum, item) => sum + item.pageCount, 0);

  return (
    <section className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#1B1D1F]">1. 本地导入 PDF（支持多文件自动统计总页数）</h2>
          <p className="text-xs text-[#5B616A]">
            拖拽或选择 PDF 文件，断网可用，文件绝不上传至任何服务器
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBE4DF] bg-[#E6F4F2] px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] transition hover:bg-[#D4ECE8] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>加载 8 页示例讲义</span>
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-[#E4DFD3] px-2.5 py-1.5 text-xs text-[#5B616A] transition hover:bg-[#F6F4EE] hover:text-[#1B1D1F] cursor-pointer"
            >
              清空列表
            </button>
          )}
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) {
            onFilesSelected(e.dataTransfer.files);
          }
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-center transition cursor-pointer ${
          items.length > 0 ? 'py-3.5' : 'py-6'
        } ${
          dragOver
            ? 'border-[#0F766E] bg-[#E6F4F2]/70'
            : 'border-[#D8D2C4] bg-[#FBFAF6] hover:border-[#0F766E]/60 hover:bg-[#F2F7F6]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              onFilesSelected(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <UploadCloud className={`mb-2 h-7 w-7 ${dragOver ? 'text-[#0F766E]' : 'text-[#5B616A]'}`} />
        <p className="text-sm font-semibold text-[#1B1D1F]">
          {loading ? '正在本地解析 PDF 页数...' : '点击选择或拖拽 PDF 文件到此处'}
        </p>
        <p className="mt-1 text-xs text-[#5B616A]">
          免费版支持无限页数算价 + 单文件 40 页内导出拼版；Pro 支持多文件批量合并拼版导出
        </p>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5B616A]">
            <span>
              队列共 <strong className="text-[#1B1D1F] tabular-nums">{items.length}</strong> 个文件，合计{' '}
              <strong className="text-[#0F766E] tabular-nums">{totalPages}</strong> 页
            </span>
            {items.length > 1 && !isPro && (
              <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
                多文件合并导出需 Pro
              </span>
            )}
          </div>

          <ul className="divide-y divide-[#EFECE4] rounded-xl border border-[#E4DFD3] bg-[#FBFAF6]">
            {items.map((item, idx) => {
              const selected = item.id === activeId;
              return (
                <li
                  key={item.id}
                  onClick={() => onSelectActive(item.id)}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 text-xs transition cursor-pointer ${
                    selected ? 'bg-[#E6F4F2]/70' : 'hover:bg-white'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        selected ? 'bg-[#0F766E] text-white' : 'bg-[#EFECE4] text-[#5B616A]'
                      }`}
                    >
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-[#1B1D1F]">{item.name}</span>
                        {item.isSample && (
                          <span className="shrink-0 rounded bg-[#E6F4F2] px-1.5 py-0.5 text-[10px] font-medium text-[#0F766E]">
                            示例
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5B616A] tabular-nums">
                        {item.pageCount} 页 · {formatBytes(item.size)}
                        {selected ? ' · 当前预览中' : ''}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveItem(idx, -1)}
                      className="rounded p-1 text-[#5B616A] hover:bg-white hover:text-[#1B1D1F] disabled:opacity-30 cursor-pointer"
                      aria-label="上移"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => onMoveItem(idx, 1)}
                      className="rounded p-1 text-[#5B616A] hover:bg-white hover:text-[#1B1D1F] disabled:opacity-30 cursor-pointer"
                      aria-label="下移"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="rounded p-1 text-[#5B616A] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      aria-label="移除"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
