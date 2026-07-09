import { useEffect, useMemo, useState } from 'react';
import AuthPanel from './AuthPanel';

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
  const [history, setHistory] = useState([]);
  const [user, setUser] = useState(null);
  const [repoFiles, setRepoFiles] = useState([]);

  const review = useMemo(() => result, [result]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('review-history');
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem('review-history', JSON.stringify(history));
  }, [history]);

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
      if (!data.error) {
        setHistory((current) => [{ summary: data.summary, language, createdAt: new Date().toISOString() }, ...current].slice(0, 5));
      }
    } catch (error) {
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function loadRepoFiles(repositoryUrl) {
    if (!repositoryUrl) {
      setRepoFiles([]);
      return;
    }
    try {
      const response = await fetch(`/api/repositories/files?repoUrl=${encodeURIComponent(repositoryUrl)}`);
      const data = await response.json();
      setRepoFiles(data.files || []);
    } catch (error) {
      setRepoFiles([]);
    }
  }

  async function handleFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    setCode(text);

    const extension = file.name.split('.').pop()?.toLowerCase();
    const languageMap = { js: 'javascript', py: 'python', java: 'java', cs: 'csharp' };
    setLanguage(languageMap[extension] || 'javascript');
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
          <AuthPanel onAuthenticated={setUser} />
          {user ? <p className="card">Signed in as {user.username}</p> : null}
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
              <input value={repoUrl} onChange={(event) => {
                const nextValue = event.target.value;
                setRepoUrl(nextValue);
                loadRepoFiles(nextValue);
              }} placeholder="https://github.com/owner/repo" />
            </label>

            <label>
              <span>Upload a file</span>
              <input type="file" accept=".js,.jsx,.ts,.tsx,.py,.java,.cs,.txt" onChange={handleFileUpload} />
            </label>

            <label>
              <span>Code Snippet</span>
              <textarea value={code} onChange={(event) => setCode(event.target.value)} rows={20} />
            </label>

            <button type="submit" disabled={loading}>{loading ? 'Analyzing...' : 'Run Review'}</button>
          </form>

          {repoFiles.length > 0 ? (
            <div className="card">
              <h3>Repository Browser</h3>
              <ul>
                {repoFiles.slice(0, 8).map((file) => <li key={file.path}>{file.name} • {file.type}</li>)}
              </ul>
            </div>
          ) : null}
        </section>

        <section className="panel">
          {review ? (
            <div className="stack">
              {review.error ? (
                <div className="card error">{review.error}</div>
              ) : (
                <>
                  <div className="card">
                    <h3>Recent Reviews</h3>
                    <ul>
                      {history.map((item) => <li key={`${item.createdAt}-${item.summary}`}>{item.language || 'unknown'} • {new Date(item.createdAt).toLocaleString()} • {item.summary}</li>)}
                    </ul>
                  </div>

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
                    <h3>Static Analysis</h3>
                    <ul>
                      {review.staticAnalysis?.map((item) => <li key={`${item.rule}-${item.message}`}><strong>{item.tool}</strong> • {item.rule} • {item.severity}: {item.message}</li>)}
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
