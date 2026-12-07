// Stránka Projektu א: odeslání hlášení a výpis dat ze serveru.

const vysledek = document.getElementById('vysledek');

document.getElementById('formular').addEventListener('submit', async (e) => {
  e.preventDefault();
  const telo = {
    lat: Number(document.getElementById('lat').value),
    lng: Number(document.getElementById('lng').value),
    popis: document.getElementById('popis').value,
  };

  const odpoved = await fetch('/api/hlaseni', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(telo),
  });
  const data = await odpoved.json();

  if (odpoved.ok) {
    vysledek.textContent = `Uloženo jako ${data.hlaseni.id}, webhook jde ${data.pocetOdberatelu} odběratelům.`;
    vysledek.className = 'ok';
  } else {
    vysledek.textContent = data.chyba.zprava;
    vysledek.className = 'chyba';
  }
  nactiVse();
});

document.getElementById('mojePoloha').addEventListener('click', () => {
  navigator.geolocation.getCurrentPosition(
    (poloha) => {
      document.getElementById('lat').value = poloha.coords.latitude.toFixed(5);
      document.getElementById('lng').value = poloha.coords.longitude.toFixed(5);
    },
    () => alert('Polohu se nepodařilo zjistit.')
  );
});

async function nactiVse() {
  const [hlaseni, odberatele, historie] = await Promise.all([
    fetch('/api/hlaseni').then((r) => r.json()),
    fetch('/api/odberatele').then((r) => r.json()),
    fetch('/api/historie').then((r) => r.json()),
  ]);

  document.getElementById('seznamHlaseni').innerHTML =
    hlaseni.map((h) => `<li><b>${h.id}</b> ${escapuj(h.popis)} (${h.lat}, ${h.lng})</li>`).join('') || '<li>zatím nic</li>';

  document.getElementById('seznamOdberatelu').innerHTML =
    odberatele.map((o) => `<li><b>${o.id}</b> ${escapuj(o.url)}</li>`).join('') || '<li>nikdo není přihlášený</li>';

  document.getElementById('historie').innerHTML = historie
    .slice()
    .reverse()
    .map((h) => `<tr class="${h.stav}">
        <td>${new Date(h.cas).toLocaleTimeString('cs')}</td>
        <td>${h.idUdalosti.slice(0, 12)}…</td>
        <td>${escapuj(h.url)}</td>
        <td>${h.pokus}</td>
        <td>${h.stav} (${h.detail})</td>
      </tr>`)
    .join('');
}

// Ochrana proti vložení HTML z textu, který napsal uživatel.
function escapuj(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

nactiVse();
setInterval(nactiVse, 3000); // obnovení každé 3 s, ať je vidět opakované doručení
