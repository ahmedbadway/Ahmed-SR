import { ArrowLeft } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel } from '../../hooks/useHashRoute.js';
import { sceneLayer } from '../../data/SceneGeometry.js';

const PICTURE = { backgroundImage: `url("${sceneLayer('hero-scene').src}")` };

// The way back from Work, About and the tea (Ahmed's pick, 2026-12-24): a
// small gold-framed view of the rooftop you return to, with the words beside
// it. Where there is no room for the words, an arrow sits on the picture.
export default function RoofBack({ className = '' }) {
  const { t } = useLang();
  return (
    <button type="button" onClick={closePanel} className={`roof-back ${className}`}>
      <span className="roof-back-view" aria-hidden="true">
        <span style={PICTURE} />
        <ArrowLeft size={20} weight="bold" className="rtl:-scale-x-100" />
      </span>
      <span className="roof-back-label">{t('panel.back')}</span>
    </button>
  );
}
