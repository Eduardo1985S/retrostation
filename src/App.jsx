import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const SYSTEMS = [
  { core: 'nes', label: 'NES / Famicom', exts: ['nes', 'fds', 'unif'] },
  { core: 'snes', label: 'Super Nintendo', exts: ['sfc', 'smc', 'fig', 'swc'] },
  { core: 'gb', label: 'Game Boy / Color', exts: ['gb', 'gbc'] },
  { core: 'gba', label: 'Game Boy Advance', exts: ['gba'] },
  { core: 'n64', label: 'Nintendo 64', exts: ['n64', 'z64', 'v64'] },
  { core: 'nds', label: 'Nintendo DS', exts: ['nds'] },
  { core: 'segaMD', label: 'Mega Drive / Genesis', exts: ['md', 'gen', 'smd'] },
  { core: 'segaMS', label: 'Master System', exts: ['sms'] },
  { core: 'segaGG', label: 'Game Gear', exts: ['gg'] },
  { core: 'psx', label: 'PlayStation 1', exts: ['cue', 'chd', 'pbp'] },
  { core: 'arcade', label: 'Arcade (MAME/FBNeo)', exts: [] },
];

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
        <div className="chips" aria-label="Consoles suportados">
          {SYSTEMS.map((s) => <span key={s.core} className="chip">{s.label}</span>)}
        </div>
      </header>

      <section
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
              {SYSTEMS.map((s) => (
                <option key={s.core} value={s.core}>{s.label}</option>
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

      <footer>
        <span>Feito com React (Vite) + EmulatorJS (RetroArch/WebAssembly) rodando num iframe isolado, do jeito que a documentação recomenda pra SPA.</span>
      </footer>
    </main>
  );
}
