import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SelectProps<T extends string | number> {
  value: T | '';
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[] | SelectOption<T>[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  name?: string;
  title?: string;
  overlay?: boolean;
}

const ChevronIcon: React.FC<{ open: boolean }> = ({ open }) => (
  <svg
    className={`h-4 w-4 text-ink-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
      clipRule="evenodd"
    />
  </svg>
);

const CheckIcon: React.FC = () => (
  <svg className="h-4 w-4 text-brand" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
      clipRule="evenodd"
    />
  </svg>
);

function Select<T extends string | number>({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className = '',
  name,
  title,
  overlay = false,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const enabledOptions = useMemo(() => options.filter((o) => !o.disabled), [options]);
  const selected = useMemo(
    () => options.find((o) => !o.disabled && o.value === value),
    [options, value],
  );

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!open || !overlay || !trigger || !menu) return;

    const positionMenu = () => {
      const anchor = trigger.getBoundingClientRect();
      const gap = 4;
      const viewportPadding = 8;
      const heightBelow = window.innerHeight - anchor.bottom - gap - viewportPadding;
      const heightAbove = anchor.top - gap - viewportPadding;
      menu.style.width = `${anchor.width}px`;
      const preferredHeight = Math.min(menu.scrollHeight + 2, 240);
      const opensAbove = heightBelow < preferredHeight && heightAbove > heightBelow;
      const availableHeight = opensAbove ? heightAbove : heightBelow;
      menu.style.left = `${anchor.left}px`;
      menu.style.top = opensAbove ? 'auto' : `${anchor.bottom + gap}px`;
      menu.style.bottom = opensAbove ? `${window.innerHeight - anchor.top + gap}px` : 'auto';
      menu.style.maxHeight = `${Math.max(0, Math.min(availableHeight, 240))}px`;
    };

    const closeOnAnchorScroll = (event: Event) => {
      if (event.target instanceof Node && event.target.contains(trigger)) setOpen(false);
    };

    positionMenu();
    window.addEventListener('resize', positionMenu);
    window.addEventListener('scroll', closeOnAnchorScroll, true);
    return () => {
      window.removeEventListener('resize', positionMenu);
      window.removeEventListener('scroll', closeOnAnchorScroll, true);
    };
  }, [enabledOptions, open, overlay]);

  const triggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const count = enabledOptions.length;
      if (!count) return;
      const current = open && highlight >= 0 ? highlight : enabledOptions.findIndex((o) => o.value === value);
      const next = e.key === 'ArrowDown' ? (current + 1) % count : (Math.max(0, current) - 1 + count) % count;
      setHighlight(next);
      menuRef.current?.children[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open && highlight >= 0 && enabledOptions[highlight]) {
        selectOption(enabledOptions[highlight]);
      } else {
        setOpen(!open);
      }
    }
  };

  const selectOption = (opt: SelectOption<T>) => {
    onChange(opt.value);
    setOpen(false);
    if (overlay) triggerRef.current?.focus({ preventScroll: true });
  };

  const menu = open && (
    <div
      ref={menuRef}
      role="listbox"
      className={`overflow-auto rounded-lg border border-line bg-white py-1 shadow-lg ${
        overlay ? 'fixed z-[60] overscroll-contain' : 'absolute left-0 right-0 z-20 mt-1 max-h-60'
      }`}
    >
      {enabledOptions.length === 0 && (
        <p className="px-3 py-2 text-sm text-ink-muted">No options</p>
      )}
      {enabledOptions.map((opt, i) => {
        const isSelected = opt.value === value;
        const isHighlighted = i === highlight;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="option"
            aria-selected={isSelected}
            onMouseEnter={overlay ? undefined : () => setHighlight(i)}
            onMouseMove={overlay ? () => setHighlight(i) : undefined}
            onClick={() => selectOption(opt)}
            className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm ${
              isHighlighted ? 'bg-brand-light' : ''
            } ${isSelected ? 'font-medium text-brand' : 'text-ink-primary'}`}
          >
            <span className={overlay ? 'min-w-0 break-words' : 'truncate'}>{opt.label}</span>
            {isSelected && <CheckIcon />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={`relative ${className}`}
      onKeyDown={(e) => {
        if (!overlay || !open) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus({ preventScroll: true });
        }
        if (e.key === 'Tab') setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        name={name}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={triggerKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm transition-colors ${
          open
            ? 'border-brand ring-2 ring-brand/20'
            : 'border-line hover:border-line-strong'
        } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
      >
        <span className={`truncate ${selected ? 'text-ink-primary' : 'text-ink-muted'}`}>
          {selected ? selected.label : placeholder ?? 'Select…'}
        </span>
        <ChevronIcon open={open} />
      </button>

      {menu && (overlay ? createPortal(menu, rootRef.current?.closest('[role="dialog"]') ?? document.body) : menu)}
    </div>
  );
}

export default Select;
