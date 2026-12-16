const DISTRIBUSI = {
  z: {
    label: "Distribusi Z (normal baku)",
    nama: "Z",
    butuh: { df: false, df2: false, sisi: true },
    simetris: true,
    sisiAwal: "dua",
    pdf: (x) => jStat.normal.pdf(x, 0, 1),
    rentang: () => [-4, 4],
    inv: (p) => jStat.normal.inv(p, 0, 1)
  },
  t: {
    label: "Distribusi t (Student)",
    nama: "t",
    butuh: { df: true, df2: false, sisi: true },
    simetris: true,
    sisiAwal: "dua",
    pdf: (x, { df }) => jStat.studentt.pdf(x, df),
    rentang: () => [-5, 5],
    inv: (p, { df }) => jStat.studentt.inv(p, df)
  },
  chi: {
    label: "Distribusi Chi-square (χ²)",
    nama: "χ²",
    butuh: { df: true, df2: false, sisi: true },
    simetris: false,
    sisiAwal: "kanan",
    pdf: (x, { df }) => jStat.chisquare.pdf(x, df),
    rentang: ({ df }) => [0, jStat.chisquare.inv(0.999, df)],
    inv: (p, { df }) => jStat.chisquare.inv(p, df)
  },
  f: {
    label: "Distribusi F (Fisher)",
    nama: "F",
    butuh: { df: true, df2: true, sisi: true },
    simetris: false,
    sisiAwal: "kanan",
    labelDf: "df1 (pembilang)",
    pdf: (x, { df, df2 }) => jStat.centralF.pdf(x, df, df2),
    rentang: ({ df, df2 }) => [0, jStat.centralF.inv(0.99, df, df2)],
    inv: (p, { df, df2 }) => jStat.centralF.inv(p, df, df2)
  },
  tukey: {
    label: "Tukey / studentized range (q) – uji lanjut",
    nama: "q",
    butuh: { df: true, df2: true, sisi: false, bnj: true },
    simetris: false,
    sisiAwal: "kanan",
    labelDf: "df galat",
    labelDf2: "Jumlah perlakuan (k)",
    petunjuk: "df galat: RAL = t(r−1), RAK = (t−1)(r−1)",
    ketDf: ({ df, df2 }) => `k = ${df2}, df galat = ${df}`,
    inv: (p, { df, df2 }) => jStat.tukey.inv(p, df2, df)
  }
};

const el = id => document.getElementById(id);

Object.entries(DISTRIBUSI).forEach(([kode, d]) => {
  el("distribusi").add(new Option(d.label, kode));
});

function perbaruiForm() {
  const d = DISTRIBUSI[el("distribusi").value];
  el("kartu-df").classList.toggle("hidden", !d.butuh.df);
  el("kartu-df2").classList.toggle("hidden", !d.butuh.df2);
  el("kartu-sisi").classList.toggle("hidden", !d.butuh.sisi);
  el("kartu-bnj").classList.toggle("hidden", !d.butuh.bnj);
  el("label-df").textContent = d.labelDf || "df (derajat bebas)";
  el("label-df2").textContent = d.labelDf2 || "df2 (penyebut)";
  el("petunjuk").textContent = d.petunjuk || "";
  el("petunjuk").classList.toggle("hidden", !d.petunjuk);
  el("sisi").value = d.sisiAwal;
  el("hasil").innerHTML = "";
  el("kartu-kurva").classList.add("hidden");
}
el("distribusi").addEventListener("change", perbaruiForm);

function tampilkanGalat(pesan) {
  el("hasil").innerHTML = `<span class="galat">${pesan}</span>`;
}

// nilai kritis generik: satu fungsi untuk semua distribusi
function nilaiKritis(d, alpha, sisi, par) {
  if (sisi === "kanan") return [d.inv(1 - alpha, par)];
  if (sisi === "kiri")  return [d.inv(alpha, par)];
  return [d.inv(alpha / 2, par), d.inv(1 - alpha / 2, par)];
}

function cari() {
  const d = DISTRIBUSI[el("distribusi").value];
  const alpha = parseFloat(el("alpha").value);
  const df = parseInt(el("df").value, 10);
  const df2 = parseInt(el("df2").value, 10);
  const sisi = el("sisi").value;

  if (!(alpha > 0 && alpha < 1)) return tampilkanGalat("Taraf signifikansi harus di antara 0 dan 1.");
  if (d.butuh.df && !(df >= 1)) return tampilkanGalat("df harus bilangan bulat ≥ 1.");
  if (d.butuh.df2 && !(df2 >= 1)) return tampilkanGalat("Nilai df2 / jumlah perlakuan harus bilangan bulat ≥ 1.");
  if (d.nama === "q" && df2 < 2) return tampilkanGalat("Jumlah perlakuan minimal 2.");

  const nilai = nilaiKritis(d, alpha, sisi, { df, df2 });
  const f = x => x.toFixed(4);

  let teksNilai;
  if (sisi === "dua" && d.simetris) teksNilai = `±${f(Math.abs(nilai[1]))}`;
  else if (nilai.length === 2)      teksNilai = `${f(nilai[0])} dan ${f(nilai[1])}`;
  else                              teksNilai = f(nilai[0]);

  const ket = [
    `${d.nama} tabel`,
    `α = ${alpha}`,
    d.butuh.df ? (d.ketDf ? d.ketDf({ df, df2 }) : d.butuh.df2 ? `df1 = ${df}, df2 = ${df2}` : `df = ${df}`) : null,
    d.butuh.sisi ? (sisi === "dua" ? "dua arah" : `satu arah ${sisi}`) : null
  ].filter(Boolean).join(", ");

  // BNJ = q * sqrt(KTG / r), hanya jika KTG dan r diisi
  let teksBnj = "";
  if (d.butuh.bnj) {
    const ktg = parseFloat(el("ktg").value);
    const r = parseFloat(el("ulangan").value);
    if (ktg > 0 && r >= 1) {
      teksBnj = `<div class="keterangan">BNJ = q × √(KTG/r) = <b>${(nilai[0] * Math.sqrt(ktg / r)).toFixed(4)}</b></div>`;
    }
  }

  el("hasil").innerHTML =
    `<div class="nilai">${teksNilai}</div><div class="keterangan">${ket}</div>${teksBnj}`;
  gambarKurva(d, nilai, sisi, { df, df2 }, alpha);
}

// Gambar kurva densitas + daerah penolakan H0 (SVG)
function gambarKurva(d, nilai, sisi, par, alpha) {
  const kotak = el("kartu-kurva");
  if (!d.pdf) { kotak.classList.add("hidden"); return; }   // Tukey: tidak ada pdf di jStat
  const g = x => { const y = d.pdf(x, par); return Number.isNaN(y) ? 0 : y; };
  let [lo, hi] = d.rentang(par);
  hi = Math.max(hi, 1.15 * Math.max(...nilai.map(Math.abs)));
  if (d.simetris) lo = -hi;

  const W = 600, H = 280, L = 20, R = 20, T = 30, B = 30, N = 240;
  const X = x => L + (x - lo) / (hi - lo) * (W - L - R);
  const xs = Array.from({ length: N + 1 }, (_, i) => lo + (hi - lo) * i / N);
  const ymax = Math.max(...xs.filter(x => x >= lo + (hi - lo) * 0.03).map(g));
  const Y = y => T + (1 - Math.min(y, ymax) / ymax) * (H - T - B);
  const titik = x => `L${X(x).toFixed(1)},${Y(g(x)).toFixed(1)}`;

  const kurva = xs.map((x, i) => (i ? "L" : "M") + `${X(x).toFixed(1)},${Y(g(x)).toFixed(1)}`).join(" ");
  const bagian = (a, b) => {
    const t = [a, ...xs.filter(x => x > a && x < b), b];
    return `M${X(a).toFixed(1)},${Y(0)} ` + t.map(titik).join(" ") + ` L${X(b).toFixed(1)},${Y(0)} Z`;
  };

  const [v0, v1] = nilai;
  const area = sisi === "kanan" ? [[v0, hi]] : sisi === "kiri" ? [[lo, v0]] : [[lo, v0], [v1, hi]];
  const garis = nilai.map(v => {
    const tx = Math.min(Math.max(X(v), 32), W - 32);
    return `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}" stroke="#800000" stroke-dasharray="4 3"/>` +
           `<text x="${tx}" y="${T - 10}" text-anchor="middle" font-size="14" font-weight="700" fill="#800000">${v.toFixed(3)}</text>`;
  }).join("");

  kotak.innerHTML =
    `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Kurva distribusi dengan daerah penolakan H0">` +
    area.map(([a, b]) => `<path d="${bagian(a, b)}" fill="rgba(128,0,0,.35)"/>`).join("") +
    `<path d="${kurva}" fill="none" stroke="#800000" stroke-width="2.5"/>` +
    `<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#999"/>` + garis + `</svg>` +
    `<p class="petunjuk">Area diarsir = daerah penolakan H₀ (α = ${alpha})</p>`;
  kotak.classList.remove("hidden");
}

el("cari").addEventListener("click", cari);
perbaruiForm();
