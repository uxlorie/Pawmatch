import { useEffect, useMemo, useState } from 'react';

const DEFAULT_GRIDS = {
  '6x4': { rows: 4, cols: 6 },
  '8x8': { rows: 8, cols: 8 },
  '8x3': { rows: 3, cols: 8 },
  '4x6': { rows: 6, cols: 4 },
  '3x8': { rows: 8, cols: 3 },
};

const MIN_GRID = 1;
const MAX_GRID = 16;

function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

function isValidGrid(grid) {
  if (!grid) return false;
  const { rows, cols } = grid;
  return (
    Number.isInteger(rows) &&
    Number.isInteger(cols) &&
    rows >= MIN_GRID &&
    cols >= MIN_GRID &&
    rows <= MAX_GRID &&
    cols <= MAX_GRID
  );
}

/** Deterministic “random” stagger per piece (avoids Math.random during render). */
function pieceDelayMs(src, index, maxAnimationDelay) {
  let h = 2166136261;
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= index * 374761393;
  const unit = (h >>> 0) / 0xffffffff;
  return unit * maxAnimationDelay;
}

/**
 * Pixelated image reveal (grid of clipped layers + optional grayscale-to-color).
 */
export default function PixelImage({
  src,
  grid = '6x4',
  customGrid,
  grayscaleAnimation = true,
  pixelFadeInDuration = 1000,
  maxAnimationDelay = 1200,
  colorRevealDelay = 1300,
  className,
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [showColor, setShowColor] = useState(false);

  const { rows, cols } = useMemo(() => {
    return isValidGrid(customGrid) ? customGrid : DEFAULT_GRIDS[grid] ?? DEFAULT_GRIDS['6x4'];
  }, [customGrid, grid]);

  useEffect(() => {
    const show = requestAnimationFrame(() => setIsVisible(true));
    const colorTimeout = setTimeout(() => setShowColor(true), colorRevealDelay);
    return () => {
      cancelAnimationFrame(show);
      clearTimeout(colorTimeout);
    };
  }, [colorRevealDelay]);

  const pieces = useMemo(() => {
    const total = rows * cols;
    return Array.from({ length: total }, (_, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;

      const clipPath = `polygon(
        ${col * (100 / cols)}% ${row * (100 / rows)}%,
        ${(col + 1) * (100 / cols)}% ${row * (100 / rows)}%,
        ${(col + 1) * (100 / cols)}% ${(row + 1) * (100 / rows)}%,
        ${col * (100 / cols)}% ${(row + 1) * (100 / rows)}%
      )`;

      const delay = pieceDelayMs(src, index, maxAnimationDelay);
      return { clipPath, delay };
    });
  }, [rows, cols, maxAnimationDelay, src]);

  return (
    <div className={cx('pixel-image', className)}>
      {pieces.map((piece, index) => (
        <div
          key={`${src}-${index}`}
          className={cx('pixel-image__piece', isVisible && 'pixel-image__piece--visible')}
          style={{
            clipPath: piece.clipPath,
            transitionDelay: `${piece.delay}ms`,
            transitionDuration: `${pixelFadeInDuration}ms`,
          }}
        >
          <img
            src={src}
            alt=""
            className={cx(
              'pixel-image__img',
              grayscaleAnimation && (showColor ? 'pixel-image__img--color' : 'pixel-image__img--gray')
            )}
            style={{
              transition: grayscaleAnimation
                ? `filter ${pixelFadeInDuration}ms cubic-bezier(0.4, 0, 0.2, 1)`
                : 'none',
            }}
            draggable={false}
          />
        </div>
      ))}
    </div>
  );
}
