export type CodeLanguage = 'swift' | 'kotlin' | 'xml';

export type TokenType =
  | 'plain'
  | 'keyword'
  | 'annotation'
  | 'type'
  | 'string'
  | 'comment'
  | 'number'
  | 'function'
  | 'tag'
  | 'attr';

export interface CodeToken {
  type: TokenType;
  text: string;
}

const SWIFT_KEYWORDS = new Set([
  'actor',
  'any',
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'continue',
  'default',
  'defer',
  'deinit',
  'do',
  'else',
  'enum',
  'extension',
  'fallthrough',
  'false',
  'fileprivate',
  'final',
  'for',
  'func',
  'get',
  'guard',
  'if',
  'import',
  'in',
  'indirect',
  'init',
  'inout',
  'internal',
  'is',
  'lazy',
  'let',
  'mutating',
  'nil',
  'nonisolated',
  'nonmutating',
  'open',
  'operator',
  'optional',
  'override',
  'private',
  'protocol',
  'public',
  'repeat',
  'required',
  'rethrows',
  'return',
  'self',
  'Self',
  'set',
  'some',
  'static',
  'struct',
  'subscript',
  'super',
  'switch',
  'throw',
  'throws',
  'true',
  'try',
  'typealias',
  'unowned',
  'var',
  'weak',
  'where',
  'while',
  'willSet',
  'didSet',
]);

const KOTLIN_KEYWORDS = new Set([
  'abstract',
  'actual',
  'annotation',
  'as',
  'break',
  'by',
  'catch',
  'class',
  'companion',
  'const',
  'constructor',
  'continue',
  'crossinline',
  'data',
  'delegate',
  'do',
  'else',
  'enum',
  'expect',
  'external',
  'false',
  'final',
  'finally',
  'for',
  'fun',
  'get',
  'if',
  'import',
  'in',
  'infix',
  'init',
  'inline',
  'inner',
  'interface',
  'internal',
  'is',
  'it',
  'lateinit',
  'noinline',
  'null',
  'object',
  'open',
  'operator',
  'out',
  'override',
  'package',
  'private',
  'protected',
  'public',
  'reified',
  'return',
  'sealed',
  'set',
  'super',
  'suspend',
  'tailrec',
  'this',
  'throw',
  'true',
  'try',
  'typealias',
  'typeof',
  'val',
  'value',
  'var',
  'vararg',
  'when',
  'where',
  'while',
]);

export function detectLanguage(code: string, fallback: 'swift' | 'kotlin'): CodeLanguage {
  if (fallback === 'kotlin') {
    const trimmed = code.trimStart();
    if (trimmed.startsWith('<?xml') || trimmed.startsWith('<!--') || /^<[A-Za-z][A-Za-z0-9._-]*[\s>]/.test(trimmed)) {
      return 'xml';
    }
  }
  return fallback;
}

function tokenizeXmlLines(code: string): CodeToken[][] {
  const lines = code.split('\n');
  let inComment = false;

  return lines.map((line) => {
    const tokens: CodeToken[] = [];
    let i = 0;

    while (i < line.length) {
      if (inComment) {
        const end = line.indexOf('-->', i);
        if (end === -1) {
          tokens.push({ type: 'comment', text: line.slice(i) });
          i = line.length;
        } else {
          tokens.push({ type: 'comment', text: line.slice(i, end + 3) });
          i = end + 3;
          inComment = false;
        }
        continue;
      }

      if (line.startsWith('<!--', i)) {
        const end = line.indexOf('-->', i + 4);
        if (end === -1) {
          tokens.push({ type: 'comment', text: line.slice(i) });
          inComment = true;
          i = line.length;
        } else {
          tokens.push({ type: 'comment', text: line.slice(i, end + 3) });
          i = end + 3;
        }
        continue;
      }

      if (line[i] === '"') {
        let j = i + 1;
        while (j < line.length && line[j] !== '"') {
          if (line[j] === '\\') j++;
          j++;
        }
        if (j < line.length) j++;
        tokens.push({ type: 'string', text: line.slice(i, j) });
        i = j;
        continue;
      }

      const tagMatch = line.slice(i).match(/^<\/?[A-Za-z_][A-Za-z0-9._:-]*/);
      if (tagMatch) {
        tokens.push({ type: 'tag', text: tagMatch[0] });
        i += tagMatch[0].length;
        continue;
      }

      if (line.startsWith('/>', i) || line[i] === '>') {
        const sym = line.startsWith('/>', i) ? '/>' : '>';
        tokens.push({ type: 'tag', text: sym });
        i += sym.length;
        continue;
      }

      const attrMatch = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9._:-]*(?==)/);
      if (attrMatch) {
        tokens.push({ type: 'attr', text: attrMatch[0] });
        i += attrMatch[0].length;
        continue;
      }

      let j = i + 1;
      while (
        j < line.length &&
        line[j] !== '<' &&
        line[j] !== '>' &&
        line[j] !== '"' &&
        !(line[j] === '/' && line[j + 1] === '>') &&
        !/^[A-Za-z_][A-Za-z0-9._:-]*=/.test(line.slice(j))
      ) {
        j++;
      }
      tokens.push({ type: 'plain', text: line.slice(i, j) });
      i = j;
    }

    return tokens;
  });
}

export function highlightCodeLines(code: string, language: CodeLanguage): CodeToken[][] {
  if (language === 'xml') {
    return tokenizeXmlLines(code);
  }

  const keywords = language === 'swift' ? SWIFT_KEYWORDS : KOTLIN_KEYWORDS;
  const lines = code.split('\n');
  let blockCommentDepth = 0;
  let inTripleQuote = false;

  return lines.map((line) => {
    const tokens: CodeToken[] = [];
    let i = 0;

    while (i < line.length) {
      // Multi-line block comment continuation (Swift & Kotlin both support nested /* */)
      if (blockCommentDepth > 0) {
        const start = i;
        while (i < line.length && blockCommentDepth > 0) {
          if (line[i] === '/' && line[i + 1] === '*') {
            blockCommentDepth++;
            i += 2;
          } else if (line[i] === '*' && line[i + 1] === '/') {
            blockCommentDepth--;
            i += 2;
          } else {
            i++;
          }
        }
        tokens.push({ type: 'comment', text: line.slice(start, i) });
        continue;
      }

      // Multi-line triple-quoted string continuation
      if (inTripleQuote) {
        const end = line.indexOf('"""', i);
        if (end === -1) {
          tokens.push({ type: 'string', text: line.slice(i) });
          i = line.length;
        } else {
          tokens.push({ type: 'string', text: line.slice(i, end + 3) });
          i = end + 3;
          inTripleQuote = false;
        }
        continue;
      }

      // Single-line comment
      if (line[i] === '/' && line[i + 1] === '/') {
        tokens.push({ type: 'comment', text: line.slice(i) });
        i = line.length;
        continue;
      }

      // Block comment start
      if (line[i] === '/' && line[i + 1] === '*') {
        const start = i;
        blockCommentDepth = 1;
        i += 2;
        while (i < line.length && blockCommentDepth > 0) {
          if (line[i] === '/' && line[i + 1] === '*') {
            blockCommentDepth++;
            i += 2;
          } else if (line[i] === '*' && line[i + 1] === '/') {
            blockCommentDepth--;
            i += 2;
          } else {
            i++;
          }
        }
        tokens.push({ type: 'comment', text: line.slice(start, i) });
        continue;
      }

      // Triple-quoted string start
      if (line.startsWith('"""', i)) {
        const end = line.indexOf('"""', i + 3);
        if (end === -1) {
          tokens.push({ type: 'string', text: line.slice(i) });
          inTripleQuote = true;
          i = line.length;
        } else {
          tokens.push({ type: 'string', text: line.slice(i, end + 3) });
          i = end + 3;
        }
        continue;
      }

      // Double-quoted string
      if (line[i] === '"') {
        let j = i + 1;
        while (j < line.length && line[j] !== '"') {
          if (line[j] === '\\' && j + 1 < line.length) {
            j += 2;
          } else {
            j++;
          }
        }
        if (j < line.length) j++;
        tokens.push({ type: 'string', text: line.slice(i, j) });
        i = j;
        continue;
      }

      // Single-quoted char literal (Kotlin)
      if (language === 'kotlin' && line[i] === "'") {
        let j = i + 1;
        while (j < line.length && line[j] !== "'") {
          if (line[j] === '\\' && j + 1 < line.length) j += 2;
          else j++;
        }
        if (j < line.length) j++;
        tokens.push({ type: 'string', text: line.slice(i, j) });
        i = j;
        continue;
      }

      // Annotations / attributes (@Composable, @Observable, @State, @MainActor, etc.)
      if (line[i] === '@') {
        const match = line.slice(i).match(/^@[A-Za-z_][A-Za-z0-9_:]*/);
        if (match) {
          tokens.push({ type: 'annotation', text: match[0] });
          i += match[0].length;
          continue;
        }
      }

      // Swift compiler directives (#Preview, #if, #available)
      if (language === 'swift' && line[i] === '#') {
        const match = line.slice(i).match(/^#[A-Za-z_][A-Za-z0-9_]*/);
        if (match) {
          tokens.push({ type: 'annotation', text: match[0] });
          i += match[0].length;
          continue;
        }
      }

      // Numbers
      if (
        /[0-9]/.test(line[i]) &&
        (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))
      ) {
        const numMatch = line
          .slice(i)
          .match(/^(?:0x[0-9a-fA-F_]+|0b[01_]+|[0-9][0-9_]*(?:\.[0-9][0-9_]*)?(?:[eE][+-]?[0-9_]+)?[fFdDlLuU]?)/);
        if (numMatch) {
          tokens.push({ type: 'number', text: numMatch[0] });
          i += numMatch[0].length;
          continue;
        }
      }

      // Identifiers, keywords, types, functions
      if (/[A-Za-z_]/.test(line[i])) {
        const idMatch = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
        if (idMatch) {
          const word = idMatch[0];
          const nextNonSpace = line.slice(i + word.length).match(/^\s*([({<])/)?.[1];
          let type: TokenType = 'plain';

          if (keywords.has(word)) {
            type = 'keyword';
          } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
            type = 'type';
          } else if (nextNonSpace === '(' || (language === 'kotlin' && nextNonSpace === '{')) {
            type = 'function';
          }

          tokens.push({ type, text: word });
          i += word.length;
          continue;
        }
      }

      // Whitespace or punctuation
      let j = i + 1;
      while (
        j < line.length &&
        !/[A-Za-z0-9_@#"/'`]/.test(line[j]) &&
        !(line[j] === '/' && (line[j + 1] === '/' || line[j + 1] === '*'))
      ) {
        j++;
      }
      tokens.push({ type: 'plain', text: line.slice(i, j) });
      i = j;
    }

    return tokens;
  });
}

export interface InlineSegment {
  kind: 'text' | 'code' | 'bold';
  text: string;
}

/**
 * Splits prose containing inline `code` and **bold** spans into typed segments.
 */
export function parseInlineSegments(text: string): InlineSegment[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  const result: InlineSegment[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      result.push({ kind: 'code', text: part.slice(1, -1) });
    } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      result.push({ kind: 'bold', text: part.slice(2, -2) });
    } else {
      result.push({ kind: 'text', text: part });
    }
  }
  return result;
}

