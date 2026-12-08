import { Fragment, type ReactNode } from 'react'

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

/** Emails passam a links mailto. */
function withEmailLinks(text: string, key: string): ReactNode[] {
  const parts: ReactNode[] = []
  let last = 0

  for (const match of text.matchAll(EMAIL)) {
    const index = match.index ?? 0
    if (index > last) parts.push(text.slice(last, index))
    parts.push(
      <a key={`${key}-${index}`} href={`mailto:${match[0]}`} className="text-rede-yellow underline">
        {match[0]}
      </a>,
    )
    last = index + match[0].length
  }

  if (last < text.length) parts.push(text.slice(last))

  return parts
}

/**
 * Texto do painel (Personalizar > Film Commission), sem HTML: Enter muda de
 * linha, **texto** fica destacado a amarelo e os emails viram links.
 */
export function RichText({ text }: { text: string }) {
  const lines = text.trim().split(/\r?\n/)

  return (
    <>
      {lines.map((line, lineIndex) => (
        <Fragment key={lineIndex}>
          {lineIndex > 0 && <br />}
          {line.split(/\*\*(.+?)\*\*/g).map((part, partIndex) =>
            partIndex % 2 === 1 ? (
              <span key={partIndex} className="font-bold text-rede-yellow">
                {withEmailLinks(part, `${lineIndex}-${partIndex}`)}
              </span>
            ) : (
              <Fragment key={partIndex}>{withEmailLinks(part, `${lineIndex}-${partIndex}`)}</Fragment>
            ),
          )}
        </Fragment>
      ))}
    </>
  )
}

/** Titulos: so as mudancas de linha contam. */
export function TitleLines({ text }: { text: string }) {
  return (
    <>
      {text
        .trim()
        .split(/\r?\n/)
        .map((line, index) => (
          <Fragment key={index}>
            {index > 0 && <br />}
            {line}
          </Fragment>
        ))}
    </>
  )
}

export const hasText = (value: string) => value.trim().length > 0
