import assert from 'node:assert/strict'
import test from 'node:test'
import { responderUrl } from '../src/ui/responder.ts'

test('public short and full responder links reach the client unchanged', () => {
  for (const link of [
    'https://forms.gle/Example123',
    'https://docs.google.com/forms/d/e/Example_1-2/viewform?usp=sharing',
    'https://docs.google.com/forms/d/Example/viewform'
  ]) assert.equal(responderUrl(link), link)
})

test('empty, malformed and lookalike destinations leave feedback unavailable', () => {
  for (const link of [
    undefined, '', '   ', '[PASTE VERIFIED PUBLIC RESPONDER URL HERE]',
    'http://forms.gle/Example', 'https://forms.gle/', 'https://forms.gle/a/b',
    'https://forms.gle.example.org/Example', 'https://forms.gle@other.example/Example',
    'https://user@forms.gle/Example', 'https://forms.gle:444/Example',
    'javascript:alert(1)', 'https://docs.google.com/forms/'
  ]) assert.equal(responderUrl(link), null)
})

test('editor, sheet, submission, prefilled and response links never reach the client', () => {
  for (const path of [
    'spreadsheets/d/Example/edit', 'forms/d/Example/edit#responses',
    'forms/d/e/Example/formResponse', 'forms/d/Example/viewanalytics',
    'forms/d/e/Example/viewform?entry.1=private', 'forms/d/Example/viewform?edit2=private',
    'forms/d/Example/viewform#private'
  ]) assert.equal(responderUrl('https://docs.google.com/' + path), null)
})
