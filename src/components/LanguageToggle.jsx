import { useLang } from '../i18n/LanguageProvider.jsx';

// Two-option segmented control. Text labels instead of flags: a flag names a
// country, not a language, and Arabic and English are both spoken far beyond
// any one of them. Each option is labelled in its own language.
const OPTIONS = [
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'ع' },
];

export default function LanguageToggle({ className = '' }) {
  const { lang, setLang, t } = useLang();

  return (
    <div role="group" aria-label={t('lang.switch')} className={`segmented ${className}`}>
      {OPTIONS.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          lang={code}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          aria-label={t(`lang.${code}`)}
          className="min-w-11"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
