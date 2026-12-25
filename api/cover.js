import { get, put } from '@vercel/blob';

// The cover of a film of the cinema (src/data/films.ts), from Wikipedia or AniList. The list is fixed: nothing else
// can be asked through here. The first request keeps a private copy, so the source is asked only once.
const COVERS = {
  'attack-titan': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-buvcRTBx4NSm.jpg',
  horimiya: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx124080-3i22mRVPBS0T.jpg',
  'golden-time': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx17895-M8yjOyMxHf5X.jpg',
  'death-note': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1535-kUgkcrfOrkUM.jpg',
  'your-name': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21519-SUo3ZQuCbYhJ.png',
  'silent-voice': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx20954-sYRfE5jQRtSB.jpg',
  pancreas: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx99750-pNyly9d3MEgV.jpg',
  weathering: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx106286-5COcpd0J9VbL.png',
  suzume: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx142770-dDaDIRnsv5jN.jpg',
  'cinque-cm': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1689-rJKhjLEjQHSy.jpg',
  violet: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx21827-ubzq619ZA2E9.png',
  'bugia-aprile': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx20665-TLgkL8T8IRFd.png',
  toradora: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx4224-PXVMBLNwy2aF.jpg',
  'demon-slayer': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx112151-1qlQwPB1RrJe.png',
  josee: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113596-LKA0bYJGjLnB.jpg',
  'citta-incantata': 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx199-sWefXJvXkDOb.jpg',
  howl: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx431-o8Lj3XkjHm2k.jpg',
  totoro: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx523-fErBvxOHP7IX.jpg',
  mononoke: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx164-ySuGzCWVw2cL.jpg',
  kiki: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx512-UwP8X4BR8YoM.png',
  laputa: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx513-yM7Dlt65N4Rl.jpg',
  ponyo: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx2890-wcNtFr6aUYOR.jpg',
  arrietty: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx7711-IDDzqp6d3tQz.jpg',
  sospiri: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/nx585-5uq7j2xNNVmN.jpg',
  vento: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16662-HUI8irtoTdOJ.jpg',
  hercules: 'https://upload.wikimedia.org/wikipedia/en/6/65/Hercules_%281997_film%29_poster.jpg',
  're-leone': 'https://upload.wikimedia.org/wikipedia/en/3/3d/The_Lion_King_poster.jpg',
  ranocchio: 'https://upload.wikimedia.org/wikipedia/en/8/81/The_Princess_and_the_Frog_poster.jpg',
  rapunzel: 'https://upload.wikimedia.org/wikipedia/en/a/a8/Tangled_poster.jpg',
  'bella-bestia': 'https://upload.wikimedia.org/wikipedia/en/5/5e/Beauty_and_the_Beast_%281991_film%29_poster.jpg',
  aladdin: 'https://upload.wikimedia.org/wikipedia/en/b/bd/Aladdin_%281992_Disney_film%29_poster.jpg',
  sirenetta: 'https://upload.wikimedia.org/wikipedia/en/c/c0/The_Little_Mermaid_%28Official_1989_Film_Poster%29.png',
  cenerentola: 'https://upload.wikimedia.org/wikipedia/commons/1/1d/1950_is_the_Cinderella_year.jpg',
  lilli: 'https://upload.wikimedia.org/wikipedia/en/3/39/Lady-and-tramp-1955-poster.jpg',
  alice: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Alice_in_Wonderland_Poster.png/500px-Alice_in_Wonderland_Poster.png',
  mulan: 'https://upload.wikimedia.org/wikipedia/en/a/a3/Movie_poster_mulan.JPG',
  tarzan: 'https://upload.wikimedia.org/wikipedia/en/4/4f/Tarzan_%281999_film%29_-_theatrical_poster.jpg',
  lilo: 'https://upload.wikimedia.org/wikipedia/en/c/c6/LiloandStitchmovieposter.jpg',
  frozen: 'https://upload.wikimedia.org/wikipedia/en/0/05/Frozen_%282013_film%29_poster.jpg',
  oceania: 'https://upload.wikimedia.org/wikipedia/en/2/26/Moana_Teaser_Poster.jpg',
  up: 'https://upload.wikimedia.org/wikipedia/en/0/05/Up_%282009_film%29.jpg',
  shrek: 'https://upload.wikimedia.org/wikipedia/en/7/7b/Shrek_%282001_animated_feature_film%29.jpg',
  'shrek-2': 'https://upload.wikimedia.org/wikipedia/en/b/b9/Shrek_2_poster.jpg',
  'notte-leoni': 'https://upload.wikimedia.org/wikipedia/en/b/b9/Hangoverposter09.jpg',
  'white-chicks': 'https://upload.wikimedia.org/wikipedia/en/2/2b/White_chicks.jpg',
  'the-mask': 'https://upload.wikimedia.org/wikipedia/en/4/4b/The_Mask_%28film%29_poster.jpg',
  dio: 'https://upload.wikimedia.org/wikipedia/en/6/60/BruceAlmighty_poster.jpg',
  'mean-girls': 'https://upload.wikimedia.org/wikipedia/en/a/ac/Mean_Girls_film_poster.png',
  suxbad: 'https://upload.wikimedia.org/wikipedia/en/8/8b/Superbad_Poster.png',
  'spaccio-famiglia': 'https://upload.wikimedia.org/wikipedia/en/4/44/We%27re_the_Millers_poster.jpg',
  'scary-movie': 'https://upload.wikimedia.org/wikipedia/en/2/29/Movie_poster_for_%22Scary_Movie%22.jpg',
  zoolander: 'https://upload.wikimedia.org/wikipedia/en/7/7c/Movie_poster_zoolander.jpg',
  'notte-museo': 'https://upload.wikimedia.org/wikipedia/en/3/34/Night_at_the_Museum_poster.jpg',
  jumanji: 'https://upload.wikimedia.org/wikipedia/en/d/dc/Jumanji_Welcome_to_the_Jungle.png',
  'mamma-aereo': 'https://upload.wikimedia.org/wikipedia/en/7/76/Home_alone_poster.jpg',
  'tre-uomini': 'https://upload.wikimedia.org/wikipedia/en/0/0d/Tre-uomini-e-una-gamba.jpg',
  titanic: 'https://upload.wikimedia.org/wikipedia/en/1/18/Titanic_%281997_film%29_poster.png',
  pagine: 'https://upload.wikimedia.org/wikipedia/en/8/86/Posternotebook.jpg',
  'la-la-land': 'https://upload.wikimedia.org/wikipedia/en/a/ab/La_La_Land_%28film%29.png',
  'notting-hill': 'https://upload.wikimedia.org/wikipedia/en/3/38/NottingHillRobertsGrant.jpg',
  'pretty-woman': 'https://upload.wikimedia.org/wikipedia/en/b/b6/Pretty_woman_movie.jpg',
  'questione-tempo': 'https://upload.wikimedia.org/wikipedia/en/7/7c/About_Time_%282013_film%29_Poster.jpg',
  orgoglio: 'https://upload.wikimedia.org/wikipedia/en/0/03/Prideandprejudiceposter.jpg',
  'dieci-cose': 'https://upload.wikimedia.org/wikipedia/en/9/95/10_Things_I_Hate_About_You_film.jpg',
  'dirty-dancing': 'https://upload.wikimedia.org/wikipedia/en/0/00/Dirty_Dancing.jpg',
  'harry-sally': 'https://upload.wikimedia.org/wikipedia/en/1/1c/WhenHarryMetSallyPoster.jpg',
  'moulin-rouge': 'https://upload.wikimedia.org/wikipedia/en/9/9f/Moulin_rouge_poster.jpg',
  'crazy-stupid': 'https://upload.wikimedia.org/wikipedia/en/7/78/CrazyStupidLovePoster.jpg',
  tiffany: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Breakfast_at_Tiffany%27s_%281961_poster%29.jpg/500px-Breakfast_at_Tiffany%27s_%281961_poster%29.jpg',
  'io-prima': 'https://upload.wikimedia.org/wikipedia/en/f/fd/Me_Before_You_%28film%29.jpg',
  ghost: 'https://upload.wikimedia.org/wikipedia/en/4/41/Ghost_%281990_movie_poster%29.jpg',
  'harry-potter': 'https://upload.wikimedia.org/wikipedia/en/7/7a/Harry_Potter_and_the_Philosopher%27s_Stone_banner.jpg',
  pirati: 'https://upload.wikimedia.org/wikipedia/en/8/89/Pirates_of_the_Caribbean_-_The_Curse_of_the_Black_Pearl.png',
  anelli: 'https://upload.wikimedia.org/wikipedia/en/f/fb/Lord_Rings_Fellowship_Ring.jpg',
  interstellar: 'https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg',
  avatar: 'https://upload.wikimedia.org/wikipedia/en/d/d6/Avatar_%282009_film%29_poster.jpg',
  futuro: 'https://upload.wikimedia.org/wikipedia/en/d/d2/Back_to_the_Future.jpg',
  jurassic: 'https://upload.wikimedia.org/wikipedia/en/e/e7/Jurassic_Park_poster.jpg',
  'spider-verse': 'https://upload.wikimedia.org/wikipedia/en/f/fa/Spider-Man_Into_the_Spider-Verse_poster.png',
};
const MAX_BYTES = 3 * 1024 * 1024;

export async function GET(request) {
  const film = new URL(request.url, 'https://malf.local').searchParams.get('film') || '';
  const source = Object.hasOwn(COVERS, film) ? COVERS[film] : null;
  if (!source) return new Response(null, { status: 404 });
  const answer = (body, type) => new Response(body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=2592000, s-maxage=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  try {
    const path = `malf/covers/${film}`;
    const kept = await get(path, { access: 'private' });
    if (kept) return answer(kept.stream, kept.blob.contentType);
    const image = await fetch(source, { headers: { 'User-Agent': 'film-cover-cache/1.0' } });
    const type = image.headers.get('content-type') || '';
    if (!image.ok || !/^image\/(jpeg|png|webp)/.test(type)) throw new Error(`cover ${film}: ${image.status}`);
    const body = await image.arrayBuffer();
    if (body.byteLength > MAX_BYTES) throw new Error(`cover ${film}: too large`);
    await put(path, body, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: type }).catch((error) => console.error('MALF cover not kept', error));
    return answer(body, type);
  } catch (error) {
    console.error('MALF cover API error', error);
    return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
