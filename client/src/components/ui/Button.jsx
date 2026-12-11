import HoldToConfirm from './hold-to-confirm.jsx';
import MagneticButton from './magnetic-button.jsx';

export default function Button({
  variant = 'primary',
  className = '',
  children,
  type = 'button',
  holdToConfirm = false,
  ...props
}) {
  const Component = holdToConfirm ? HoldToConfirm : MagneticButton;

  return (
    <Component
      type={type}
      data-variant={variant}
      className={`app-button group relative inline-flex min-h-[44px] items-center justify-center overflow-hidden px-5 py-2.5 text-[15px] font-semibold tracking-tight active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${className}`}
      {...props}
    >
      <span className="relative z-10">{children}</span>
    </Component>
  );
}

export { Button as LiquidButton };
