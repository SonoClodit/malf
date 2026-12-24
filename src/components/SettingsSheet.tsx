import { useState, type FormEvent } from 'react';
import { measureViewport } from '../lib/viewport';
import { useAlbums } from '../state/albums';
import { Sheet } from './Sheet';

const STATUS = { loading: 'In corso…', ready: 'Aggiornata', offline: 'Non raggiungibile' } as const;

export function SettingsSheet({ open, onClose, room, onRoom }: { open: boolean; onClose: () => void; room: string; onRoom: (room: string) => void }) {
  return <Sheet open={open} onClose={onClose} title="Impostazioni"><Settings room={room} onRoom={onRoom} onClose={onClose} /></Sheet>;
}

function Settings({ room, onRoom, onClose }: { room: string; onRoom: (room: string) => void; onClose: () => void }) {
  const [code, setCode] = useState(room);
  const { status } = useAlbums();
  const [m] = useState(measureViewport);
  const clean = code.trim();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!clean || clean === room) return;
    onRoom(clean);
    onClose();
  };
  const measures: [string, string][] = [
    ['Aperta come app', m.standalone ? 'Sì' : 'No'],
    ['Schermo', `${m.screenHeight}px`],
    ['Area della pagina', `${m.innerHeight}px`],
    ['Area visibile', `${m.visualHeight}px`],
    ['Margine alto', m.safeTop],
    ['Margine basso', m.safeBottom],
    ['Densità', String(m.dpr)],
  ];
  return (
    <>
      <form className="form" onSubmit={submit}>
        <label>Codice coppia
          <input value={code} maxLength={200} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(event) => setCode(event.target.value)} />
        </label>
        <p className="footnote">Lo stesso codice sui due telefoni mostra gli stessi album e gli stessi ordini.</p>
        <button type="submit" className="button primary" disabled={!clean || clean === room}>Usa questo codice</button>
      </form>
      <dl className="facts"><div><dt>Sincronizzazione</dt><dd>{STATUS[status]}</dd></div></dl>
      <details className="measures">
        <summary>Misure del dispositivo</summary>
        <dl className="facts">{measures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </details>
    </>
  );
}
