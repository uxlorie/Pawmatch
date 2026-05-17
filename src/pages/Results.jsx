import { useMemo } from 'react';
import { Link, useLocation, Navigate } from 'react-router-dom';
import MatchChat from '../components/MatchChat';
import PixelImage from '../components/PixelImage';
import { DOGS } from '../data/dogs';
import { matchDogs, rationaleBullets } from '../matching/scoreMatch';

const STORAGE_KEY = 'dogmatch-quiz-v1';

function loadUserFromStorage() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.user && typeof parsed.user === 'object') return parsed.user;
  } catch {
    /* ignore */
  }
  return null;
}

export default function Results() {
  const location = useLocation();
  const user = location.state?.user ?? loadUserFromStorage();

  const { top, runnersUp, bullets } = useMemo(() => {
    if (!user) return { top: null, runnersUp: [], bullets: [] };
    const { top: t, runnersUp: ru } = matchDogs(user, DOGS);
    const bl = t ? rationaleBullets(user, t) : [];
    return { top: t, runnersUp: ru, bullets: bl };
  }, [user]);

  if (!user) {
    return <Navigate to="/quiz" replace />;
  }

  return (
    <div className="page results-page">
      <header className="site-header">
        <Link to="/" className="logo">
          PawPair
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link to="/quiz">Retake quiz</Link>
          <Link to="/">Home</Link>
        </nav>
      </header>

      {top && (
        <section className="results-hero">
          <div className="results-hero-copy">
            <p className="eyebrow">Your best match</p>
            <h1>
              {top.name} — {top.breed}
            </h1>
            <p className="results-blurb">{top.blurb}</p>
            <ul className="rationale">
              {bullets.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div className="results-cta">
              <Link to="/quiz" className="btn btn-ghost">
                Adjust answers
              </Link>
              <a
                className="btn btn-primary"
                href="https://www.petfinder.com/"
                target="_blank"
                rel="noreferrer"
              >
                Explore adoption near you
              </a>
            </div>
          </div>
          <div className="results-gallery-wrap">
            <p className="gallery-hint">Your match</p>
            <div className="results-gallery-inner results-gallery-inner--pixel">
              <figure className="results-pixel-figure">
                <PixelImage key={top.image} src={top.image} grid="8x8" />
                <figcaption className="results-pixel-caption">{top.breed}</figcaption>
              </figure>
            </div>
          </div>
        </section>
      )}

      {top && (
        <div className="results-chat-wrap">
          <MatchChat key={top.id} dog={top} user={user} rationaleBullets={bullets} />
        </div>
      )}

      {runnersUp.length > 0 && (
        <section className="runners-up" aria-labelledby="also-heading">
          <h2 id="also-heading">Also consider</h2>
          <ul className="runner-cards">
            {runnersUp.map((d) => (
              <li key={d.id} className="runner-card">
                <img src={d.image} alt="" width={120} height={90} loading="lazy" />
                <div>
                  <h3>{d.name}</h3>
                  <p className="breed">{d.breed}</p>
                  <p className="mini-blurb">{d.blurb}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="site-footer">
        <p>
          Matches are illustrative and based on a small demo dataset. Always meet a dog in person and follow
          your shelter’s guidance.
        </p>
      </footer>
    </div>
  );
}
