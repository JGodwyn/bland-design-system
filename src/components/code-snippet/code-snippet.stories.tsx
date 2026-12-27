import { useState, type ReactNode } from 'react';
import type { Story } from '../../../playground/story';
import { CodeSnippet, type CodeSnippetFile, type CodeSnippetSwitcher } from './CodeSnippet';
import { CodeText, type CodeTextSize } from './CodeText';

// Figma's sample code.
const python = `# Import the necessary modules
import datetime
import json

# Define an exception for invalid SKU numbers
class InvalidSKUException(Exception):
    pass
# Define a class for product items
class Product:
    def __init__(self, sku: str, name: str, price: float, quantity: int):
        self.sku = sku
        self.name = name
        self.price = price
        self.quantity = quantity

    def update_quantity(self, change: int):
        """
        Update the quantity of the product item.

        Args:
            change (int): The change in quantity
        """
        self.quantity += change

# Define a class for the inventory system
class InventorySystem:
    def __init__(self):
        self.products = {}  # Mapping of SKU to Product

    def add_product(self, sku: str, name: str, price: float, quantity: int):
        """
        Add a new product item to the inventory.
        """
        self.products[sku] = Product(sku, name, price, quantity)
`;

const javascript = `// Define a class for product items
class Product {
  constructor(sku, name, price, quantity) {
    this.sku = sku;
    this.name = name;
    this.price = price;
    this.quantity = quantity;
  }

  updateQuantity(change) {
    this.quantity += change;
  }
}
`;

const short = `import { CodeSnippet } from 'bland-ui';

function Example() {
  return <CodeSnippet code="print('hello')" />;
}
`;

const keywords =
  /^(import|from|export|class|def|pass|return|function|const|let|new|constructor|if|else|for|in|of)$/;

/**
 * A stand-in highlighter for the story, so the Code colors show (Bland ships none; projects bring Shiki, Prism or
 * highlight.js). It marks comments, strings, keywords and the names after def, class and function.
 */
function demoHighlight(code: string): ReactNode {
  const out: ReactNode[] = [];
  const re = /("""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'|`[^`]*`)|((?:#|\/\/)[^\n]*)|([A-Za-z_]\w*)/g;
  let last = 0;
  let next: 'function' | null = null;
  for (const m of code.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    const [all, str, comment, word] = m;
    let token: string | null = null;
    if (str) token = 'string';
    else if (comment) token = 'comment';
    else if (word && keywords.test(word)) {
      token = 'keyword';
      next = /^(def|class|function)$/.test(word) ? 'function' : null;
    } else if (word && (next || code[at + all.length] === '(')) {
      token = 'function';
      next = null;
    }
    out.push(token ? <span key={at} data-token={token}>{all}</span> : all);
    last = at + all.length;
  }
  out.push(code.slice(last));
  return out;
}

const files: CodeSnippetFile[] = [
  { id: 'index', name: 'index.py', code: { python, javascript } },
  { id: 'auth', name: 'Authentication.js', code: { python: '# Authentication\n', javascript: '// Authentication\n' } },
  { id: 'button', name: 'Button.html', code: '<button type="button">Save</button>\n' },
  { id: 'routes', name: 'routes.py', code: '# Routes\n' },
];
const languages = [
  { id: 'python', label: 'python' },
  { id: 'javascript', label: 'javascript' },
];
const tabLanguages = [
  { id: 'python', label: 'Python' },
  { id: 'javascript', label: 'Javascript' },
];

/** Figma's frame, code-snippet/width; the snippet itself fills whatever holds it. */
// In the docs playground it narrows to the stage (a size container), so the whole snippet shows.
function Frame({ children, height }: { children: ReactNode; height?: string }) {
  return <div style={{ width: 'min(var(--code-snippet-width), 100cqi)', height }}>{children}</div>;
}

/** Reports its state, so tests/code-snippet.spec.ts can check the callbacks. */
function Controlled() {
  const [language, setLanguage] = useState('python');
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="pg-stack">
      <Frame>
        <CodeSnippet
          data-testid="controlled"
          files={files}
          languages={languages}
          language={language}
          onLanguageChange={setLanguage}
          expanded={expanded}
          onExpandedChange={setExpanded}
          highlight={demoHighlight}
        />
      </Frame>
      <output className="pg-label" data-testid="controlled-state">
        {language} {expanded ? 'expanded' : 'collapsed'}
      </output>
    </div>
  );
}

const switchers: CodeSnippetSwitcher[] = ['dropdown', 'tabs', 'pills'];
const sizes: CodeTextSize[] = ['sm', 'md', 'lg'];
const bodyType: Record<CodeTextSize, string> = {
  sm: 'var(--type-body-sm)',
  md: 'var(--type-body-md)',
  lg: 'var(--type-body-lg)',
};

export default {
  title: 'Code snippet',
  description:
    'A block of code with a copy button, and optionally line numbers, file tabs and a language switcher. For code inside a sentence, use CodeText.',
  usage: [
    'Pass `code` as a string, or as `{ [language]: string }` to offer the same code in several languages.',
    'Pass `files` to show several files, each in its own tab.',
    'Bland ships no syntax highlighter: pass `highlight` to color the code with Prism, Shiki, highlight.js or your own.',
    'Long code collapses behind Show more. Turn that off with `collapsible={false}`, or use `fullscreen` when the snippet fills a panel of its own.',
  ],
  whenToUse: [
    'People read or copy code, a command or a file.',
    'The same code exists in several languages or files.',
  ],
  whenNotToUse: [
    'For a name or a value inside a sentence, use CodeText.',
    'For text people edit, use TextArea.',
  ],
  variants: {
    props: { switcher: ['dropdown', 'tabs', 'pills'], lineNumbers: [true, false] },
    height: 560,
    render: ({ switcher, lineNumbers }) => (
      <>
        <Frame>
          <CodeSnippet code={{ javascript, python: python.split('\n').slice(0, 13).join('\n') }} languages={tabLanguages} switcher={switcher} lineNumbers={lineNumbers} highlight={demoHighlight} />
        </Frame>
        <p style={{ margin: 0, font: 'var(--type-body-lg)', color: 'var(--text-subtle)' }}>
          In a sentence, use <CodeText size="lg">CodeText</CodeText> instead.
        </p>
      </>
    ),
  },
  components: ['CodeSnippet', 'CodeText'],
  demo: {
    component: 'CodeSnippet',
    height: 544,
    args: {
      tabs: true,
      switcher: 'dropdown',
      description: 'Extra information can come here',
      copyable: true,
      actionBar: true,
      lineNumbers: true,
      collapsible: true,
      fullscreen: false,
      highlighted: true,
    },
    controls: {
      tabs: { kind: 'boolean' },
      highlighted: { kind: 'boolean' },
      description: { kind: 'text' },
      code: false,
      files: false,
      file: false,
      defaultFile: false,
      languages: false,
      language: false,
      defaultLanguage: false,
      expanded: false,
    },
    needs: {
      description: [{ prop: 'actionBar', value: true }, { prop: 'switcher', value: 'dropdown' }],
      copyable: { prop: 'actionBar', value: true },
      switcher: { prop: 'actionBar', value: true },
      collapsible: { prop: 'fullscreen', value: false },
      defaultExpanded: [{ prop: 'fullscreen', value: false }, { prop: 'collapsible', value: true }],
      showMoreLabel: [{ prop: 'fullscreen', value: false }, { prop: 'collapsible', value: true }],
      showLessLabel: [{ prop: 'fullscreen', value: false }, { prop: 'collapsible', value: true }],
      copyLabel: [{ prop: 'actionBar', value: true }, { prop: 'copyable', value: true }],
      copiedLabel: [{ prop: 'actionBar', value: true }, { prop: 'copyable', value: true }],
      filesLabel: { prop: 'tabs', value: true },
      languageLabel: { prop: 'actionBar', value: true },
    },
    render: ({ tabs, highlighted, fullscreen, ...args }) => (
      <Frame height={fullscreen ? 'var(--code-snippet-height-collapsed)' : undefined}>
        <CodeSnippet
          {...(args as object)}
          fullscreen={fullscreen}
          {...(tabs ? { files } : { code: { python, javascript } })}
          languages={languages}
          highlight={highlighted ? demoHighlight : undefined}
        />
      </Frame>
    ),
    code: ({ tabs, highlighted, ...args }) => ({
      ...args,
      ...(tabs ? { files: '<files>' } : { code: '<code>' }),
      languages: '<languages>',
      ...(highlighted ? { highlight: '<highlight>' } : {}),
    }),
  },
  render: () => (
    <>
      <div className="pg-stack">
        <span className="pg-label">Collapsed (the default): file tabs, a language dropdown with a <code>description</code>, copy, Show more</span>
        <Frame>
          <CodeSnippet
            data-testid="collapsed"
            files={files}
            languages={languages}
            description="Extra information can come here"
            highlight={demoHighlight}
          />
        </Frame>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>expanded</code>: every line, Show less</span>
        <Frame>
          <CodeSnippet
            data-testid="expanded"
            files={files}
            languages={languages}
            description="Extra information can come here"
            defaultExpanded
            highlight={demoHighlight}
          />
        </Frame>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>fullscreen</code>: square corners, fills its container and scrolls inside</span>
        <Frame height="var(--code-snippet-height-collapsed)">
          <CodeSnippet data-testid="fullscreen" files={files} languages={languages} fullscreen highlight={demoHighlight} />
        </Frame>
      </div>
      {switchers.map((switcher) => (
        <div key={switcher} className="pg-stack">
          <span className="pg-label"><code>switcher="{switcher}"</code>, no file tabs, short code</span>
          <Frame>
            <CodeSnippet
              data-testid={`switcher-${switcher}`}
              code={{ python: '# Python\nprint("hello")\n', javascript: '// Javascript\nconsole.log("hello");\n' }}
              languages={switcher === 'dropdown' ? languages : tabLanguages}
              switcher={switcher}
              highlight={demoHighlight}
            />
          </Frame>
        </div>
      ))}
      <div className="pg-stack">
        <span className="pg-label">One language shows as a label; long lines scroll sideways</span>
        <Frame>
          <CodeSnippet
            data-testid="single"
            code={'const message = "A line long enough to scroll sideways, while the line numbers stay where they are.";\n'}
            language="javascript"
            highlight={demoHighlight}
          />
        </Frame>
      </div>
      <div className="pg-stack">
        <span className="pg-label"><code>actionBar={false}</code>, no line numbers, no <code>highlight</code></span>
        <Frame>
          <CodeSnippet data-testid="plain" code={short} actionBar={false} lineNumbers={false} />
        </Frame>
      </div>
      <div className="pg-stack">
        <span className="pg-label">Keyboard focus on the copy button</span>
        <Frame>
          <div className="pg-focus">
            <CodeSnippet code={short} highlight={demoHighlight} />
          </div>
        </Frame>
      </div>
      <div className="pg-stack">
        <span className="pg-label">Controlled <code>language</code> and <code>expanded</code>; the line under it reports them</span>
        <Controlled />
      </div>
      <div className="pg-stack">
        <span className="pg-label">CodeText: <code>sm</code>, <code>md</code>, <code>lg</code>, then <code>copyable</code></span>
        {sizes.map((size) => (
          <p key={size} style={{ font: bodyType[size], color: 'var(--text-bold)', margin: 0 }}>
            Install it with <CodeText size={size}>npm install bland-ui</CodeText> and import{' '}
            <CodeText size={size} copyable data-testid={`code-text-${size}`}>
              bland-ui/tokens.css
            </CodeText>{' '}
            once.
          </p>
        ))}
      </div>
    </>
  ),
} satisfies Story;
