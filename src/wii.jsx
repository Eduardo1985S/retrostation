import { useEffect, useRef, useState } from 'react';

/*
  Wii na mesma página.
  O motor é o Dolphin compilado pra WebAssembly (projeto wasm-dolphin,
  GPLv2+). Ele exige Chrome de desktop, WebGPU e SharedArrayBuffer
  (headers COOP/COEP, já configurados no vercel.json com
  COEP credentialless pra não quebrar as fotos e o EmulatorJS).
  Este painel confere o aparelho e recebe a imagem do disco do usuário;
  o arquivo fica só no aparelho, igual aos outros consoles.
*/
const DISC_EXTS = ['iso', 'wbfs', 'rvz', 'ciso', 'gcz', 'wia', 'dol', 'gcm'];

function checkCapabilities() {
  if (typeof window === 'undefined') return [];
  const ua = navigator.userAgent || '';
  const isChromium = /Chrome|Chromium|Edg\//.test(ua) && !/OPR\//.test(ua);
  const isMobile = /Android|iPhone|iPad|Mobile/.test(ua);
  return [
    { label: 'Chrome/Chromium de desktop', ok: isChromium && !isMobile, hint: 'O motor do Wii só roda bem em Chrome de computador.' },
    { label: 'WebGPU', ok: Boolean(navigator.gpu), hint: 'Sem WebGPU, a apresentação do jogo não funciona.' },
    { label: 'SharedArrayBuffer (isolamento)', ok: Boolean(window.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined'), hint: 'Precisa dos headers COOP/COEP que o site já manda.' },
    { label: 'Vários núcleos de CPU', ok: (navigator.hardwareConcurrency || 0) >= 4, hint: `${navigator.hardwareConcurrency || '?'} núcleos detectados; 4+ é o confortável.` },
  ];
}

export function WiiPanel() {
  const [caps, setCaps] = useState([]);
  const [disc, setDisc] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => { setCaps(checkCapabilities()); }, []);

  useEffect(() => {
    const onDisc = (e) => pickDisc(e.detail);
    window.addEventListener('retrostation:wii-disc', onDisc);
    return () => window.removeEventListener('retrostation:wii-disc', onDisc);
  }, []);

  const ready = caps.length > 0 && caps.every((c) => c.ok);

  const pickDisc = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!DISC_EXTS.includes(ext)) {
      setError(`Formato .${ext || '?'} não é imagem de disco de Wii/GameCube. Use ${DISC_EXTS.map((e) => `.${e}`).join(', ')}.`);
      setDisc(null);
      return;
    }
    setError('');
    setDisc(file);
  };

  return (
    <section id="wii" className="wii-panel" aria-label="Nintendo Wii e GameCube">
      <div className="consoles-head">
        <h2>Nintendo Wii <span className="badge experimental">Experimental</span></h2>
        <span>
          Na mesma página, sem sair daqui. O motor é o Dolphin em WebAssembly:
          funciona em Chrome de desktop, GameCube está mais maduro que Wii e
          ainda não há Wii Remote — jogo de movimento não responde.
          A imagem do disco é sua e fica só no seu aparelho.
        </span>
      </div>

      <ul className="wii-caps">
        {caps.map((c) => (
          <li key={c.label} className={c.ok ? 'ok' : 'missing'}>
            <strong>{c.ok ? '✓' : '✗'} {c.label}</strong>
            <span>{c.hint}</span>
          </li>
        ))}
      </ul>

      <div className="wii-stage">
        {disc ? (
          <>
            <strong>{disc.name}</strong>
            <span>
              {(disc.size / (1024 * 1024)).toFixed(0)} MB · disco reconhecido e guardado só neste aparelho.
              {ready
                ? ' Seu navegador passa nos requisitos — o motor Dolphin entra aqui na próxima etapa da integração.'
                : ' Mas este navegador não passa nos requisitos acima; abra no Chrome de um computador.'}
            </span>
          </>
        ) : (
          <>
            <strong>Nenhum disco carregado</strong>
            <span>Escolha a imagem do seu jogo de Wii ou GameCube (.iso, .wbfs, .rvz, .ciso).</span>
          </>
        )}
        <button type="button" className="primary" onClick={() => fileRef.current?.click()}>
          Escolher disco de Wii/GameCube
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          accept={DISC_EXTS.map((e) => `.${e}`).join(',')}
          onChange={(e) => { pickDisc(e.target.files?.[0]); e.target.value = ''; }}
        />
        {error && <span className="wii-error">{error}</span>}
      </div>
    </section>
  );
}
