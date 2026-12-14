import { navigate } from '../lib/router.js';

export function Link({ to, className, children, ...rest }) {
  return (
    <a
      href={to}
      className={className}
      {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        rest.onClick?.(e);
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

/** Three strata: the mark is a section cut through a website. */
export function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 font-semibold tracking-[0.08em] text-[0.9375rem]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-cobalt)" strokeWidth="1.6" aria-hidden="true">
        <path d="M12 2.5l9 4.5-9 4.5L3 7z" fill="var(--color-cobalt)" />
        <path d="M3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5" />
      </svg>
      STACKSCOPE
    </Link>
  );
}

export function PageHeader({ crumb, index, title, children }) {
  return (
    <header className="wrap pt-12 pb-10 md:pt-20">
      <p className="label mb-6">Stackscope / {crumb} / {index}</p>
      <h1 className="h-page max-w-4xl">{title}</h1>
      {children && <div className="lede mt-6">{children}</div>}
    </header>
  );
}
