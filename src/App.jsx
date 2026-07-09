import { useMemo, useState } from 'react';

const initialCode = `function calculateTotal(items) {
  let total = 0;
  for (const item of items) {
    if (item.active) {
      total += item.price;
    }
  }
  return total;
}`;

function App() {
  const [code, setCode] = useState(initialCode);
  const [language, setLanguage] = useState('javascript');
  const [repoUrl, setRepoUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const review = useMemo(() => result, [result]);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, repoUrl })
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">AI-powered engineering workspace</p>
          <h1>AI Code Review Platform</h1>
          <p>Paste code, inspect metrics, surface issues, and review repository context in one place.</p>
        </div>
      </header>

      <main className="grid">
        <section className="panel">
          <form onSubmit={handleSubmit} className="stack">
            <label>
              <span>Language</span>
              <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="csharp">C#</option>
              </select>
            </label>

            <label>
              <span>Repository URL</span>
              <input value={repoUrl} onChange={(event) => setRepoUrl(event.target.value)} placeholder="https://github.com/owner/repo" />
            </label>

            <label>
              <span>Code Snippet</span>
              <textarea value={code} onChange={(event) => setCode(event.target.value)} rows={20} />
            </label>

            <button type="submit" disabled={loading}>{loading ? 'Analyzing...' : 'Run Review'}</button>
          </form>
        </section>

        <section className="panel">
          {review ? (
            <div className="stack">
              {review.error ? (
                <div className="card error">{review.error}</div>
              ) : (
                <>
                  <div className="card">
                    <h2>Summary</h2>
                    <p>{review.summary}</p>
                  </div>
                  <div className="metrics">
                    <div className="card"><strong>{review.metrics?.lines ?? 0}</strong><span>Lines</span></div>
                    <div className="card"><strong>{review.metrics?.functions ?? 0}</strong><span>Functions</span></div>
                    <div className="card"><strong>{review.metrics?.classes ?? 0}</strong><span>Classes</span></div>
                    <div className="card"><strong>{review.metrics?.complexity ?? 0}</strong><span>Complexity</span></div>
                  </div>

                  <div className="card">
                    <h3>Issues</h3>
                    <ul>
                      {review.issues?.map((issue) => <li key={issue.title}><strong>{issue.severity}</strong> — {issue.title}: {issue.detail}</li>)}
                    </ul>
                  </div>

                  <div className="card">
                    <h3>Recommendations</h3>
                    <ul>
                      {review.recommendations?.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>

                  <div className="card">
                    <h3>Documentation</h3>
                    <ul>
                      {review.documentation?.map((item) => <li key={`${item.kind}-${item.name}`}>{item.kind}: {item.name} — {item.suggestion}</li>)}
                    </ul>
                  </div>

                  <div className="card">
                    <h3>Repository Context</h3>
                    <p>{review.repoInfo ? `${review.repoInfo.name} • ${review.repoInfo.description}` : 'No repository context provided.'}</p>
                  </div>

                  <div className="card">
                    <h3>AI Review</h3>
                    <p>{review.aiReview}</p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="card empty-state">Submit code to see a review dashboard with metrics, issues, recommendations, and AI guidance.</div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
