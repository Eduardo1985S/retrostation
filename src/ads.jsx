import { useEffect, useRef } from 'react';

/*
  Monetização (AdSense) — desligada até configurar as variáveis na Vercel:
    VITE_ADSENSE_CLIENT=ca-pub-0000000000000000
    VITE_ADSENSE_SLOT_TOP=0000000000
    VITE_ADSENSE_SLOT_BOTTOM=0000000000
  Sem essas variáveis, nenhum script de anúncio carrega e nenhum espaço
  vazio aparece na página (caixa vazia de anúncio reprova na revisão).
  Regras da casa: anúncio nunca sobre o player nem perto dos controles,
  nada de pop-under/interstitial durante o jogo.
*/
const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT;
const SLOTS = {
  top: import.meta.env.VITE_ADSENSE_SLOT_TOP,
  bottom: import.meta.env.VITE_ADSENSE_SLOT_BOTTOM,
};

let scriptLoaded = false;
function loadAdSenseScript() {
  if (scriptLoaded || !CLIENT) return;
  scriptLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
  document.head.appendChild(script);
}

export function AdSlot({ position }) {
  const slot = SLOTS[position];
  const pushed = useRef(false);

  useEffect(() => {
    if (!CLIENT || !slot || pushed.current) return;
    loadAdSenseScript();
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      /* anúncio bloqueado pelo navegador: a página segue normal */
    }
  }, [slot]);

  if (!CLIENT || !slot) return null;

  return (
    <aside className="ad-slot" aria-label="Publicidade">
      <span className="ad-label">Publicidade</span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
