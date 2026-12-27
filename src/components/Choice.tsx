type Props<T> = { title: string; options: readonly T[]; value: T | readonly T[]; label: (value: T) => string; onChange: (value: T) => void };

/** Yan yana düğmelerden seçim. `value` liste ise birden çok düğme basılı kalabilir. */
export function Choice<T extends string | number | null>({ title, options, value, label, onChange }: Props<T>) {
  const isOn = (option: T) => (Array.isArray(value) ? value.includes(option) : option === value);
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((option) => (
          <button key={option} type="button" className={`tab px-4! ${isOn(option) ? "" : "bg-paper-under"}`} aria-pressed={isOn(option)} onClick={() => onChange(option)}>
            {label(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
