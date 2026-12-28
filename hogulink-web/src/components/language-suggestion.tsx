'use client';
import { useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Globe2 } from 'lucide-react';
import type { Locale } from '@hogulink/contracts';
import { localeMap } from '@/lib/i18n';
import { chooseLanguageLink, localePath } from '@/lib/locale-model';

const words = {
  ja: { text: 'このページは日本語でもご覧いただけます。', go: '日本語で見る', keep: 'このまま' },
  en: { text: 'This page is also available in English.', go: 'View in English', keep: 'Not now' },
  'zh-cn': { text: '本页有简体中文版。', go: '切换到中文', keep: '保持不变' },
} as const;

/**
 * Offered on a link that names another language. The page itself never switches on its own, so
 * shared links and search results open as promised. Rendered on the server: it cannot shift content.
 */
export function LanguageSuggestion({ preferred }: { preferred: Locale }) {
  const path = usePathname();
  const query = useSearchParams();
  const [closed, setClosed] = useState(false);
  if (closed || /^\/(ja|en|zh-cn)\/(admin|merchant|staff)(\/|$)/.test(path)) return null;
  const w = words[preferred];
  return (
    <aside className="language-suggestion" lang={localeMap[preferred].code} aria-label={w.go}>
      <Globe2 size={16} aria-hidden="true" />
      <p>{w.text}</p>
      <a
        href={localePath(path, preferred, query.toString())}
        onClick={(event) => chooseLanguageLink(event.currentTarget, preferred)}
      >
        {w.go}
      </a>
      <button type="button" onClick={() => setClosed(true)}>
        {w.keep}
      </button>
    </aside>
  );
}
