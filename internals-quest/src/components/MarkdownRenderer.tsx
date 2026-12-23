import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

// react-markdown never renders raw HTML from the source, so lesson files can't inject markup.
export default function MarkdownRenderer({ text }: { text: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="scroll-x">
              <table>{children}</table>
            </div>
          ),
          pre: ({ children }) => <pre className="code">{children}</pre>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}
