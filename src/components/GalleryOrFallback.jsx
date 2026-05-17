import { useMemo } from 'react';
import CircularGallery from './CircularGallery';
import { isWebGLAvailable } from '../utils/webglSupport';

/**
 * Renders CircularGallery when WebGL is available; otherwise a simple scrollable strip
 * so dog imagery still appears if WebGL is disabled or unavailable.
 */
export default function GalleryOrFallback({ items, className = '', ...galleryProps }) {
  const webgl = useMemo(() => {
    if (typeof document === 'undefined') return true;
    return isWebGLAvailable();
  }, []);

  if (webgl === false) {
    const list = items?.length ? items : [];
    return (
      <div className={`gallery-fallback ${className}`.trim()} role="region" aria-label="Dog photos">
        <p className="gallery-fallback-note">Interactive 3D gallery needs WebGL. Scroll to browse photos.</p>
        <ul className="gallery-fallback-strip">
          {list.map((item, i) => (
            <li key={`${item.text}-${i}`} className="gallery-fallback-card">
              <img src={item.image} alt="" loading="lazy" width={280} height={210} />
              <span className="gallery-fallback-label">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <CircularGallery items={items} {...galleryProps} />;
}
