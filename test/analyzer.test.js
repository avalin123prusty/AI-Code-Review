import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCode, parseRepositoryUrl } from '../shared/analyzer.js';

test('analyzeCode reports complexity and recommendations', () => {
  const analysis = analyzeCode(`function calculateTotal(items) { let total = 0; for (const item of items) { if (item.active) { total += item.price; } } return total; }`, 'javascript');

  assert.equal(analysis.metrics.language, 'javascript');
  assert.ok(analysis.metrics.complexity >= 3);
  assert.ok(analysis.issues.length >= 1);
  assert.ok(analysis.recommendations.length >= 1);
  assert.ok(analysis.documentation.length >= 1);
  assert.ok(Array.isArray(analysis.staticAnalysis));
});
