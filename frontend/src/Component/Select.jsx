import { useEffect, useId, useRef, useState } from "react";

const LIST_HEIGHT = 320;

/**
 * A dropdown that matches the rest of the interface. Focus stays on the button, and the
 * keyboard works as in a native select: arrows, Home, End, Enter, Escape and typing a name.
 * Name it with `label`, or with `labelledBy` when the page already shows a label.
 */
export default function Select({ label, labelledBy, options, value, onChange }) {
  const id = useId();
  const button = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Math.max(0, options.findIndex(([v]) => v === value));

  useEffect(() => {
    if (open) list.current.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const show = () => {
    const { top, bottom } = button.current.getBoundingClientRect();
    const below = window.innerHeight - bottom;
    setUp(below < LIST_HEIGHT + 16 && top > below);
    setActive(selected);
    setOpen(true);
    button.current.focus();
  };

  const choose = (i) => {
    setOpen(false);
    if (options[i] && options[i][0] !== value) onChange(options[i][0]);
  };

  const findTyped = (key) => {
    const now = Date.now();
    const text = (now - typed.current.at < 700 ? typed.current.text : "") + key.toLowerCase();
    typed.current = { text, at: now };
    const i = options.findIndex(([, name]) => name.toLowerCase().startsWith(text));
    if (i >= 0) setActive(i);
  };

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.key.length === 1 && (e.key !== " " || (open && Date.now() - typed.current.at < 700));
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      else if (typing) { show(); findTyped(e.key); }
      return;
    }
    const last = options.length - 1;
    const moves = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
    if (typing) { e.preventDefault(); findTyped(e.key); }
    else if (e.key in moves) { e.preventDefault(); setActive(moves[e.key]); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    else if (e.key === "Tab") choose(active);
  };

  return (
    <div className="select">
      <button
        ref={button}
        type="button"
        role="combobox"
        className="select-button"
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span>{options[selected]?.[1]}</span>
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
      </button>
      {open && (
        // Keeping the mouse press from moving focus lets the button's blur mean "clicked elsewhere".
        <div className={up ? "select-menu up" : "select-menu"} onMouseDown={(e) => e.preventDefault()}>
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} aria-labelledby={labelledBy} style={{ maxHeight: LIST_HEIGHT }}>
            {options.map(([v, name], i) => (
              <li key={v} id={`${id}-${i}`} role="option" aria-selected={i === selected}
                className={i === active ? "active" : undefined}
                onPointerMove={() => i !== active && setActive(i)} onClick={() => choose(i)}>
                {name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
