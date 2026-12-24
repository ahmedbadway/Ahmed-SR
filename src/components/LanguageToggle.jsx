import { useLang } from '../i18n/LanguageProvider.jsx';

// One tap to the other language, named in its own script. Text instead of a
// flag: a flag names a country, and Arabic and English are both spoken far
// beyond any one of them.
export default function LanguageToggle() {
  const { lang, setLang, t } = useLang();
  const other = lang === 'ar' ? 'en' : 'ar';

  return (
    <button type="button" lang={other} className="lang-button glass-button" onClick={() => setLang(other)}>
      {t(`lang.${other}`)}
    </button>
  );
}
