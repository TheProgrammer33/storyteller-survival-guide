// Renders the small subset of Markdown the user guide uses: headings, paragraphs, lists, tables, bold and code.
// The guide is the site's own file, never user input, and nothing is inserted as HTML.
import type { ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
    return part;
  });
}

function cells(line: string): string[] {
  return line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
}

/** Splits the text into blocks separated by blank lines, keeping list and table lines together. */
export function SimpleMarkdown({ text, skipTitle = false }: { text: string; skipTitle?: boolean }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/).map((block) => block.split('\n'));
  const out: ReactNode[] = [];
  blocks.forEach((lines, index) => {
    const first = lines[0] ?? '';
    if (first.startsWith('# ')) {
      if (!skipTitle) out.push(<h2 key={index}>{first.slice(2)}</h2>);
    } else if (first.startsWith('## ')) out.push(<h3 key={index}>{first.slice(3)}</h3>);
    else if (first.startsWith('|')) {
      const [head, , ...rows] = lines;
      out.push(
        <table key={index}>
          <thead><tr>{cells(head ?? '').map((cell) => <th key={cell}>{inline(cell)}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row}>{cells(row).map((cell, cellIndex) => <td key={cellIndex}>{inline(cell)}</td>)}</tr>)}</tbody>
        </table>,
      );
    } else if (/^\d+\. /.test(first) || first.startsWith('- ')) {
      // Continuation lines (indented) belong to the item above.
      const items: string[] = [];
      for (const line of lines) {
        if (/^\s*(\d+\.|-) /.test(line) && !/^\s{2,}/.test(line)) items.push(line.replace(/^\s*(\d+\.|-) /, ''));
        else items[items.length - 1] += ` ${line.trim()}`;
      }
      const List = first.startsWith('- ') ? 'ul' : 'ol';
      out.push(<List key={index}>{items.map((item) => <li key={item}>{inline(item)}</li>)}</List>);
    } else out.push(<p key={index}>{inline(lines.join(' '))}</p>);
  });
  return <>{out}</>;
}
