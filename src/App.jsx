import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdSlot } from './ads.jsx';
import { WiiPanel } from './wii.jsx';

// status: ready = jogável agora · experimental = core existe, mas exige
// threads/BIOS e pode falhar · soon = ainda sem core viável no navegador
const SYSTEMS = [
  { core: 'snes', label: 'Super Nintendo', short: 'SNES', art: 'home', hue: 265, status: 'ready', exts: ['sfc', 'smc', 'fig', 'swc'] },
  { core: 'segaMD', label: 'Mega Drive', short: 'Genesis', art: 'home', hue: 220, status: 'ready', exts: ['md', 'gen', 'smd'] },
  { core: 'psx', label: 'PlayStation', short: 'PS1', art: 'disc', hue: 210, status: 'ready', exts: ['cue', 'chd', 'pbp'] },
  { core: 'n64', label: 'Nintendo 64', short: 'N64', art: 'home', hue: 160, status: 'ready', exts: ['n64', 'z64', 'v64'] },
  { core: 'gba', label: 'Game Boy Advance', short: 'GBA', art: 'handheld', hue: 255, status: 'ready', exts: ['gba'] },
  { core: 'psp', label: 'PSP', short: 'PlayStation Portable', art: 'handheld', hue: 200, status: 'experimental', exts: ['cso'] },
  { core: 'nds', label: 'Nintendo DS', short: 'NDS', art: 'dual', hue: 190, status: 'ready', exts: ['nds'] },
  { core: 'arcade', label: 'Neo Geo / Arcade', short: 'Arcade', art: 'arcade', hue: 350, status: 'ready', exts: [] },
  { core: 'ps2', label: 'PlayStation 2', short: 'Experimental', art: 'disc', hue: 230, status: 'soon', exts: [] },
  { core: 'wii', label: 'Nintendo Wii', short: 'Dolphin WASM', art: 'disc', hue: 195, status: 'experimental', panel: true, exts: [], note: 'Wii entrou na grade como "em breve": já existe um Dolphin compilado pra WebAssembly (wasm-dolphin), mas ele é experimental, roda só em Chrome de desktop com WebGPU e ainda não tem Wii Remote — ou seja, jogo de movimento não funciona. A integração vai ser um piloto separado pra não quebrar os consoles que já jogam.' },
  { core: 'atari2600', label: 'Atari 2600', short: 'Atari', art: 'home', hue: 28, status: 'ready', exts: ['a26'] },
  { core: 'nes', label: 'Nintendinho', short: 'NES', art: 'home', hue: 0, status: 'ready', exts: ['nes', 'fds', 'unif'] },
  { core: 'segaMS', label: 'Master System', short: 'Sega', art: 'home', hue: 215, status: 'ready', exts: ['sms'] },
  { core: 'segaSaturn', label: 'Sega Saturn', short: 'Saturn', art: 'disc', hue: 240, status: 'experimental', exts: [] },
  { core: 'segaGG', label: 'Game Gear', short: 'Sega', art: 'handheld', hue: 205, status: 'ready', exts: ['gg'] },
  { core: 'gb', label: 'Game Boy Color', short: 'GB / GBC', art: 'handheld', hue: 130, status: 'ready', exts: ['gb', 'gbc'] },
  { core: 'segaCD', label: 'Sega CD', short: 'Mega CD', art: 'disc', hue: 275, status: 'experimental', exts: [] },
  { core: 'c64', label: 'Commodore 64', short: 'C64', art: 'keyboard', hue: 35, status: 'ready', exts: ['d64', 't64', 'prg', 'crt'] },
  { core: 'msx', label: 'MSX', short: 'Em estudo', art: 'keyboard', hue: 175, status: 'soon', exts: [] },
];

const STATUS_LABEL = { ready: 'Jogável', experimental: 'Experimental', soon: 'Em breve' };

// Fotos reais dos consoles, hospedadas no Wikimedia Commons (créditos em CREDITOS.md).
const CONSOLE_IMAGES = {
  snes: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Nintendo-Super-NES-Console-FL.jpg/960px-Nintendo-Super-NES-Console-FL.jpg?utm_source=en.wikibooks.org&utm_campaign=imageinfo&utm_content=thumbnail',
  segaMD: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/MiNe-M_100-6588U_%2848881026217%29.jpg/1280px-MiNe-M_100-6588U_%2848881026217%29.jpg?utm_source=en.wikibooks.org&utm_campaign=index&utm_content=thumbnail',
  psx: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/PlayStation-SCPH-1000-with-Controller.jpg/1920px-PlayStation-SCPH-1000-with-Controller.jpg',
  n64: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Nintendo-64-Console-FL.jpg/960px-Nintendo-64-Console-FL.jpg?utm_source=en.wikibooks.org&utm_campaign=imageinfo&utm_content=thumbnail',
  gba: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Nintendo-Game-Boy-Advance-White-FL.jpg/960px-Nintendo-Game-Boy-Advance-White-FL.jpg?utm_source=en.wikibooks.org&utm_campaign=index&utm_content=thumbnail',
  psp: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Psp-1000.jpg/1280px-Psp-1000.jpg',
  nds: 'https://upload.wikimedia.org/wikipedia/commons/d/d6/Nintendo_DS_Lite_side.jpg',
  arcade: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Neo-Geo-AES-BL.jpg/960px-Neo-Geo-AES-BL.jpg?utm_source=en.wikibooks.org&utm_campaign=index&utm_content=thumbnail',
  ps2: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/PS2-Versions.jpg/1280px-PS2-Versions.jpg',
  wii: 'https://upload.wikimedia.org/wikipedia/commons/7/76/Wii_Wiimotew.jpg?utm_source=es.wikibooks.org&utm_campaign=index&utm_content=thumbnail_unscaled',
  atari2600: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Atari-2600-Light-Sixer-FL.jpg/1280px-Atari-2600-Light-Sixer-FL.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail',
  nes: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/NES-Console-Set.png/500px-NES-Console-Set.png?utm_source=fr.wikibooks.org&utm_campaign=parser&utm_content=thumbnail',
  segaMS: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Sega-Master-System-Console-FL.jpg/960px-Sega-Master-System-Console-FL.jpg?utm_source=en.wikibooks.org&utm_campaign=imageinfo&utm_content=thumbnail',
  segaSaturn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Sega-Saturn-JP-Console-Mk1-03.jpg/960px-Sega-Saturn-JP-Console-Mk1-03.jpg?utm_source=en.wikibooks.org&utm_campaign=index&utm_content=thumbnail',
  segaGG: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Sega-Game-Gear-Handheld-01.jpg/960px-Sega-Game-Gear-Handheld-01.jpg?utm_source=en.wikibooks.org&utm_campaign=imageinfo&utm_content=thumbnail',
  gb: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/Nintendo-Game-Boy-Color-FL.png/960px-Nintendo-Game-Boy-Color-FL.png',
  segaCD: 'https://upload.wikimedia.org/wikipedia/commons/d/dd/Sega_Multi_Mega.jpg',
  c64: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Commodore64.jpg/960px-Commodore64.jpg',
  msx: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Sony_HitBit_HB-10P_%28White_Background%29.jpg/1280px-Sony_HitBit_HB-10P_%28White_Background%29.jpg',
};

const EXT_TO_CORE = Object.fromEntries(
  SYSTEMS.flatMap((s) => s.exts.map((ext) => [ext, s.core])),
);

function detectCore(fileName) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  return EXT_TO_CORE[ext] || null;
}

function systemLabel(core) {
  return SYSTEMS.find((s) => s.core === core)?.label || core;
}

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/* Arte original em SVG por tipo de aparelho — sem foto/logo de fabricante.
   Pra trocar por foto depois, basta renderizar <img> aqui no lugar do SVG. */
function ConsoleArt({ system }) {
  const c = `hsl(${system.hue} 75% 62%)`;
  const dark = `hsl(${system.hue} 45% 22%)`;
  const common = { fill: 'none', stroke: c, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <svg viewBox="0 0 200 120" className="console-art" aria-hidden="true">
      <circle cx="168" cy="24" r="34" fill={c} opacity="0.14" />
      <circle cx="26" cy="102" r="26" fill={c} opacity="0.1" />
      {system.art === 'handheld' && (
        <g>
          <rect x="42" y="34" width="116" height="56" rx="26" fill={dark} stroke={c} strokeWidth="3" />
          <rect x="76" y="45" width="48" height="34" rx="4" fill={c} opacity="0.35" />
          <path d="M58 56v12M52 62h12" {...common} />
          <circle cx="140" cy="57" r="4" fill={c} /><circle cx="149" cy="66" r="4" fill={c} opacity="0.6" />
        </g>
      )}
      {system.art === 'dual' && (
        <g>
          <rect x="58" y="18" width="84" height="42" rx="7" fill={dark} stroke={c} strokeWidth="3" />
          <rect x="70" y="26" width="60" height="26" rx="3" fill={c} opacity="0.35" />
          <rect x="52" y="64" width="96" height="42" rx="7" fill={dark} stroke={c} strokeWidth="3" />
          <rect x="70" y="72" width="60" height="26" rx="3" fill={c} opacity="0.22" />
        </g>
      )}
      {system.art === 'arcade' && (
        <g>
          <path d="M68 108V30l14-14h44l10 22v70" fill={dark} stroke={c} strokeWidth="3" strokeLinejoin="round" />
          <rect x="80" y="28" width="44" height="34" rx="4" fill={c} opacity="0.35" />
          <path d="M76 78h52" {...common} />
          <circle cx="88" cy="90" r="5" fill={c} /><circle cx="108" cy="90" r="5" fill={c} opacity="0.6" />
          <path d="M120 84v-12" {...common} /><circle cx="120" cy="69" r="5" fill={c} />
        </g>
      )}
      {system.art === 'disc' && (
        <g>
          <rect x="38" y="66" width="124" height="30" rx="9" fill={dark} stroke={c} strokeWidth="3" />
          <circle cx="100" cy="52" r="34" fill={dark} stroke={c} strokeWidth="3" />
          <circle cx="100" cy="52" r="20" fill="none" stroke={c} strokeWidth="2" opacity="0.55" />
          <circle cx="100" cy="52" r="6" fill={c} />
          <circle cx="146" cy="81" r="4" fill={c} />
        </g>
      )}
      {system.art === 'keyboard' && (
        <g>
          <rect x="34" y="48" width="132" height="48" rx="9" fill={dark} stroke={c} strokeWidth="3" />
          {[0, 1, 2].map((row) => [0, 1, 2, 3, 4, 5].map((col) => (
            <rect key={`${row}-${col}`} x={46 + col * 19} y={58 + row * 12} width="13" height="7" rx="2" fill={c} opacity={0.25 + row * 0.18} />
          )))}
        </g>
      )}
      {system.art === 'home' && (
        <g>
          <rect x="36" y="58" width="128" height="38" rx="10" fill={dark} stroke={c} strokeWidth="3" />
          <rect x="70" y="38" width="60" height="30" rx="5" fill={dark} stroke={c} strokeWidth="3" />
          <rect x="82" y="46" width="36" height="8" rx="2" fill={c} opacity="0.45" />
          <circle cx="54" cy="77" r="5" fill={c} /><circle cx="146" cy="77" r="5" fill={c} opacity="0.6" />
          <path d="M82 77h36" {...common} opacity="0.7" />
        </g>
      )}
    </svg>
  );
}

/* ---------- IndexedDB: biblioteca local (a ROM nunca sai do aparelho) ---------- */
const DB_NAME = 'retrostation-db';
const STORE = 'roms';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb(op, arg) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, op === 'getAll' ? 'readonly' : 'readwrite');
    const store = tx.objectStore(STORE);
    const req =
      op === 'put' ? store.put(arg)
      : op === 'delete' ? store.delete(arg)
      : store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export default function App() {
  const [library, setLibrary] = useState([]);
  const [siteGames, setSiteGames] = useState([]);
  const [playing, setPlaying] = useState(null); // {id, name, core, session, src?}
  const [manualCore, setManualCore] = useState('auto');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);
  const stageRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const rows = (await idb('getAll')) || [];
      rows.sort((a, b) => b.addedAt - a.addedAt);
      setLibrary(rows.map(({ blob, ...meta }) => meta));
    } catch {
      setError('Este navegador não liberou o armazenamento local (IndexedDB).');
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Jogos que vão junto do site no GitHub: public/roms/catalog.json
  useEffect(() => {
    fetch('/roms/catalog.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (!Array.isArray(rows)) return;
        setSiteGames(rows.filter((g) => g && g.file && (g.core || detectCore(g.file))));
      })
      .catch(() => {});
  }, []);

  const addFiles = useCallback(async (files) => {
    setError('');
    setNotice('');
    const list = [...files];
    if (!list.length) return;
    let lastPlayable = null;
    for (const file of list) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (['wbfs', 'rvz', 'ciso', 'gcz', 'wia', 'gcm', 'dol'].includes(ext)) {
        window.dispatchEvent(new CustomEvent('retrostation:wii-disc', { detail: file }));
        setError('');
        setNotice(`"${file.name}" é disco de Wii/GameCube — mandei pro painel do Wii aqui na mesma página.`);
        document.getElementById('wii')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        continue;
      }
      const core = manualCore !== 'auto' ? manualCore : detectCore(file.name);
      if (!core) {
        setError(
          `"${file.name}": não reconheci o sistema pela extensão. ` +
          'Escolha o console no seletor acima e tente de novo (arquivos .zip/.iso/.bin precisam dessa escolha).',
        );
        continue;
      }
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        name: file.name,
        core,
        size: file.size,
        addedAt: Date.now(),
        blob: file,
      };
      await idb('put', entry);
      lastPlayable = entry;
    }
    await refresh();
    if (lastPlayable) {
      setPlaying({ ...lastPlayable, session: Date.now() });
      setNotice(`"${lastPlayable.name}" carregado como ${systemLabel(lastPlayable.core)}. Clique na tela do jogo pra capturar o teclado.`);
    }
  }, [manualCore, refresh]);

  const play = (game) => {
    setError('');
    setPlaying({ ...game, session: Date.now() });
    requestAnimationFrame(() =>
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const remove = async (game) => {
    await idb('delete', game.id);
    if (playing?.id === game.id) setPlaying(null);
    refresh();
  };

  const playSiteGame = (game) => {
    setError('');
    setPlaying({
      id: `site:${game.file}`,
      name: game.title || game.file,
      core: game.core || detectCore(game.file),
      src: `/roms/${encodeURIComponent(game.file)}`,
      session: Date.now(),
    });
    requestAnimationFrame(() =>
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const playerSrc = useMemo(() => {
    if (!playing) return null;
    const q = new URLSearchParams({
      core: playing.core,
      name: playing.name,
      session: String(playing.session),
    });
    if (playing.src) q.set('src', playing.src);
    else q.set('id', playing.id);
    return `/player.html?${q.toString()}`;
  }, [playing]);

  const gameCount = (core) =>
    library.filter((g) => g.core === core).length +
    siteGames.filter((g) => (g.core || detectCore(g.file)) === core).length;

  const chooseSystem = (system) => {
    if (system.panel) {
      document.getElementById('wii')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (system.status === 'soon') {
      setNotice(system.note || `${system.label} ainda não tem core viável no navegador — card fica como "em breve", sem promessa falsa. Os outros já jogam.`);
      return;
    }
    setManualCore(system.core);
    setError('');
    setNotice(
      system.status === 'experimental'
        ? `${system.label} selecionado (experimental: pode pedir BIOS/threads e falhar em alguns aparelhos). Carregue o jogo abaixo.`
        : `${system.label} selecionado. Agora arraste ou escolha a ROM abaixo.`,
    );
    document.getElementById('carregar')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const goFullscreen = () => {
    const el = stageRef.current;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  return (
    <main className="page">
      <header className="hero">
        <p className="kicker">React + EmulatorJS · pronto pra Vercel</p>
        <h1>RetroStation</h1>
        <p className="sub">
          Arraste uma ROM, escolha o console se precisar e jogue direto no navegador.
          Teclado, controle USB/Bluetooth e botões na tela do celular funcionam —
          e o arquivo fica só no seu aparelho, nada é enviado pra servidor.
        </p>
      </header>

      <section className="consoles" aria-label="Consoles">
        <div className="consoles-head">
          <h2>Escolha seu console</h2>
          <span>Toque num card pra selecionar e carregar o jogo dele. O selo mostra o que já joga, o que é experimental e o que ainda vem aí.</span>
        </div>
        <div className="console-grid">
          {SYSTEMS.map((s) => {
            const count = gameCount(s.core);
            return (
              <button
                key={s.core}
                type="button"
                className={`console-card ${manualCore === s.core ? 'selected' : ''} ${s.status}`}
                onClick={() => chooseSystem(s)}
                aria-pressed={manualCore === s.core}
              >
                <span className="console-thumb" style={{ '--hue': s.hue }}>
                  <ConsoleArt system={s} />
                  {CONSOLE_IMAGES[s.core] && (
                    <img
                      className="console-photo"
                      src={CONSOLE_IMAGES[s.core]}
                      alt={`Foto do console ${s.label}`}
                      loading="lazy"
                      onError={(e) => { e.currentTarget.remove(); }}
                    />
                  )}
                  <span className={`badge ${s.status}`}>{STATUS_LABEL[s.status]}</span>
                </span>
                <strong>{s.label}</strong>
                <span className="console-short">{s.short}</span>
                <span className="console-meta">
                  {count > 0 ? `${count} ${count === 1 ? 'jogo' : 'jogos'}` : s.exts.length ? s.exts.map((e) => `.${e}`).join(' ') : 'escolha manual'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <WiiPanel />

      <AdSlot position="top" />

      <section
        id="carregar"
        className={`dropzone ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
      >
        <div>
          <strong>Arraste a ROM pra cá</strong>
          <span>ou selecione do aparelho. Ela entra na sua biblioteca local e já abre no player.</span>
        </div>
        <div className="drop-actions">
          <label className="field">
            Console
            <select value={manualCore} onChange={(e) => setManualCore(e.target.value)}>
              <option value="auto">Detectar pela extensão</option>
              {SYSTEMS.filter((s) => s.status !== 'soon' && !s.panel).map((s) => (
                <option key={s.core} value={s.core}>{s.label}{s.status === 'experimental' ? ' (experimental)' : ''}</option>
              ))}
            </select>
          </label>
          <button type="button" className="primary" onClick={() => fileRef.current?.click()}>
            Escolher ROM
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            multiple
            onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
          />
        </div>
      </section>

      {error && <p className="alert error" role="alert">{error}</p>}
      {notice && <p className="alert ok">{notice}</p>}

      <section className="stage-wrap" ref={stageRef}>
        <div className="stage-head">
          <h2>{playing ? playing.name : 'Player'}</h2>
          {playing && (
            <div className="stage-actions">
              <span className="chip">{systemLabel(playing.core)}</span>
              <button type="button" onClick={() => play(playing)}>Reiniciar</button>
              <button type="button" onClick={goFullscreen}>Tela cheia</button>
              <button type="button" onClick={() => setPlaying(null)}>Fechar jogo</button>
            </div>
          )}
        </div>
        {playing ? (
          <iframe
            key={playing.session}
            className="player"
            title={`Jogando ${playing.name}`}
            src={playerSrc}
            allow="fullscreen; gamepad; autoplay"
          />
        ) : (
          <div className="empty-stage">
            <p>Nenhum jogo aberto ainda.</p>
            <span>Carregue uma ROM acima ou escolha uma da biblioteca. Saves e save states ficam salvos neste navegador.</span>
          </div>
        )}
      </section>

      {siteGames.length > 0 && (
        <section className="library">
          <h2>Jogos do site</h2>
          <ul>
            {siteGames.map((game) => (
              <li key={game.file}>
                <div>
                  <strong>{game.title || game.file}</strong>
                  <span>{systemLabel(game.core || detectCore(game.file))}</span>
                </div>
                <div className="row-actions">
                  <button type="button" className="primary" onClick={() => playSiteGame(game)}>Jogar</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="library">
        <h2>Sua biblioteca neste aparelho</h2>
        {library.length === 0 ? (
          <p className="muted">Vazia por enquanto — a primeira ROM que você carregar fica guardada aqui pra jogar de novo sem procurar o arquivo.</p>
        ) : (
          <ul>
            {library.map((game) => (
              <li key={game.id}>
                <div>
                  <strong>{game.name}</strong>
                  <span>{systemLabel(game.core)} · {formatSize(game.size)}</span>
                </div>
                <div className="row-actions">
                  <button type="button" className="primary" onClick={() => play(game)}>Jogar</button>
                  <button type="button" onClick={() => remove(game)}>Remover</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="how">
        <article>
          <h3>Controles</h3>
          <p>Clique na tela do jogo pra o teclado responder. Controle USB ou Bluetooth é reconhecido pelo navegador; no celular, o próprio emulador mostra os botões na tela. O mapeamento dá pra ajustar no menu do player.</p>
        </article>
        <article>
          <h3>Saves</h3>
          <p>Save do cartucho e save states ficam no armazenamento deste navegador, separados por jogo. Se trocar de aparelho ou limpar os dados do site, exporte o save pelo menu do emulador antes.</p>
        </article>
        <article>
          <h3>Sem ROM embutida</h3>
          <p>O site não distribui jogos: ele só roda o arquivo que você carregar (homebrew, backup seu, etc.). PlayStation e arcade podem pedir BIOS/arquivos específicos do core.</p>
        </article>
      </section>

      <section className="faq">
        <h2>Perguntas frequentes</h2>
        <details><summary>Preciso instalar alguma coisa pra jogar?</summary>
          <p>Não. O emulador roda inteiro no navegador usando WebAssembly. É só abrir o site, escolher o console e carregar o arquivo do jogo.</p></details>
        <details><summary>Meu jogo é enviado pra algum servidor?</summary>
          <p>Não. O arquivo fica guardado só no seu aparelho, no armazenamento local do navegador, junto com os saves. Se você limpar os dados do site, a biblioteca local some — exporte os saves pelo menu do emulador antes.</p></details>
        <details><summary>Quais consoles funcionam melhor?</summary>
          <p>Os de 8 e 16 bits (NES, Master System, Mega Drive, Super Nintendo, Game Boy) rodam lisos em praticamente qualquer aparelho. Nintendo 64, DS e PlayStation pedem um celular ou computador mais forte. PSP, Saturn e Sega CD estão como experimentais. PS2 e MSX ainda não têm emulação viável no navegador, e o Wii está como “em breve”: já existe um Dolphin em WebAssembly, mas é experimental, só em Chrome de desktop e sem Wii Remote por enquanto.</p></details>
        <details><summary>Dá pra jogar com controle?</summary>
          <p>Dá. Controle USB ou Bluetooth é reconhecido pelo navegador; no celular, o próprio emulador mostra os botões na tela. Clique na tela do jogo pra o teclado responder, e o mapeamento pode ser ajustado no menu do player.</p></details>
        <details><summary>O site distribui jogos?</summary>
          <p>Não. O RetroStation é só o emulador: ele roda o arquivo que você carregar do seu aparelho. Na seção de jogos do site só entram homebrews e criações com permissão de distribuição.</p></details>
      </section>

      <AdSlot position="bottom" />

      <footer>
        <span>Feito com React (Vite) + EmulatorJS (RetroArch/WebAssembly) rodando num iframe isolado, do jeito que a documentação recomenda pra SPA. Fotos dos consoles: Wikimedia Commons (créditos no repositório).</span>
        <nav className="footer-links">
          <a href="/sobre.html">Sobre</a>
          <a href="/privacidade.html">Privacidade</a>
          <a href="/termos.html">Termos de uso</a>
        </nav>
      </footer>
    </main>
  );
}
