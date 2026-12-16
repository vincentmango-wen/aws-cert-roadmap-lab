import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { verifyContent } from './content.mjs';

const versions = Object.fromEntries(['ja', 'en', 'zh'].map(locale => [locale, { path: locale + '.json', sourceRevision: 1 }]));
const contract = { content: { deliverables: [{ id: 'fixture', kind: 'questions', sourceLocale: 'zh', sourceRevision: 1, locales: versions, addedIds: ['q1'] }] } };
const baseline = { sets: { fixture: { ids: [] } } };
const manifest = Object.fromEntries(Object.values(versions).map(x => [x.path, true]));
const fixture = {
  questionId: 'q1', exam: 'SAA-C03', category: 'Secure Architectures', domain: 'Secure Architectures',
  difficulty: 'normal', question: 'Fixture', explanation: 'Explanation', practicalNote: 'Note', published: true,
  questionType: 'multiple', correctChoiceIds: ['B', 'E'],
  choices: [...'ABCDE'].map(choiceId => ({ choiceId, text: choiceId })),
  choiceExplanations: Object.fromEntries([... 'ABCDE'].map(id => [id, 'Explanation ' + id])),
  officialDocs: [{ label: 'Official', url: 'https://docs.aws.amazon.com/' }],
};

test('AIDD accepts reversed key order, rejects mismatches, duplicates and mixed fields', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aidd-question-test-'));
  try {
    for (const locale of ['ja', 'zh']) fs.writeFileSync(path.join(dir, locale + '.json'), JSON.stringify([fixture]));
    const run = overrides => {
      fs.writeFileSync(path.join(dir, 'en.json'), JSON.stringify([{ ...fixture, ...overrides }]));
      return verifyContent(dir, contract, baseline, 'candidate', manifest);
    };
    assert.equal(run({ correctChoiceIds: ['E', 'B'] }).deliverables.length, 1);
    assert.throws(() => run({ correctChoiceIds: ['B', 'D'] }), /locale multiple answer key mismatch/);
    assert.throws(() => run({ correctChoiceIds: ['B', 'B'] }), /invalid multiple answer key/);
    assert.throws(() => run({ correctChoiceId: 'B' }), /invalid multiple answer key/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
