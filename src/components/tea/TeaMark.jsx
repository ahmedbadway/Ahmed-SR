import { OPTIONS } from '../../data/TeaOptions.js';

// The small picture on an answer: the website type's icon, the size's sugar
// cubes, or the style's two colours. The same mark is on the bubble and on
// its picked circle. Decorative: the label beside it says the same.
export default function TeaMark({ question, id, size }) {
  const option = OPTIONS[question].find((o) => o.id === id);
  if (!option) return null;

  if (question === 'type') {
    const { Icon } = option;
    return <Icon className="tea-mark" size={size} aria-hidden="true" />;
  }

  if (question === 'size') {
    return (
      <span className="tea-mark tea-cubes" aria-hidden="true">
        {Array.from({ length: option.cubes }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    );
  }

  const [main, accent] = option.colors;
  return (
    <span
      className="tea-mark tea-duo"
      aria-hidden="true"
      style={{ width: size, height: size, '--duo-a': main, '--duo-b': accent }}
    />
  );
}
