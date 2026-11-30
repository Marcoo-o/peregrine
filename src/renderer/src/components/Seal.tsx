/** The logo: the pink seal with the envelope pressed into it, as in the prototype (docs/design/prototypes/desktop.html) and the icon of the phone. */
function Seal({ size = 24 }: { size?: number }): JSX.Element {
  return (
    <svg className="seal" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <path
        fill="#c9304e"
        d="M16 2.5c2 0 3 1.6 4.6 2.2 1.7.6 3.7-.2 5 1 1.2 1.3.5 3.3 1.1 5 .6 1.6 2.4 2.5 2.4 4.5s-1.8 2.9-2.4 4.5c-.6 1.7.1 3.7-1.1 5-1.3 1.2-3.3.4-5 1-1.6.6-2.6 2.2-4.6 2.2s-3-1.6-4.6-2.2c-1.7-.6-3.7.2-5-1-1.2-1.3-.5-3.3-1.1-5C4.7 18.9 2.9 18 2.9 16s1.8-2.9 2.4-4.5c.6-1.7-.1-3.7 1.1-5 1.3-1.2 3.3-.4 5-1C13 4.1 14 2.5 16 2.5z"
      />
      <path
        fill="#ffffff"
        opacity="0.45"
        fillRule="evenodd"
        d="M7.4 16a8.6 8.6 0 1 0 17.2 0a8.6 8.6 0 1 0-17.2 0zM8.6 16a7.4 7.4 0 1 0 14.8 0a7.4 7.4 0 1 0-14.8 0z"
      />
      <path fill="#ffffff" fillRule="evenodd" d="M10.3 11.8H21.7V20.2H10.3zM11.7 13.2H20.3V18.8H11.7z" />
      <path fill="#ffffff" d="M11.7 13.4L16 16.7L20.3 13.4L20.3 15.3L16 18.6L11.7 15.3z" />
    </svg>
  )
}

export default Seal
