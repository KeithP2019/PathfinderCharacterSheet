import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

export function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="sheet-label mb-1 block">{children}</label>
}

export function NumberInput({
  label,
  className = '',
  ...props
}: { label?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <input
        type="number"
        className="w-full rounded-sm border border-rule bg-parchment-light px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-ink focus:border-forest-mid"
        {...props}
      />
    </div>
  )
}

export function TextInput({
  label,
  className = '',
  ...props
}: { label?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <input
        type="text"
        className="w-full rounded-sm border border-rule bg-parchment-light px-2.5 py-1.5 text-sm text-ink focus:border-forest-mid"
        {...props}
      />
    </div>
  )
}

export function SelectInput({
  label,
  className = '',
  children,
  ...props
}: { label?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={className}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <select
        className="w-full rounded-sm border border-rule bg-parchment-light px-2.5 py-1.5 text-sm text-ink focus:border-forest-mid"
        {...props}
      >
        {children}
      </select>
    </div>
  )
}

export function TextAreaInput({
  label,
  className = '',
  ...props
}: { label?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={className}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <textarea
        className="w-full rounded-sm border border-rule bg-parchment-light px-2.5 py-2 text-sm text-ink focus:border-forest-mid"
        {...props}
      />
    </div>
  )
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-sm bg-forest px-4 py-2 font-display text-xs font-semibold uppercase tracking-wider text-parchment-light transition hover:bg-forest-mid disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-sm border border-rule-dark/50 bg-parchment-light px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-ink transition hover:border-forest-mid hover:bg-parchment disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function DangerButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-sm border border-blood/40 bg-blood/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-blood transition hover:bg-blood hover:text-parchment-light disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-forest">
      {children}
    </h2>
  )
}
