import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function MarkdownContent({ content }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ alt }) => <span>{alt || 'Image omitted'}</span>,
        }}
      >
        {typeof content === 'string' ? content : ''}
      </ReactMarkdown>
    </div>
  )
}
