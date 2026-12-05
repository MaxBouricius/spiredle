import { useMemo, useRef, useState } from 'react'

/** Text box with a filtered dropdown of enemy names. */
export default function GuessInput({ pool, guessedIds, onGuess, disabled }) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase()
    if (!q) return []
    return pool
      .filter((e) => !guessedIds.includes(e.id) && e.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.toLowerCase().indexOf(q) - b.name.toLowerCase().indexOf(q) || a.name.localeCompare(b.name))
      .slice(0, 8)
  }, [text, pool, guessedIds])

  const submit = (enemy) => {
    if (!enemy) return
    onGuess(enemy)
    setText('')
    setActive(0)
    inputRef.current?.focus()
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, matches.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      submit(matches[active])
    } else if (e.key === 'Escape') {
      setText('')
    }
  }

  return (
    <div className="guess-input">
      <input
        ref={inputRef}
        autoFocus
        disabled={disabled}
        value={text}
        placeholder={disabled ? '' : 'Type an enemy name…'}
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
        aria-label="Guess an enemy"
      />
      {matches.length > 0 && (
        <ul className="suggestions" role="listbox">
          {matches.map((e, i) => (
            <li
              key={e.id}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(ev) => {
                ev.preventDefault()
                submit(e)
              }}
            >
              <img src={e.image} alt="" loading="lazy" onError={(ev) => (ev.currentTarget.style.visibility = 'hidden')} />
              <span>{e.name}</span>
              <span className="muted small">{e.type}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
