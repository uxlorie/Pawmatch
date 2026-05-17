import { Link } from 'react-router-dom';
import GalleryOrFallback from '../components/GalleryOrFallback';
import SplitText from '../components/SplitText';
import { GALLERY_ITEMS } from '../data/dogs';

export default function Home() {
  return (
    <div className="page home-page">
      <header className="site-header">
        <Link to="/" className="logo">
          PawPair
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link to="/quiz">Start quiz</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <SplitText
            tag="h1"
            text="Find the perfect dog for you"
            className="hero-title"
            delay={100}
            duration={0.6}
            ease="power3.out"
            splitType="chars"
            from={{ opacity: 0, y: 40 }}
            to={{ opacity: 1, y: 0 }}
            threshold={0.1}
            rootMargin="-100px"
            textAlign="left"
          />
          <p className="lede">
            Shelters are full of wonderful dogs. The right match depends on energy, space, schedule, and
            experience—not just a photo. Answer a few questions and we will suggest a companion tuned to
            your lifestyle.
          </p>
          <div className="hero-cta">
            <Link to="/quiz" className="btn btn-primary btn-hero-cta">
              Take the lifestyle quiz
            </Link>
          </div>
        </div>
        <div className="hero-gallery-wrap" aria-label="Featured dogs">
          <p className="gallery-hint">Drag or scroll to explore breeds</p>
          <div className="hero-gallery-inner">
            <GalleryOrFallback
              items={GALLERY_ITEMS}
              bend={3}
              textColor="#ffffff"
              borderRadius={0.05}
              scrollEase={0.02}
              scrollSpeed={2}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
