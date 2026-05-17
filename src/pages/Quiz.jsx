import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const STORAGE_KEY = 'dogmatch-quiz-v1';

/** Each step: question, options with value 0–1 for matching vector */
const STEPS = [
  {
    id: 'activity',
    question: 'How active is your typical day?',
    help: 'Include walks you already take and play time you can offer most days.',
    options: [
      { label: 'Mostly relaxed — short walks', value: 0.2 },
      { label: 'Moderate — daily walks of 30–45 minutes', value: 0.45 },
      { label: 'Active — long walks or runs most days', value: 0.72 },
      { label: 'Very active — multiple outings or sports', value: 0.95 },
    ],
  },
  {
    id: 'livingSpace',
    question: 'What best describes your home?',
    help: 'Outdoor access matters for some breeds more than others.',
    options: [
      { label: 'Apartment or condo with limited outdoor space', value: 0.1 },
      { label: 'Small home with a patio or nearby parks', value: 0.35 },
      { label: 'House with a modest fenced yard', value: 0.65 },
      { label: 'Rural property or large fenced yard', value: 0.95 },
    ],
  },
  {
    id: 'awayOften',
    question: 'How often is the dog likely to be alone on weekdays?',
    help: 'Rough average helps match dogs that tolerate solitude.',
    options: [
      { label: 'Rarely — someone is usually home', value: 0.15 },
      { label: 'A few hours at a time', value: 0.4 },
      { label: 'About a typical workday', value: 0.65 },
      { label: 'Often 8+ hours', value: 0.9 },
    ],
  },
  {
    id: 'householdBusy',
    question: 'Who shares your home?',
    help: 'Some dogs prefer calmer environments; others love a busy crew.',
    options: [
      { label: 'Adults only, quiet household', value: 0.2 },
      { label: 'Adults with occasional visitors', value: 0.45 },
      { label: 'Young children and/or frequent guests', value: 0.7 },
      { label: 'Kids and other pets (cats or dogs)', value: 0.95 },
    ],
  },
  {
    id: 'groomWilling',
    question: 'How much coat care are you willing to do?',
    help: 'Brushing, baths, and professional grooming all count.',
    options: [
      { label: 'Minimal — occasional brush, low shed preferred', value: 0.15 },
      { label: 'Light weekly brushing', value: 0.4 },
      { label: 'Regular brushing and occasional pro grooming', value: 0.68 },
      { label: 'Happy to keep up with heavy coat care', value: 0.92 },
    ],
  },
  {
    id: 'experience',
    question: 'How would you describe your dog experience?',
    help: 'Honest answers help us avoid mismatches for sensitive breeds.',
    options: [
      { label: 'First-time dog guardian', value: 0.1 },
      { label: 'Grew up with dogs but first time as primary caretaker', value: 0.38 },
      { label: 'Have trained and lived with dogs before', value: 0.68 },
      { label: 'Very experienced with training and behavior', value: 0.95 },
    ],
  },
];

function loadDraft() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.answers && typeof parsed.answers === 'object') return parsed.answers;
  } catch {
    /* ignore */
  }
  return null;
}

export default function Quiz() {
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState(() => loadDraft() || {});

  const step = STEPS[stepIndex];
  const total = STEPS.length;
  const progress = ((stepIndex + 1) / total) * 100;

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, savedAt: Date.now() }));
  }, [answers]);

  const selectValue = useCallback(
    (stepId, value) => {
      setAnswers((prev) => ({ ...prev, [stepId]: value }));
    },
    []
  );

  const goNext = useCallback(() => {
    if (stepIndex < total - 1) {
      setStepIndex((i) => i + 1);
    } else {
      const user = {
        activity: answers.activity,
        livingSpace: answers.livingSpace,
        awayOften: answers.awayOften,
        householdBusy: answers.householdBusy,
        groomWilling: answers.groomWilling,
        experience: answers.experience,
      };
      const complete = STEPS.every((s) => typeof user[s.id] === 'number');
      if (!complete) return;
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ answers, user, savedAt: Date.now(), completed: true })
      );
      navigate('/results', { state: { user } });
    }
  }, [answers, navigate, stepIndex, total]);

  const goBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const canAdvance = typeof answers[step.id] === 'number';

  return (
    <div className="page quiz-page">
      <header className="site-header">
        <Link to="/" className="logo">
          PawPair
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link to="/">Home</Link>
        </nav>
      </header>

      <div className="quiz-shell">
        <div className="progress" role="progressbar" aria-valuenow={stepIndex + 1} aria-valuemin={1} aria-valuemax={total}>
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>

        <form
          className="quiz-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (canAdvance) goNext();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && canAdvance) {
              e.preventDefault();
              goNext();
            }
          }}
        >
          <fieldset key={step.id}>
            <legend id={`q-${step.id}`}>
              <span className="step-count">
                Question {stepIndex + 1} of {total}
              </span>
              <span className="question-text">{step.question}</span>
            </legend>
            <p className="question-help">{step.help}</p>
            <div className="options" role="radiogroup" aria-labelledby={`q-${step.id}`}>
              {step.options.map((opt) => {
                const id = `${step.id}-${opt.value}`;
                const checked = answers[step.id] === opt.value;
                return (
                  <label key={opt.value} className={`option ${checked ? 'selected' : ''}`} htmlFor={id}>
                    <input
                      type="radio"
                      name={step.id}
                      id={id}
                      value={String(opt.value)}
                      checked={checked}
                      onChange={() => selectValue(step.id, opt.value)}
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="quiz-actions">
            <button type="button" className="btn btn-ghost" onClick={goBack} disabled={stepIndex === 0}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" disabled={!canAdvance}>
              {stepIndex === total - 1 ? 'See my match' : 'Next'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
