// A text box with its own suggestion list in the site's style; each suggestion can be removed from the list.
import { useId, useState, type KeyboardEvent } from 'react';
import styles from './ComboBox.module.css';

export interface ComboBoxProps {
  value: string;
  options: string[];
  label: string;
  placeholder?: string;
  onChange(value: string): void;
  /** Called with a chosen suggestion, or with the typed text when Enter is pressed on no suggestion. */
  onSubmit(value: string): void;
  onRemoveOption?(option: string): void;
  removeLabel?(option: string): string;
}

/** Suggestions that contain the typed text, keeping the given order. */
function matching(options: string[], typed: string): string[] {
  const needle = typed.trim().toLocaleLowerCase();
  return needle ? options.filter((option) => option.toLocaleLowerCase().includes(needle)) : options;
}

export function ComboBox({ value, options, label, placeholder, onChange, onSubmit, onRemoveOption, removeLabel }: ComboBoxProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const shown = matching(options, value);
  const expanded = open && shown.length > 0;
  const active = expanded ? shown[activeIndex] : undefined;

  const choose = (option: string) => {
    setActiveIndex(-1);
    onSubmit(option);
  };
  const moveActive = (step: number) => {
    setOpen(true);
    setActiveIndex((current) => (shown.length ? (current + step + shown.length) % shown.length : -1));
  };
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); moveActive(1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); moveActive(-1); }
    else if (event.key === 'Escape' && expanded) { event.preventDefault(); event.stopPropagation(); setOpen(false); }
    else if (event.key === 'Enter') { event.preventDefault(); choose(active ?? value); }
  };

  return (
    <div className={styles.box}>
      <input
        type="text"
        role="combobox"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        onChange={(event) => { onChange(event.target.value); setOpen(true); setActiveIndex(-1); }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => { setOpen(false); setActiveIndex(-1); }}
        onKeyDown={handleKey}
      />
      <ul id={listId} role="listbox" aria-label={`${label} suggestions`} className={styles.list} hidden={!expanded} onMouseDown={(event) => event.preventDefault()}>
        {shown.map((option, index) => (
          <li
            key={option}
            id={`${listId}-${index}`}
            role="option"
            aria-label={option}
            aria-selected={index === activeIndex}
            className={[styles.option, index === activeIndex ? styles.active : ''].join(' ')}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => choose(option)}
          >
            <span className={styles.text}>{option}</span>
            {onRemoveOption && (
              <button
                type="button"
                tabIndex={-1}
                className={styles.remove}
                aria-label={removeLabel?.(option) ?? `Remove ${option}`}
                title={removeLabel?.(option) ?? `Remove ${option}`}
                onClick={(event) => { event.stopPropagation(); onRemoveOption(option); }}
              >×</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
