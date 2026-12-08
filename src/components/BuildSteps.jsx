import { Check, PencilSimple } from '@phosphor-icons/react';
import { PROJECT_TYPES, VIBES, PALETTES, SIZES, TIMELINES, EXTRAS } from '../data/BuildOptions.js';

// The five step bodies of Build Your Design. Each is a plain set of controls;
// state, headings and navigation live in BuildYourDesign.jsx.

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-[color,background-color,border-color,transform] duration-200 ease-out active:scale-95 ${
        active
          ? 'border-gold bg-gold-wash text-gold'
          : 'border-line text-muted can-hover:hover:border-gold-line can-hover:hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

function ChoiceCard({ active, onClick, Icon, title, meta, hint, check = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group relative flex w-full items-start gap-3.5 rounded-card border p-4 text-start transition-[background-color,border-color,transform] duration-200 ease-out active:scale-[0.98] ${
        active ? 'border-gold bg-gold-wash' : 'border-line bg-surface can-hover:hover:border-gold-line'
      }`}
    >
      {Icon ? (
        <Icon size={22} weight={active ? 'fill' : 'regular'} className={`mt-0.5 shrink-0 ${active ? 'text-gold' : 'text-muted'}`} />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className={`font-semibold ${active ? 'text-gold' : 'text-ink'}`}>{title}</span>
          {meta ? <span className="text-sm text-faint">{meta}</span> : null}
        </span>
        {hint ? <span className="mt-1 block text-sm leading-snug text-muted">{hint}</span> : null}
      </span>
      {check ? (
        <span
          aria-hidden="true"
          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors duration-200 ${
            active ? 'border-gold bg-gold text-bg' : 'border-line-strong'
          }`}
        >
          {active ? <Check size={13} weight="bold" /> : null}
        </span>
      ) : null}
    </button>
  );
}

function SubLabel({ children, id }) {
  return (
    <p id={id} className="text-sm font-medium text-faint">
      {children}
    </p>
  );
}

export function TypeStep({ t, type, onPick }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {PROJECT_TYPES.map(({ id, key, Icon }) => (
        <ChoiceCard key={id} Icon={Icon} active={type === id} onClick={() => onPick(id)} title={t(key)} />
      ))}
    </div>
  );
}

export function LookStep({ t, vibe, setVibe, paletteId, setPaletteId }) {
  const current = PALETTES.find((p) => p.id === paletteId);
  return (
    <div className="flex flex-col gap-8">
      <div role="group" aria-labelledby="build-vibe" className="flex flex-col gap-3">
        <SubLabel id="build-vibe">{t('build.vibeLabel')}</SubLabel>
        <div className="flex flex-wrap gap-2.5">
          {VIBES.map(({ id, key }) => (
            <Chip key={id} active={vibe === id} onClick={() => setVibe(id)}>
              {t(key)}
            </Chip>
          ))}
        </div>
      </div>

      <div role="group" aria-labelledby="build-colors" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <SubLabel id="build-colors">{t('build.colorsLabel')}</SubLabel>
          {current ? <span className="text-sm text-gold">{t(current.key)}</span> : null}
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {PALETTES.map((p) => {
            const active = paletteId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPaletteId(p.id)}
                aria-pressed={active}
                aria-label={t(p.key)}
                className={`rounded-field border p-1.5 transition-[border-color,transform] duration-200 ease-out active:scale-95 ${
                  active ? 'border-gold' : 'border-line can-hover:hover:border-gold-line'
                }`}
              >
                <span className="flex h-10 overflow-hidden rounded-lg">
                  {p.swatches.map((c, i) => (
                    <span key={i} className="flex-1" style={{ background: c }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SizeStep({ t, size, setSize, timeline, setTimeline }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-3 sm:grid-cols-3">
        {SIZES.map(({ id, key }) => (
          <ChoiceCard
            key={id}
            active={size === id}
            onClick={() => setSize(id)}
            title={t(key)}
            meta={t(`${key}.range`)}
            hint={t(`${key}.hint`)}
          />
        ))}
      </div>
      <div role="group" aria-labelledby="build-timing" className="flex flex-col gap-3">
        <SubLabel id="build-timing">{t('build.timingLabel')}</SubLabel>
        <div className="flex flex-wrap gap-2.5">
          {TIMELINES.map(({ id, key }) => (
            <Chip key={id} active={timeline === id} onClick={() => setTimeline(id)}>
              {t(key)}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ExtrasStep({ t, extras, toggleExtra }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {EXTRAS.map(({ id, key }) => (
          <ChoiceCard
            key={id}
            check
            active={extras.includes(id)}
            onClick={() => toggleExtra(id)}
            title={t(key)}
            hint={t(`${key}.hint`)}
          />
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-faint">
        <Check size={15} weight="bold" className="text-gold" />
        <span className="text-muted">{t('build.included')}:</span>
        <span>{t('build.includedList')}</span>
      </p>
    </div>
  );
}

export function ReviewStep({ t, name, setName, note, setNote, rows, onEdit, children }) {
  const field =
    'rounded-field border border-line bg-surface px-4 py-3 text-base text-ink placeholder:text-faint transition-colors focus:border-gold focus:outline-none';
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-muted">{t('build.nameLabel')}</span>
          <input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-sm text-muted">
            {t('build.noteLabel')} <span className="text-faint">({t('build.optional')})</span>
          </span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('build.notePlaceholder')}
            className={field}
          />
        </label>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm text-faint">{t('build.reviewHint')}</p>
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line">
          {rows.map(({ label, value, step }) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => onEdit(step)}
                className="group flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors duration-200 can-hover:hover:bg-surface"
              >
                <span className="w-24 shrink-0 text-sm text-faint">{label}</span>
                <span className="min-w-0 flex-1 text-sm font-medium text-ink">{value}</span>
                <PencilSimple size={16} className="shrink-0 text-faint transition-colors can-hover:group-hover:text-gold" />
                <span className="sr-only">{t('build.edit')}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {children}
    </div>
  );
}
