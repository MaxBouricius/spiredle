// Player characters (combat sprites from the wiki) and a stand-in shape for pictures that can't load.

const img = (file) => `https://slaythespire.wiki.gg/images/${file}`

export const HEROES = [
  { id: 'ironclad', name: 'Ironclad', hp: 80, image: img('StS2_Ironclad.png') },
  { id: 'silent', name: 'Silent', hp: 70, image: img('StS2_Silent.png') },
  { id: 'defect', name: 'Defect', hp: 75, image: img('StS2_Defect.png') },
  { id: 'regent', name: 'Regent', hp: 75, image: img('StS2_Regent.png') },
  { id: 'necrobinder', name: 'Necrobinder', hp: 66, image: img('StS2_Necrobinder.png') },
]

/** Stand-in shape for a sprite that can't load. */
export function Blob({ eyes = true }) {
  return (
    <svg className="sprite-blob" viewBox="0 0 160 160" aria-hidden>
      <path d="M30 150 C 10 110 20 50 70 30 C 120 10 150 60 140 110 C 135 140 120 150 110 150 Z" fill="#3a2a40" />
      {eyes && <circle cx="70" cy="70" r="8" fill="#ff6b5a" />}
      {eyes && <circle cx="100" cy="66" r="8" fill="#ff6b5a" />}
    </svg>
  )
}
