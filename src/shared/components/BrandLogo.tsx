import horizontalColor from '../../assets/horizontal/steward-pos-horizontal-color.svg';
import horizontalReversed from '../../assets/horizontal/steward-pos-horizontal-reversed.svg';
import stackedColor from '../../assets/stack/steward-pos-stacked-color.svg';
import stackedReversed from '../../assets/stack/steward-pos-stacked-reversed.svg';
import symbolColor from '../../assets/symbol/steward-pos-symbol-color.svg';
import symbolReversed from '../../assets/symbol/steward-pos-symbol-reversed.svg';

export const APP_NAME = 'Steward POS';

type Layout = 'horizontal' | 'stacked' | 'symbol';
/** `color` for light backgrounds, `reversed` for navy/dark backgrounds (see src/assets/README.md). */
type Tone = 'color' | 'reversed';

const SOURCES: Record<Layout, Record<Tone, string>> = {
  horizontal: { color: horizontalColor, reversed: horizontalReversed },
  stacked: { color: stackedColor, reversed: stackedReversed },
  symbol: { color: symbolColor, reversed: symbolReversed },
};

interface BrandLogoProps {
  layout?: Layout;
  tone?: Tone;
  /** Rendered height in px; width follows the logo's proportions. */
  height: number;
  className?: string;
}

/** Steward POS logo. Keep clear space around it; never stretch or recolour (kit rules). */
export default function BrandLogo({ layout = 'horizontal', tone = 'color', height, className = '' }: BrandLogoProps) {
  return (
    <img
      src={SOURCES[layout][tone]}
      alt={APP_NAME}
      height={height}
      style={{ height, width: 'auto' }}
      className={`block select-none ${className}`}
      draggable={false}
    />
  );
}
