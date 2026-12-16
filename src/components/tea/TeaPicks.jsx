import { QUESTIONS } from '../../data/TeaOptions.js';
import TeaMark from './TeaMark.jsx';

// The answers so far, as small glass circles beside the glass: a column on
// the side the reading starts from on wide screens, a row under the glass on
// tall ones. Each circle asks its question again, so any answer can change
// without starting over; tapping the circle being changed puts the question
// away. While the glass is still busy with the last answer they wait
// (aria-disabled, so focus is never lost). A circle arrives once its bubble
// has reached the glass, and a changed answer once its bubble has flown back
// into the circle (the keyed mark and label replay their entrance).
export default function TeaPicks({ picks, labels, layout, editing, busy, onEdit, t }) {
  return (
    <ul className="tea-picks" style={{ '--pick': `${layout.pick}px` }}>
      {QUESTIONS.map((question, i) => {
        const id = picks[question];
        if (!id) return null;
        const { x, y } = layout.picks[i];
        return (
          <li key={question} className="tea-pick" style={{ left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px` }}>
            <button
              type="button"
              className="tea-pick-button"
              aria-label={t(`tea.edit.${question}`).replace('{value}', labels[question])}
              aria-expanded={editing === question}
              aria-disabled={busy ? 'true' : undefined}
              onClick={() => {
                if (!busy) onEdit(question);
              }}
            >
              <span key={id} className="tea-pick-mark">
                <TeaMark question={question} id={id} size={Math.round(layout.pick * 0.44)} />
              </span>
            </button>
            <span key={id} className="tea-pick-label" aria-hidden="true">
              {labels[question]}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
