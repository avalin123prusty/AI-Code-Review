import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeCode, fetchRepositorySummary, buildAiReview, parseRepositoryUrl } from '../shared/analyzer.js';
import { authenticateUser, registerUser } from '../shared/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');
const users = [];

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'AI Code Review API is running.' });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { code = '', language = 'javascript', repoUrl = '' } = req.body || {};
    const analysis = analyzeCode(code, language);
    const repoInfo = repoUrl ? await fetchRepositorySummary(repoUrl) : null;
    const aiReview = await buildAiReview(analysis, repoInfo);

    res.json({
      ...analysis,
      repoInfo,
      aiReview
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { username, password } = req.body || {};
    const user = registerUser(users, username, password);
    res.json({ success: true, user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body || {};
    const user = authenticateUser(users, username, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/review', async (req, res) => {
  try {
    const { code = '', language = 'javascript', repoUrl = '' } = req.body || {};
    const analysis = analyzeCode(code, language);
    const repoInfo = repoUrl ? await fetchRepositorySummary(repoUrl) : null;
    const aiReview = await buildAiReview(analysis, repoInfo);

    res.json({
      success: true,
      summary: analysis.summary,
      metrics: analysis.metrics,
      issues: analysis.issues,
      recommendations: analysis.recommendations,
      documentation: analysis.documentation,
      repoInfo,
      aiReview,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/repositories', async (req, res) => {
  try {
    const repoUrl = req.query.repoUrl;
    if (!repoUrl) {
      return res.json({ repoInfo: null });
    }
    const repoInfo = await fetchRepositorySummary(repoUrl);
    const parsed = parseRepositoryUrl(repoUrl);
    res.json({ repoInfo, parsed });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/repositories/files', async (req, res) => {
  try {
    const repoUrl = req.query.repoUrl;
    if (!repoUrl) {
      return res.json({ files: [] });
    }
    const parsed = parseRepositoryUrl(repoUrl);
    if (!parsed) {
      return res.status(400).json({ error: 'Please provide a valid GitHub repository URL.' });
    }

    const response = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents`);
    if (!response.ok) {
      return res.status(400).json({ error: 'Unable to load repository contents.' });
    }
    const data = await response.json();
    res.json({ files: Array.isArray(data) ? data.map((entry) => ({ name: entry.name, type: entry.type, path: entry.path, downloadUrl: entry.download_url })) : [] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`AI Code Review server running on http://localhost:${PORT}`);
});
