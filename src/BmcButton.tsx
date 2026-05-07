import { useEffect, useRef } from 'react';

const BMC_URL = 'https://www.buymeacoffee.com/fiebigcx';

/**
 * Buy Me a Coffee: visible link + optional third-party button script in a *separate* node
 * (never clear the same container that holds the link, or the link vanishes on effect cleanup).
 */
export function BmcButton() {
  const scriptHostRef = useRef<HTMLDivElement>(null);
  const triedScript = useRef(false);

  useEffect(() => {
    const el = scriptHostRef.current;
    if (triedScript.current || !el) return;
    triedScript.current = true;
    const s = document.createElement('script');
    s.type = 'text/javascript';
    s.src = 'https://cdnjs.buymeacoffee.com/1.0.0/button.prod.min.js';
    s.async = true;
    s.setAttribute('data-name', 'bmc-button');
    s.setAttribute('data-slug', 'fiebigcx');
    s.setAttribute('data-color', '#000000');
    s.setAttribute('data-emoji', '☕');
    s.setAttribute('data-font', 'Lato');
    s.setAttribute('data-text', 'Buy me a coffee');
    s.setAttribute('data-outline-color', '#ffffff');
    s.setAttribute('data-font-color', '#ffffff');
    s.setAttribute('data-coffee-color', '#FFDD00');
    el.appendChild(s);
    return () => {
      el.replaceChildren();
      triedScript.current = false;
    };
  }, []);

  return (
    <div className="bmc-wrap">
      <a
        className="bmc-styled-link"
        href={BMC_URL}
        target="_blank"
        rel="noreferrer"
        title="Support on Buy Me a Coffee"
      >
        <span className="bmc-emoji" aria-hidden>
          ☕
        </span>
        <span>Buy me a coffee</span>
      </a>
      <div ref={scriptHostRef} className="bmc-script-host" aria-hidden="true" />
    </div>
  );
}
