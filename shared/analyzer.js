function countComplexity(code) {
  const patterns = [/(^|\s)(if|for|while|switch|catch)\s*\(/g, /\?\s*[^:]+:/g, /&&|\|\|/g];
  let complexity = 1;
  patterns.forEach((pattern) => {
    const matches = code.matchAll(pattern);
    for (const _ of matches) {
      complexity += 1;
    }
  });
  return complexity;
}

function extractFunctions(code) {
  const functionMatches = [...code.matchAll(/\bfunction\s+([A-Za-z0-9_]+)\b/g)];
  const arrowMatches = [...code.matchAll(/\b(?:const|let|var)\s+([A-Za-z0-9_]+)\s*=\s*\([^)]*\)\s*=>/g)];
  return [...functionMatches.map((match) => match[1]), ...arrowMatches.map((match) => match[1])];
}

function extractClasses(code) {
  return [...code.matchAll(/\bclass\s+([A-Za-z0-9_]+)/g)].map((match) => match[1]);
}

export function analyzeCode(code = '', language = 'javascript') {
  const normalized = code.trim();
  const lines = normalized ? normalized.split(/\r?\n/).length : 0;
  const functions = extractFunctions(code);
  const classes = extractClasses(code);
  const complexity = countComplexity(code);

  const issues = [];
  if (code.includes('eval(')) {
    issues.push({ severity: 'high', title: 'Avoid eval usage', detail: 'Using eval can introduce injection risks.' });
  }
  if (complexity > 2) {
    issues.push({ severity: 'medium', title: 'Moderate complexity', detail: 'The implementation has a moderate cyclomatic complexity. Consider splitting it into smaller helpers.' });
  }
  if (lines > 80) {
    issues.push({ severity: 'low', title: 'Long file', detail: 'The snippet is getting long. Break it into focused modules.' });
  }
  if (!code) {
    issues.push({ severity: 'info', title: 'Empty submission', detail: 'Paste a snippet or upload a file to start the review.' });
  }

  const recommendations = [];
  if (complexity > 2) {
    recommendations.push('Break large branches and loops into helper functions to improve readability.');
  }

  const staticAnalysis = [];
  if (code.includes('console.log')) {
    staticAnalysis.push({ tool: 'custom', severity: 'info', rule: 'no-console', message: 'Console logging is present; consider removing it in production code.' });
  }
  if (code.includes('eval(')) {
    staticAnalysis.push({ tool: 'custom', severity: 'high', rule: 'no-eval', message: 'Avoid eval usage due to security risks.' });
  }
  if (code.includes('TODO')) {
    staticAnalysis.push({ tool: 'custom', severity: 'low', rule: 'todo-comment', message: 'TODO comments should be addressed before release.' });
  }
  if (functions.length === 0) {
    recommendations.push('Add small reusable functions to make the logic easier to test.');
  }
  if (classes.length === 0) {
    recommendations.push('Introduce a class or module boundary when the logic grows beyond a single function.');
  }

  const documentation = functions.map((name) => ({
    name,
    kind: 'function',
    suggestion: `Document ${name} with a short summary, parameters, return value, and edge cases.`
  })).concat(classes.map((name) => ({
    name,
    kind: 'class',
    suggestion: `Document ${name} with responsibilities, dependencies, and lifecycle notes.`
  })));

  return {
    summary: `The ${language} snippet has ${functions.length} function(s), ${classes.length} class(es), and a complexity score of ${complexity}.`,
    metrics: {
      lines,
      functions: functions.length,
      classes: classes.length,
      complexity,
      language
    },
    issues,
    recommendations,
    documentation,
    staticAnalysis
  };
}

export function parseRepositoryUrl(repoUrl) {
  if (!repoUrl) {
    return null;
  }
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/i);
  if (!match) {
    return null;
  }
  return { owner: match[1], repo: match[2] };
}

export async function fetchRepositorySummary(repoUrl) {
  if (!repoUrl) {
    return null;
  }
  const parsed = parseRepositoryUrl(repoUrl);
  if (!parsed) {
    return { error: 'Please provide a valid GitHub repository URL.' };
  }

  const { owner, repo } = parsed;
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!response.ok) {
    throw new Error('GitHub repository could not be fetched.');
  }
  const data = await response.json();
  return {
    name: data.full_name,
    description: data.description || 'No description provided.',
    stars: data.stargazers_count,
    defaultBranch: data.default_branch,
    openIssues: data.open_issues_count,
    htmlUrl: data.html_url
  };
}

export async function buildAiReview(analysis, repoInfo) {
  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'system', content: 'You are a senior engineer reviewing code.' }, { role: 'user', content: `Review this implementation:\n${analysis.summary}\nIssues: ${analysis.issues.map((issue) => issue.title).join(', ')}` }],
          temperature: 0.3
        })
      });
      if (response.ok) {
        const payload = await response.json();
        return payload.choices?.[0]?.message?.content || 'AI review is ready.';
      }
    } catch (error) {
      return `AI review unavailable. ${error.message}`;
    }
  }

  const repoHint = repoInfo ? `The repository ${repoInfo.name} is being inspected.` : 'No repository context was provided.';
  return `${analysis.summary} ${repoHint} The review focuses on clarity, complexity, and maintainability.`;
}
