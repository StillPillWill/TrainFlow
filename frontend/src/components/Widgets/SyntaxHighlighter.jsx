import { useState, useCallback } from 'react';

const KEYWORDS = /\b(def|class|return|if|else|elif|for|import|from|self|None|True|False|and|or|not|in|is|while|with|as|try|except|finally|raise|yield|lambda|pass|break|continue|global|nonlocal|assert|del|print)\b/g;
const STRINGS = /(["'])(?:(?!\1|\\).|\\.)*\1/g;
const COMMENTS = /#.*$/gm;
const NUMBERS = /\b\d+\.?\d*\b/g;
const FUNC_NAMES = /\b([a-zA-Z_]\w*)\s*(?=\()/g;

function tokenize(code) {
  const spans = [];
  const used = new Set();

  function addMatch(match, cls) {
    const start = code.indexOf(match);
    if (start === -1) return;
    const end = start + match.length;
    let overlap = false;
    for (const s of used) {
      if (!(end <= s.start || start >= s.end)) { overlap = true; break; }
    }
    if (!overlap) {
      spans.push({ start, end, cls, text: code.slice(start, end) });
      used.add({ start, end });
    }
  }

  let m;
  COMMENTS.lastIndex = 0;
  while ((m = COMMENTS.exec(code))) addMatch(m[0], 'text-gray-500');
  STRINGS.lastIndex = 0;
  while ((m = STRINGS.exec(code))) addMatch(m[0], 'text-green-400');
  KEYWORDS.lastIndex = 0;
  while ((m = KEYWORDS.exec(code))) addMatch(m[0], 'text-blue-400');
  FUNC_NAMES.lastIndex = 0;
  while ((m = FUNC_NAMES.exec(code))) addMatch(m[1], 'text-yellow-300');
  NUMBERS.lastIndex = 0;
  while ((m = NUMBERS.exec(code))) addMatch(m[0], 'text-orange-400');

  spans.sort((a, b) => a.start - b.start);

  const result = [];
  let cursor = 0;
  for (const s of spans) {
    if (s.start > cursor) result.push({ text: code.slice(cursor, s.start), cls: 'text-gray-200' });
    result.push({ text: s.text, cls: s.cls });
    cursor = s.end;
  }
  if (cursor < code.length) result.push({ text: code.slice(cursor), cls: 'text-gray-200' });
  return result;
}

export default function SyntaxHighlighter({ code, language = 'python' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  if (!code) {
    return (
      <div className="relative">
        <pre className="bg-gray-950 rounded p-4 font-mono text-sm whitespace-pre overflow-x-auto">
          <code className="italic text-gray-500">No source available</code>
        </pre>
      </div>
    );
  }

  const tokens = tokenize(code);

  return (
    <div className="relative">
      <pre className="bg-gray-950 rounded p-4 font-mono text-sm whitespace-pre overflow-x-auto">
        <code>
          {tokens.map((t, i) => (
            <span key={i} className={t.cls}>{t.text}</span>
          ))}
        </code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
