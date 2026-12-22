
// QC TUBING TOOLS
// Faktor pipa dan strip/coil dipisahkan karena menggunakan konstanta berbeda.
const PIPE_FACTOR = { cs: 0.02466, sus: 0.02491 };
const COIL_FACTOR = { cs: 0.00785, sus: 0.00770 };

const $ = (id) => document.getElementById(id);
const fmt = (n, digits = 3) =>
  Number(n).toLocaleString('id-ID', { maximumFractionDigits: digits });

let coilMode = 'length';
let lastPipe = null;
let lastCoil = null;

// Pindah tab kalkulator utama.
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.panel).classList.add('active');
  });
});

// Mengatur input berdasarkan bentuk pipa.
function updatePipeInputs() {
  const shape = $('pipe-shape').value;
  const isOval = shape === 'oval';

  $('d1-wrap').classList.toggle('hidden', isOval);
  $('d2-wrap').classList.toggle('hidden', shape !== 'square');
  $('oval-diameter-wrap').classList.toggle('hidden', !isOval);

  if (shape === 'round') {
    $('pipe-hint').textContent =
      'Panjang dimasukkan dalam mm. Perhitungan menggunakan rumus berat pipa bulat.';
  } else if (shape === 'square') {
    $('pipe-hint').textContent =
      'Masukkan dimensi D1 dan D2. Panjang dimasukkan dalam mm.';
  } else {
    $('pipe-hint').textContent =
      'Masukkan diameter pipa bulat sebelum proses pembentukan oval. Panjang dalam mm.';
  }
}

$('pipe-shape').addEventListener('change', updatePipeInputs);

// Validasi angka harus lebih besar dari nol.
function positive(value, name) {
  const n = Number(value);

  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`${name} harus diisi dengan angka lebih besar dari nol.`);
  }

  return n;
}

// Menghitung berat pipa.
$('pipe-calc').addEventListener('click', () => {
  try {
    const shape = $('pipe-shape').value;
    const material = $('pipe-material').value;
    const t = positive($('pipe-thickness').value, 'Tebal');
    const lengthMm = positive($('pipe-length').value, 'Panjang');
    const qty = positive($('pipe-qty').value, 'Jumlah');

    if (!Number.isInteger(qty)) {
      throw new Error('Jumlah harus berupa bilangan bulat.');
    }

    let weightKg;
    let formula;
    let d1 = null;
    let d2 = null;
    let diameter = null;
    let factor;

    if (shape === 'round') {
      d1 = positive($('d1').value, 'Diameter');

      if (t >= d1) {
        throw new Error('Tebal harus lebih kecil daripada diameter.');
      }

      factor = PIPE_FACTOR[material];
      weightKg = ((d1 - t) * t * factor * lengthMm * qty) / 1000;

      formula =
        `((D - T) × T × ${factor} × L(mm) × J) / 1000`;

    } else if (shape === 'square') {
      d1 = positive($('d1').value, 'D1');
      d2 = positive($('d2').value, 'D2');

      if (t >= d1 || t >= d2) {
        throw new Error('Tebal harus lebih kecil daripada D1 dan D2.');
      }

      factor = PIPE_FACTOR[material];

      // Rumus sumber dipertahankan sesuai urutan operasi.
      weightKg =
        ((2 * (d1 + d2) / 3.14 - t) * t * factor * lengthMm * qty) / 1000;

      formula =
        `((2 × (D1 + D2) / 3.14 - T) × T × ${factor} × L(mm) × J) / 1000`;

    } else if (shape === 'oval') {
      diameter = positive(
        $('oval-diameter').value,
        'Diameter bulat acuan'
      );

      if (t >= diameter) {
        throw new Error('Tebal harus lebih kecil daripada diameter.');
      }

      factor = PIPE_FACTOR[material];

      // Berat Oval menggunakan diameter bulat sebelum proses ovalisasi.
      weightKg =
        ((diameter - t) * t * factor * lengthMm * qty) / 1000;

      formula =
        `((D - T) × T × ${factor} × L(mm) × J) / 1000`;
    }

    const ton = weightKg / 1000;

    lastPipe = {
      shape,
      material,
      d1,
      d2,
      diameter,
      t,
      lengthMm,
      qty,
      weightKg,
      ton,
      factor,
      formula
    };

    $('pipe-kg').innerHTML = `${fmt(weightKg, 3)} <small>kg</small>`;
    $('pipe-ton').textContent = `${fmt(ton, 6)} ton`;
    $('pipe-status').textContent = 'Perhitungan selesai.';
    $('pipe-status').style.color = '#2f7654';

  } catch (e) {
    $('pipe-status').textContent = e.message;
    $('pipe-status').style.color = '#a34b40';
  }
});

// Reset Pipe Weight.
$('pipe-reset').addEventListener('click', () => {
  [
    'd1',
    'd2',
    'oval-diameter',
    'pipe-thickness',
    'pipe-length'
  ].forEach(id => $(id).value = '');

  $('pipe-qty').value = '1';

  $('pipe-kg').innerHTML = '— <small>kg</small>';
  $('pipe-ton').textContent = '— ton';
  $('pipe-status').textContent = '';
  $('pipe-status').style.color = '';

  lastPipe = null;
  updatePipeInputs();
});

// Tab mode Strip/Coil.
document.querySelectorAll('.subtab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.subtab').forEach(b => b.classList.remove('active'));

    btn.classList.add('active');
    coilMode = btn.dataset.mode;

    $('coil-known-wrap').classList.toggle('hidden', coilMode !== 'length');
    $('coil-length-wrap').classList.toggle('hidden', coilMode !== 'weight');

    $('coil-result-label').textContent =
      coilMode === 'length' ? 'PANJANG MATERIAL' : 'BERAT MATERIAL';

    $('coil-main').innerHTML =
      coilMode === 'length' ? '— <small>meter</small>' : '— <small>kg</small>';

    $('coil-extra').textContent = '—';
    $('coil-status').textContent = '';

    $('coil-hint').textContent = coilMode === 'length'
      ? 'Masukkan tebal, lebar, dan berat untuk mencari panjang.'
      : 'Masukkan tebal, lebar, dan panjang untuk mencari berat.';

    lastCoil = null;
  });
});

// Menghitung Strip/Coil.
$('coil-calc').addEventListener('click', () => {
  try {
    const t = positive($('coil-thickness').value, 'Tebal');
    const w = positive($('coil-width').value, 'Lebar');
    const material = $('coil-material').value;
    const factor = COIL_FACTOR[material];

    let main, extra, weightKg, lengthM;

    if (coilMode === 'length') {
      weightKg = positive($('coil-known-weight').value, 'Berat');

      lengthM = weightKg / (t * w * factor);

      main = `${fmt(lengthM, 3)} <small>meter</small>`;
      extra = `Berat acuan: ${fmt(weightKg, 3)} kg`;

    } else {
      lengthM = positive($('coil-known-length').value, 'Panjang');

      weightKg = t * w * lengthM * factor;

      main = `${fmt(weightKg, 3)} <small>kg</small>`;
      extra = `Setara ${fmt(weightKg / 1000, 6)} ton`;
    }

    lastCoil = { mode: coilMode, material, t, w, factor, lengthM, weightKg };

    $('coil-main').innerHTML = main;
    $('coil-extra').textContent = extra;
    $('coil-status').textContent = 'Perhitungan selesai.';
    $('coil-status').style.color = '#2f7654';

  } catch (e) {
    $('coil-status').textContent = e.message;
    $('coil-status').style.color = '#a34b40';
  }
});

// Reset Strip/Coil.
$('coil-reset').addEventListener('click', () => {
  [
    'coil-thickness',
    'coil-width',
    'coil-known-weight',
    'coil-known-length'
  ].forEach(id => $(id).value = '');

  $('coil-main').innerHTML =
    coilMode === 'length' ? '— <small>meter</small>' : '— <small>kg</small>';

  $('coil-extra').textContent = '—';
  $('coil-status').textContent = '';
  $('coil-status').style.color = '';

  lastCoil = null;
});

// Copy hasil atau detail perhitungan.
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const kind = btn.dataset.copy;
    let text = '';

    if (kind.startsWith('pipe')) {
      if (!lastPipe) {
        $('pipe-status').textContent = 'Hitung terlebih dahulu sebelum menyalin.';
        return;
      }

      const p = lastPipe;

      let inputDetail = '';

      if (p.shape === 'round') {
        inputDetail = `Diameter: ${p.d1} mm`;
      } else if (p.shape === 'square') {
        inputDetail = `D1: ${p.d1} mm\nD2: ${p.d2} mm`;
      } else {
        inputDetail =
          `Diameter Bulat Acuan: ${p.diameter} mm`;
      }

      text = kind === 'pipe-result'
        ? `Berat total: ${p.weightKg.toFixed(3)} kg | ${p.ton.toFixed(6)} ton`
        : `PIPE WEIGHT
Bentuk: ${p.shape}
Material: ${p.material}
${inputDetail}
Tebal: ${p.t} mm
Panjang: ${p.lengthMm} mm
Jumlah: ${p.qty} pcs
Faktor: ${p.factor}
Rumus: ${p.formula}
Berat: ${p.weightKg.toFixed(3)} kg
Berat: ${p.ton.toFixed(6)} ton`;

    } else {
      if (!lastCoil) {
        $('coil-status').textContent = 'Hitung terlebih dahulu sebelum menyalin.';
        return;
      }

      const c = lastCoil;

      text = kind === 'coil-result'
        ? (c.mode === 'length'
          ? `Panjang: ${c.lengthM.toFixed(3)} m`
          : `Berat: ${c.weightKg.toFixed(3)} kg | ${(c.weightKg / 1000).toFixed(6)} ton`)
        : `STRIP / COIL
Mode: ${c.mode}
Material: ${c.material}
Tebal: ${c.t} mm
Lebar: ${c.w} mm
Faktor: ${c.factor}
Panjang: ${c.lengthM.toFixed(3)} m
Berat: ${c.weightKg.toFixed(3)} kg
Berat: ${(c.weightKg / 1000).toFixed(6)} ton`;
    }

    const statusId = kind.startsWith('pipe') ? 'pipe-status' : 'coil-status';

    try {
      await navigator.clipboard.writeText(text);
      $(statusId).textContent = 'Berhasil disalin.';
      $(statusId).style.color = '#2f7654';
    } catch (e) {
      $(statusId).textContent =
        'Clipboard tidak tersedia. Jalankan melalui localhost atau HTTPS.';
      $(statusId).style.color = '#a34b40';
    }
  });
});

// Atur tampilan input awal.
updatePipeInputs();
