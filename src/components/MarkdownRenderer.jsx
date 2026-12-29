import { useState } from 'react';

function renderInline(text) {
  const tokens = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`')) {
      tokens.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**')) {
      tokens.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function CodeBlock({ meta, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="md-code-block">
      <div className="md-code-head">
        <span>{meta || 'code'}</span>
        <button
          type="button"
          className="icon-btn icon-btn-xs"
          onClick={handleCopy}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="md-code-pre">
        {code.split('\n').map((line, i) => {
          const cls = line.startsWith('+')
            ? 'code-line-add'
            : line.startsWith('-')
              ? 'code-line-del'
              : undefined;
          return (
            <span key={i} className={cls}>
              {line}
              {cls ? null : '\n'}
            </span>
          );
        })}
      </pre>
    </div>
  );
}

export default function MarkdownRenderer({ content = '' }) {
  const codeBlocks = [];
  const withPlaceholders = content.replace(/```([^\n]*)\n([\s\S]*?)```/g, (_, meta, code) => {
    const id = codeBlocks.length;
    codeBlocks.push({ meta: meta.trim(), code: code.replace(/\n$/, '') });
    return `@@CODEBLOCK_${id}@@`;
  });

  const lines = withPlaceholders.split('\n');
  const nodes = [];
  let listItems = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length > 0) {
      nodes.push(
        <ul key={`ul-${key++}`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  for (const line of lines) {
    const cbMatch = line.trim().match(/^@@CODEBLOCK_(\d+)@@$/);
    if (cbMatch) {
      flushList();
      const block = codeBlocks[Number(cbMatch[1])];
      nodes.push(<CodeBlock key={`cb-${key++}`} meta={block.meta} code={block.code} />);
      continue;
    }

    if (line.startsWith('### ')) {
      flushList();
      nodes.push(<h3 key={`h3-${key++}`}>{renderInline(line.slice(4))}</h3>);
    } else if (line.startsWith('## ')) {
      flushList();
      nodes.push(<h2 key={`h2-${key++}`}>{renderInline(line.slice(3))}</h2>);
    } else if (line.startsWith('- ')) {
      listItems.push(line.slice(2));
    } else if (line.trim() === '') {
      flushList();
    } else {
      flushList();
      nodes.push(<p key={`p-${key++}`}>{renderInline(line)}</p>);
    }
  }
  flushList();

  return <div className="md-prose">{nodes}</div>;
}
