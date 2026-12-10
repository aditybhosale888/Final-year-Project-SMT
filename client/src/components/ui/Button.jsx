export default function Button({
  variant = 'primary',
  className = '',
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      data-variant={variant}
      className={`app-button group relative inline-flex min-h-[44px] items-center justify-center overflow-hidden px-5 py-2.5 text-[15px] font-semibold tracking-tight active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${className}`}
      {...props}
    >
      <span className="relative z-10">{children}</span>
    </button>
  );
}

export { Button as LiquidButton };
