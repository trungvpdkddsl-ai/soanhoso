import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LAND_TEMPLATES } from '../data/templates';
import type { LandTemplate } from '../types/land';

interface TemplatesViewProps {
  onUseTemplate: (template: LandTemplate) => void;
}

const CATEGORIES = [
  'Tất cả',
  'Đăng ký đất đai',
  'Biến động & Tách thửa',
  'Thẩm định & Tờ trình',
  'Thực địa & Công văn',
] as const;

export const TemplatesView: React.FC<TemplatesViewProps> = ({ onUseTemplate }) => {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('Tất cả');

  const filtered =
    selectedCategory === 'Tất cả'
      ? LAND_TEMPLATES
      : LAND_TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 space-y-6">
      <div className="border-b border-[#E2E5E9] pb-5 space-y-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-[#16202A]">
            Kho mẫu văn bản đất đai chuẩn
          </h1>
          <p className="mt-1 text-[14px] text-[#4A5866] max-w-2xl">
            Các biểu mẫu thông dụng cập nhật theo Nghị định 101/2024/NĐ-CP và thể thức hành chính
            Nghị định 30/2020/NĐ-CP. Có thể kết hợp trực tiếp với thông tin đã bóc tách từ file
            .doc/.docx của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEFF2] rounded-md w-fit">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 text-[12.5px] font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === category
                  ? 'bg-white text-[#16202A] shadow-sm'
                  : 'text-[#52606D] hover:text-[#16202A]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((template) => (
          <article
            key={template.id}
            className="flex flex-col justify-between rounded-md border border-[#E2E5E9] bg-white p-5 hover:border-[#B9C2CC] transition-colors"
          >
            <div>
              <div className="flex items-center gap-2 text-[12px] text-[#5B6876] mb-2">
                <span className="font-mono font-medium text-[#1B4D3E]">{template.code}</span>
                <span aria-hidden="true">·</span>
                <span>{template.legalReference}</span>
              </div>
              <h2 className="text-[15.5px] font-semibold leading-[1.38] text-[#16202A]">
                {template.name}
              </h2>
              <p className="mt-2 text-[13px] leading-[1.55] text-[#4A5866]">
                {template.description}
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-[#EEF0F2] flex items-center justify-between">
              <span className="text-[12px] text-[#687584]">{template.category}</span>
              <button
                type="button"
                onClick={() => onUseTemplate(template)}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1B4D3E] hover:text-[#143A2F] cursor-pointer whitespace-nowrap"
              >
                Dùng mẫu này
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
