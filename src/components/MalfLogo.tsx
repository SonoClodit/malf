import geometry from '../brand/geometry.json';

// MALF brand mark. Geometry comes from scripts/brand_geometry.py (single source).
// variant: 'full' = monogram over the wordmark; 'monogram' = MA symbol only; 'icon' = app squircle.
export const BRAND = {
  burgundyDeep: '#3D1120',
  burgundy: '#451425',
  ivory: '#F9F4EA',
  rose: '#C5949E',
} as const;

type Props = {
  variant?: 'full' | 'monogram' | 'icon';
  // 'dark' = ivory on burgundy (default); 'light' = burgundy on ivory.
  tone?: 'dark' | 'light';
  className?: string;
  title?: string;
};

export function MalfLogo({ variant = 'monogram', tone = 'dark', className, title = 'MALF' }: Props) {
  const ink = tone === 'dark' ? BRAND.ivory : BRAND.burgundy;
  const accent = BRAND.rose;
  const m = geometry.monogram.M;
  const a = geometry.monogram.A;

  const mark = (
    <>
      <path d={m} fill={ink} />
      <path d={a} fill={accent} />
    </>
  );

  if (variant === 'icon') {
    const bg = tone === 'dark' ? BRAND.burgundy : BRAND.ivory;
    const iconInk = tone === 'dark' ? BRAND.ivory : BRAND.burgundy;
    return (
      <svg className={className} viewBox="0 0 200 200" role="img" aria-label={title}>
        <title>{title}</title>
        <rect width="200" height="200" rx="46" fill={bg} />
        <g transform="translate(100 100) scale(0.72) translate(-100 -100)">
          <path d={m} fill={iconInk} />
          <path d={a} fill={accent} />
        </g>
      </svg>
    );
  }

  if (variant === 'monogram') {
    return (
      <svg className={className} viewBox="0 0 200 200" role="img" aria-label={title}>
        <title>{title}</title>
        {mark}
      </svg>
    );
  }

  return (
    <svg className={className} viewBox="0 38 200 174" role="img" aria-label={title}>
      <title>{title}</title>
      {mark}
      <path d={geometry.wordmark.d} fill={ink} />
    </svg>
  );
}
