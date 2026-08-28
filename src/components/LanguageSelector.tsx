import { ENABLED_LANGUAGES, getLanguage } from "@/lib/languages";

export function LanguageSelector({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (code: string) => void;
  options?: string[];
  label: string;
}) {
  const list = (options ?? ENABLED_LANGUAGES.map((l) => l.code)).map(getLanguage);

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-muted-foreground">{label}</legend>
      <div className="grid gap-2">
        {list.map((lang) => {
          const active = lang.code === value;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onChange(lang.code)}
              aria-pressed={active}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-left text-lg font-semibold transition ${
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-brand)]"
                  : "border-border bg-card text-foreground"
              }`}
            >
              <span className="text-2xl" aria-hidden>
                {lang.flag}
              </span>
              <span>{lang.nativeLabel}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
