import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { buildStandaloneHtml, downloadStandaloneHtml } from '../utils/standaloneHtml';

export function HtmlExportPanel() {
  const [copied, setCopied] = useState(false);
  const htmlCode = useMemo(() => buildStandaloneHtml(), []);
  const sizeKb = useMemo(() => (new Blob([htmlCode]).size / 1024).toFixed(1), [htmlCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(htmlCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback selection copy
      const textarea = document.createElement('textarea');
      textarea.value = htmlCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      aria-label="সম্পূর্ণ HTML ফাইল ও নির্দেশনা"
      className="flex flex-col gap-6 rounded-3xl border border-white/[0.08] bg-[#151921] p-5 sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold text-[#eef1f6] sm:text-2xl">
            একক HTML ফাইল — বাইরের কোনো environment লাগবে না
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9aa3b2]">
            নিচের পুরো কোডটি একটিমাত্র <span className="font-mono text-[#eef1f6]">phone-mouse-tv.html</span> ফাইলে
            HTML, CSS ও JavaScript সহ রাখা হয়েছে। ফাইলটি ডাউনলোড করে ফোনে বা কম্পিউটারে সরাসরি Chrome/Edge ব্রাউজারে খুললেই কাজ করবে।
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#1c212b] px-4 text-sm font-medium text-[#eef1f6] transition-colors hover:bg-[#232936] focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                <span className="whitespace-nowrap">কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span className="whitespace-nowrap">কোড কপি</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={downloadStandaloneHtml}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563eb] focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
          >
            <Download className="h-4 w-4" />
            <span className="whitespace-nowrap">HTML ডাউনলোড</span>
          </button>
        </div>
      </div>

      {/* Honest technical reality & usage steps */}
      <div className="grid gap-6 md:grid-cols-3">
        <div>
          <h3 className="text-sm font-semibold text-[#eef1f6]">
            01. সরাসরি ব্যবহার
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#9aa3b2]">
            ডাউনলোড করা ফাইলটি কোনো সার্ভার বা npm ছাড়াই অফলাইনে চলে। একই ব্রাউজারে দুটি ট্যাবে খুলে একটায় মাউস ও অন্যটায় টিভি স্ক্রিন রেখে লাইভ টেস্ট করা যায়।
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#eef1f6]">
            02. Bluetooth সংযোগের সীমাবদ্ধতা
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#9aa3b2]">
            ব্রাউজার নিরাপত্তার কারণে সাধারণ HTML পেজ নিজে সরাসরি হার্ডওয়্যার Bluetooth HID মাউস হিসেবে টিভিতে পেয়ার হতে পারে না। তবে Chrome/Edge থেকে compatible BLE রিসিভারে (যেমন ESP32 বা BLE ব্রিজ) বাস্তব ৪-বাইট মাউস প্যাকেট পাঠাতে পারে।
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#eef1f6]">
            03. HTTPS প্রয়োজন
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#9aa3b2]">
            Web Bluetooth ও ফোনের জাইরোস্কোপ (এয়ার মাউস) ফিচার কাজ করতে HTTPS অথবা localhost থেকে পেজটি ওপেন করা ভালো। Android Chrome সবচেয়ে ভালো সাপোর্ট দেয়।
          </p>
        </div>
      </div>

      {/* Source code viewer */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-[#9aa3b2]">
          <span className="font-mono text-[#cfd6e2]">phone-mouse-tv.html</span>
          <span className="font-mono tabular-nums">{sizeKb} KB · Pure HTML/CSS/JS</span>
        </div>

        <pre className="max-h-[420px] overflow-auto rounded-2xl border border-white/[0.08] bg-[#0b0e13] p-4 font-mono text-[12px] leading-relaxed text-[#cbd5e1]">
          <code>{htmlCode}</code>
        </pre>
      </div>
    </section>
  );
}
