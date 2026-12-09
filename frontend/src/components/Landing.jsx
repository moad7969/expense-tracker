import { useState } from 'react';
import AuthForm from './AuthForm.jsx';

const FEATURES = [
  ['⚡', 'Quick add', 'Pick a category, type the price, done. No name, no date.'],
  ['🧾', 'Receipts', 'Attach a photo or PDF of the receipt to any expense.'],
  ['🎯', 'Monthly budgets', 'Set a limit per category and get stopped before you overspend.'],
  ['📊', 'Reports', 'See each month, a 6-month trend, and what drains your money the most.'],
];

const STEPS = [
  ['1', 'Sign up', 'Create a free account with a username and password.'],
  ['2', 'Log what you spend', 'Add each expense as you spend, or use quick add.'],
  ['3', 'See where it goes', 'Check your totals, budgets and reports at a glance.'],
];

// The /login page: an About Us overview with the log in / sign up form and live counters.
export default function Landing({ onLogin, stats }) {
  const [mode, setMode] = useState('login'); // 'login' or 'register'

  // The top bar buttons switch the form and bring it into view.
  function chooseMode(next) {
    setMode(next);
    document.getElementById('auth-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <div className="landing">
      <header className="topbar landing-bar">
        <h1>💸 Expense Tracker</h1>
        <nav className="landing-links">
          <a href="#about">About us</a>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
        </nav>
        <div className="mode-toggle" role="group" aria-label="Log in or sign up">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => chooseMode('login')}>
            Log in
          </button>
          <button className={mode === 'register' ? 'active' : ''} onClick={() => chooseMode('register')}>
            Sign up
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-text">
          <h2 className="hero-title">See where your money goes.</h2>
          <p className="hero-sub">
            Many people spend all month and have no idea where their paycheck went by the end of it.
            Expense Tracker fixes that: log what you spend in seconds, set monthly limits, and spot
            what drains your money the most.
          </p>

          <div className="live-stats">
            <div className="live-stat">
              <strong>{stats ? stats.accounts : '-'}</strong>
              <span>Accounts created</span>
            </div>
            <div className="live-stat">
              <strong>
                <span className="live-dot" />
                {stats ? stats.active : '-'}
              </strong>
              <span>Active now</span>
            </div>
          </div>
        </div>

        <AuthForm mode={mode} onModeChange={setMode} onLogin={onLogin} />
      </section>

      <section id="about" className="landing-section">
        <h2>About us</h2>
        <div className="about-grid">
          <div className="card">
            <h3>Who we are</h3>
            <p>
              We are a student team who built Expense Tracker for the CPIT-405 Web Applications
              course. We wanted something small, clear and useful that anyone can understand at a
              glance.
            </p>
          </div>
          <div className="card">
            <h3>Our idea</h3>
            <p>
              Money habits get better when the numbers are easy to see. Log each expense, and the
              site adds up your total and shows how much went to each category.
            </p>
          </div>
          <div className="card">
            <h3>How it is built</h3>
            <p>
              HTML and CSS for the pages, JavaScript and React for the interface, and a PHP server
              with a SQLite database for accounts, expenses, budgets and receipts.
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="landing-section">
        <h2>What you can do</h2>
        <div className="feature-grid">
          {FEATURES.map(([icon, title, text]) => (
            <div className="card feature" key={title}>
              <span className="feature-icon">{icon}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="landing-section">
        <h2>How it works</h2>
        <div className="steps">
          {STEPS.map(([number, title, text]) => (
            <div className="step" key={number}>
              <span className="step-number">{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">CPIT-405 Web Applications project</footer>
    </div>
  );
}
