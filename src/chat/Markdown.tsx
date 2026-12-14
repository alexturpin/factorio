import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { allowedLink } from "./messages"

export default function Markdown({ text }: { text: string }) {
  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      urlTransform={(url) => allowedLink(url)}
      components={{
        a: ({ href, children }) =>
          href ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ) : (
            <>{children}</>
          ),
        img: ({ alt }) => <>{alt}</>,
      }}
    >
      {text}
    </ReactMarkdown>
  )
}
