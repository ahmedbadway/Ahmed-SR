import { useRef } from 'react';
import { ArrowUpRight, GithubLogo, InstagramLogo, List, WhatsappLogo } from '@phosphor-icons/react';
import { useLang } from '../../i18n/LanguageProvider.jsx';
import { PANEL_ROUTES, setOpener } from '../../hooks/useHashRoute.js';
import { config, whatsappUrl } from '../../data/Config.js';
import GlassPanel, { CloseButton } from './GlassPanel.jsx';
import Logo from '../Logo.jsx';
import LanguageToggle from '../LanguageToggle.jsx';

const LINKS = [
  { route: '/', key: 'menu.home' },
  { route: '/work', key: 'nav.work' },
  { route: '/about', key: 'nav.about' },
  { route: '/contact', key: 'nav.contact' },
  { route: '/build', key: 'nav.build', accent: true },
];

// The glass menu button, the language switch beside it (always in view:
// Ahmed, 2026-12-24) and the menu's panel. The buttons sit in the top-left sky
// in both languages: the scene is never mirrored, and the top-right sky
// belongs to the title.
export default function MenuPanel({ route, open, onOpenChange }) {
  const { t } = useLang();
  const buttonRef = useRef(null);
  const close = () => onOpenChange(false);
  const year = new Date().getFullYear();

  const whatsapp = whatsappUrl();
  // An empty value in Config.js hides its icon.
  const socials = [
    config.instagram && {
      key: 'instagram',
      href: `https://instagram.com/${config.instagram}`,
      label: t('contact.instagram'),
      Icon: InstagramLogo,
    },
    config.github && {
      key: 'github',
      href: `https://github.com/${config.github}`,
      label: t('contact.github'),
      Icon: GithubLogo,
    },
    whatsapp && { key: 'whatsapp', href: whatsapp, label: t('contact.whatsapp'), Icon: WhatsappLogo },
  ].filter(Boolean);

  const choose = (target) => {
    // A panel opened from the menu hands focus back to the menu button.
    if (PANEL_ROUTES.includes(target)) setOpener(buttonRef.current);
    close();
  };

  return (
    <>
      <header className="site-header">
        <button
          ref={buttonRef}
          type="button"
          className="menu-button glass-button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={t('menu.open')}
          onClick={() => onOpenChange(true)}
        >
          <Logo withWordmark={false} />
          <List size={20} weight="bold" aria-hidden="true" />
        </button>
        <LanguageToggle />
      </header>

      <GlassPanel
        id="site-menu"
        open={open}
        onClose={close}
        returnFocus={() => buttonRef.current}
        label={t('menu.title')}
        variant="menu"
        cardClassName="menu-card"
      >
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <CloseButton onClick={close} label={t('menu.close')} />
        </div>

        <nav aria-label={t('menu.title')} className="mt-5">
          <ul>
            {LINKS.map((link) => (
              <li key={link.route}>
                <a
                  href={`#${link.route}`}
                  aria-current={route === link.route ? 'page' : undefined}
                  onClick={() => choose(link.route)}
                  className={`menu-link ${link.accent ? 'text-gold' : ''}`}
                >
                  {t(link.key)}
                  {link.accent ? (
                    <ArrowUpRight size={18} weight="bold" aria-hidden="true" className="rtl:-scale-x-100" />
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--glass-border)] pt-5">
          {socials.length ? (
            <ul className="flex items-center gap-2">
              {socials.map(({ key, href, label, Icon }) => (
                <li key={key}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="glass-button grid h-11 w-11 place-items-center rounded-full"
                  >
                    <Icon size={19} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <p className="mt-5 text-xs text-faint">
          {/* The build-time year can differ from the visitor's clock. */}
          <span suppressHydrationWarning>{t('footer.rights').replace('{year}', year)}</span>
          <span aria-hidden="true" className="px-2">
            /
          </span>
          {t('footer.place')}
        </p>
      </GlassPanel>
    </>
  );
}
