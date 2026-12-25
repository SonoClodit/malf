import { useEffect, useState } from 'react';
import { Page } from '../components/Page';
import { ConfirmSheet } from '../components/Sheet';
import { VOUCHERS } from '../data/christmas';
import { navigate } from '../lib/router';
import { useAlbums } from '../state/albums';
import { useChristmas } from '../state/christmas';
import { useToast } from '../state/toast';

// Hidden page for whoever prepares the surprise: nothing in the app links here.
export function ControlScreen({ room }: { room: string }) {
  const { letter, started, loaded, setPreview, update } = useChristmas();
  const { albums } = useAlbums();
  const toast = useToast();
  const [text, setText] = useState(letter);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => { if (!touched) setText(letter); }, [letter, touched]);

  const run = async (change: Parameters<typeof update>[0], done: string) => {
    setBusy(true);
    const ok = await update(change);
    setBusy(false);
    if (ok && change.letter !== undefined) setTouched(false);
    toast(ok ? done : 'Non salvato. Controlla la connessione e riprova.', ok ? {} : { tone: 'error' });
  };
  const photos = albums.reduce((sum, album) => sum + album.photos.length, 0);
  const dirty = touched && text.trim() !== letter;

  return (
    <Page id="control" title="Regia di Natale" className="regia" back="/" backLabel="Vai al palazzo">
      <p className={started ? 'notice on' : 'notice'}>{!loaded ? 'Controllo lo stato…' : started ? 'La sorpresa è partita: Mary la vede.' : 'La sorpresa è nascosta: Mary non vede niente.'}</p>
      <button type="button" className="button" onClick={() => { setPreview(true); navigate('/'); }}>Guarda l’anteprima</button>
      <button type="button" className="button" onClick={() => { setPreview(true); navigate('/natale/cinema'); }}>Prova la stanza con il proiettore</button>
      <button type="button" className="button" onClick={() => { setPreview(true); navigate('/cinema'); }}>Prova il cinema</button>
      <div className="form">
        <label>La lettera
          <textarea rows={16} maxLength={6000} value={text} onChange={(event) => { setTouched(true); setText(event.target.value); }} />
        </label>
        <button type="button" className="button" disabled={busy || !dirty || !text.trim()} onClick={() => void run({ letter: text }, 'Lettera salvata')}>Salva la lettera</button>
      </div>
      <dl className="facts">
        <div><dt>Codice coppia</dt><dd>{room}</dd></div>
        <div><dt>Foto negli album</dt><dd>{photos}</dd></div>
      </dl>
      <div><h2>I buoni</h2><ul className="rows">{VOUCHERS.map((item) => <li className="row" key={item.id}><span className="row-main"><b>{item.title}</b><span>{item.text}</span></span></li>)}</ul></div>
      {started
        ? <button type="button" className="button" disabled={busy} onClick={() => void run({ started: false }, 'Sorpresa nascosta di nuovo')}>Nascondi di nuovo la sorpresa</button>
        : <button type="button" className="button primary" disabled={busy || !loaded || dirty} onClick={() => setAsking(true)}>{dirty ? 'Prima salva la lettera' : 'Fai partire la sorpresa'}</button>}
      <ConfirmSheet open={asking} onClose={() => setAsking(false)} title="Facciamo Natale?" text="Il palazzo di Mary si trasforma entro dieci secondi, se ha l’app aperta. Altrimenti la trova appena la apre." action="Fai partire" onConfirm={() => void run({ started: true }, 'Partita. Buon Natale 🎄')} />
    </Page>
  );
}
