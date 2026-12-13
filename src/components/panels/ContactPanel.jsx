import { EnvelopeSimple, GithubLogo, InstagramLogo, WhatsappLogo } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { closePanel, takeOpener } from '../../hooks/useHashRoute.js';
import { useCairoTime } from '../../hooks/useCairoTime.js';
import { config, whatsappUrl } from '../../data/Config.js';
import { avatarSrc } from '../../data/SceneGeometry.js';
import GlassPanel, { CloseButton } from './GlassPanel.jsx';

const phoneObject = () => takeOpener() ?? document.querySelector('.scene-hit[data-obj="phone"]');

// Phone -> Contact: a centred glass card (a bottom sheet on phones). Every
// channel comes from Config.js; an empty value hides its pill, and an empty
// WhatsApp number shows the "not available yet" state instead.
export default function ContactPanel({ open }) {
  const { t, lang } = useLang();
  const time = useCairoTime(lang, open);
  const whatsapp = whatsappUrl();

  const pills = [
    config.email && {
      key: 'email',
      href: `mailto:${config.email}`,
      label: t('contact.email'),
      Icon: EnvelopeSimple,
    },
    config.instagram && {
      key: 'instagram',
      href: `https://instagram.com/${config.instagram}`,
      label: t('contact.instagram'),
      Icon: InstagramLogo,
      external: true,
    },
    config.github && {
      key: 'github',
      href: `https://github.com/${config.github}`,
      label: t('contact.github'),
      Icon: GithubLogo,
      external: true,
    },
  ].filter(Boolean);

  return (
    <GlassPanel
      open={open}
      onClose={closePanel}
      returnFocus={phoneObject}
      labelledBy="contact-title"
      cardClassName="contact-card"
    >
      <CloseButton onClick={closePanel} className="absolute end-4 top-4" />

      <div className="contact-avatar">
        <img src={avatarSrc} width="192" height="192" alt={t('contact.avatar')} decoding="async" />
      </div>

      <h2
        id="contact-title"
        className="mt-6 text-balance font-display text-[clamp(2rem,5vw,2.6rem)] font-semibold leading-[1.05] tracking-display text-ink"
      >
        {t('contact.panel.title')}
      </h2>
      <p className="mt-3 max-w-[34ch] text-pretty text-[1.0625rem] leading-relaxed text-muted">
        {t('contact.panel.lead')}
      </p>

      <ul className="mt-7 flex flex-wrap gap-2.5">
        <li className="w-full">
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary w-full">
              <WhatsappLogo size={19} weight="fill" aria-hidden="true" />
              {t('contact.whatsapp')}
            </a>
          ) : (
            <span aria-disabled="true" className="btn btn-ghost w-full cursor-not-allowed opacity-60">
              <WhatsappLogo size={19} aria-hidden="true" />
              {t('contact.whatsappOff')}
            </span>
          )}
        </li>
        {pills.map(({ key, href, label, Icon, external }) => (
          <li key={key}>
            <a
              href={href}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="glass-pill"
            >
              <Icon size={17} aria-hidden="true" />
              {label}
            </a>
          </li>
        ))}
      </ul>

      {config.email ? (
        <p className="mt-6 text-sm text-muted">
          <bdi dir="ltr" className="select-all font-mono text-[0.9rem] text-ink">
            {config.email}
          </bdi>
        </p>
      ) : null}

      <p className="mt-5 flex items-center gap-2.5 border-t border-[var(--glass-border)] pt-5 text-sm text-muted">
        <span className="live-dot" aria-hidden="true" />
        <span>
          {t('contact.status')}
          {time.text ? (
            <>
              <span aria-hidden="true" className="px-1.5">
                ·
              </span>
              <time dateTime={time.iso} dir="auto" className="tabular-nums text-ink">
                {time.text}
              </time>
            </>
          ) : null}
        </span>
      </p>
    </GlassPanel>
  );
}
