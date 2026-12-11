import { useEffect, useRef, useState } from 'react';

const holdDuration = 900;

export default function HoldToConfirm({
  children,
  disabled,
  onClick,
  type = 'button',
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  onPointerLeave,
  className = '',
  ...props
}) {
  const buttonRef = useRef(null);
  const timerRef = useRef(null);
  const holdingRef = useRef(false);
  const allowClickRef = useRef(false);
  const allowSubmitRef = useRef(false);
  const [holding, setHolding] = useState(false);

  const cancelHold = () => {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
    holdingRef.current = false;
    setHolding(false);
  };

  const startHold = (event) => {
    if (disabled || holdingRef.current) return;
    event.preventDefault();
    holdingRef.current = true;
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      holdingRef.current = false;
      setHolding(false);
      allowClickRef.current = true;
      allowSubmitRef.current = buttonRef.current?.type === 'submit';
      buttonRef.current?.click();
      window.setTimeout(() => {
        allowClickRef.current = false;
        allowSubmitRef.current = false;
      }, 0);
    }, holdDuration);
  };

  const handlePointerDown = (event) => {
    startHold(event);
    onPointerDown?.(event);
  };

  const handlePointerUp = (event) => {
    cancelHold();
    onPointerUp?.(event);
  };

  const handlePointerCancel = (event) => {
    cancelHold();
    onPointerCancel?.(event);
  };

  const handlePointerLeave = (event) => {
    cancelHold();
    onPointerLeave?.(event);
  };

  const handleKeyDown = (event) => {
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
      startHold(event);
    }
    onKeyDown?.(event);
  };

  const handleKeyUp = (event) => {
    if (event.key === ' ' || event.key === 'Enter') cancelHold();
    onKeyUp?.(event);
  };

  const handleClick = (event) => {
    if (!allowClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    allowClickRef.current = false;
    onClick?.(event);
  };

  const handleBlur = (event) => {
    cancelHold();
    onBlur?.(event);
  };

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    const form = buttonRef.current?.form;
    if (type !== 'submit' || !form) return undefined;

    const requireCompletedHold = (event) => {
      if (allowSubmitRef.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    form.addEventListener('submit', requireCompletedHold, true);
    return () => form.removeEventListener('submit', requireCompletedHold, true);
  }, [type]);

  useEffect(() => {
    if (!disabled) return;
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
    holdingRef.current = false;
    setHolding(false);
  }, [disabled]);

  return (
    <button
      ref={buttonRef}
      disabled={disabled}
      type={type}
      data-hold-to-confirm="true"
      data-holding={holding ? 'true' : undefined}
      className={`hold-to-confirm-button ${className}`}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={handleBlur}
      {...props}
    >
      {children}
    </button>
  );
}
