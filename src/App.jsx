import { Route, Routes } from 'react-router-dom';
import DotGrid from './components/DotGrid';
import Home from './pages/Home';
import Quiz from './pages/Quiz';
import Results from './pages/Results';
import './App.css';

export default function App() {
  return (
    <>
      <div className="dot-grid-page-bg" aria-hidden="true">
        <DotGrid
          dotSize={9}
          gap={14}
          baseColor="#394914"
          activeColor="#d4e82a"
          proximity={110}
          shockRadius={220}
          shockStrength={4.5}
          resistance={720}
          returnDuration={1.35}
          speedTrigger={95}
        />
      </div>
      <div className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/results" element={<Results />} />
        </Routes>
      </div>
    </>
  );
}
