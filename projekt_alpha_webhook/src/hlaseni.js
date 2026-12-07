// Hlášení o nalezených pokémonech: kontrola vstupu, deduplikace a uložení.
// Data jsou jen v paměti (po restartu serveru zmizí).

const hlaseni = [];
let dalsiId = 1;

// Za duplicitu považujeme hlášení se stejným popisem do 100 m od jiného, které je mladší
// než 60 minut. Jiného pokémona na stejném místě nahlásit jde.
const DUPLICITA_METRY = 100;
const DUPLICITA_MINUTY = 60;

// Vzdálenost dvou bodů na Zemi v km (Haversinův vzorec).
function vzdalenostKm(lat1, lng1, lat2, lng2) {
  const R = 6371; // poloměr Země v km
  const naRad = (stupne) => (stupne * Math.PI) / 180;
  const dLat = naRad(lat2 - lat1);
  const dLng = naRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(naRad(lat1)) * Math.cos(naRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Vrátí text chyby, nebo null, když je vstup v pořádku.
function zkontrolujVstup(telo) {
  if (!telo || typeof telo !== 'object') return 'Tělo požadavku musí být JSON objekt.';
  const { lat, lng, popis } = telo;
  if (typeof lat !== 'number' || lat < -90 || lat > 90) return 'Pole lat musí být číslo od -90 do 90.';
  if (typeof lng !== 'number' || lng < -180 || lng > 180) return 'Pole lng musí být číslo od -180 do 180.';
  if (typeof popis !== 'string' || popis.trim().length < 3 || popis.length > 200) {
    return 'Pole popis musí být text o délce 3 až 200 znaků.';
  }
  return null;
}

// Najde dřívější hlášení stejného pokémona (stejný popis, blízko a nedávno), jinak vrátí undefined.
// Popis porovnáváme bez mezer na krajích a bez ohledu na velká a malá písmena.
function najdiDuplicitu(lat, lng, popis, ted = Date.now()) {
  const hledanyPopis = popis.trim().toLowerCase();
  return hlaseni.find((h) => {
    const metru = vzdalenostKm(lat, lng, h.lat, h.lng) * 1000;
    const minut = (ted - new Date(h.cas).getTime()) / 60000;
    return h.popis.toLowerCase() === hledanyPopis && metru <= DUPLICITA_METRY && minut <= DUPLICITA_MINUTY;
  });
}

function pridej({ lat, lng, popis }) {
  const nove = {
    id: 'p' + dalsiId++,
    lat,
    lng,
    popis: popis.trim(),
    cas: new Date().toISOString(),
  };
  hlaseni.push(nove);
  return nove;
}

function vsechna() {
  return hlaseni;
}

module.exports = { vzdalenostKm, zkontrolujVstup, najdiDuplicitu, pridej, vsechna };
