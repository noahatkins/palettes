type Props<T extends string> = {label: string; value: T; options: {value: T; label: string}[]; onChange: (value: T) => void};

export default function Tabs<T extends string>({label, value, options, onChange}: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`h-11 whitespace-nowrap px-3 text-sm font-medium sm:px-4 ${option.value === value ? "bg-ink text-page" : "hover:bg-well"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
