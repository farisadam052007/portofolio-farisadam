const KEY = "kas-kelas-v1";
const $ = (id) => document.getElementById(id);
const rupiah = (n) => (n < 0 ? "-" : "") + "Rp" + Math.abs(n).toLocaleString("id-ID");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hariIni = new Date().toISOString().slice(0, 10);
const bulanIni = hariIni.slice(0, 7);

function load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
let state = load() || { iuran: 5000, members: [], tx: [] };
const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
};

$("bulan").value = bulanIni;
$("tx-tanggal").value = hariIni;
$("iuran").value = state.iuran;

const bulan = () => $("bulan").value || bulanIni;
const namaBulan = (b) =>
    new Date(b + "-01").toLocaleDateString("id-ID", { month: "long", year: "numeric" });

// Buat elemen dengan teks aman (tanpa innerHTML)
function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
}

function render() {
    const b = bulan();
    const rows = state.tx.filter((t) => t.tanggal.startsWith(b))
        .sort((x, y) => y.tanggal.localeCompare(x.tanggal));

    const sum = (list, j) => list.filter((t) => t.jenis === j).reduce((s, t) => s + t.jumlah, 0);
    $("saldo").textContent = rupiah(sum(state.tx, "masuk") - sum(state.tx, "keluar"));
    $("masuk").textContent = rupiah(sum(rows, "masuk"));
    $("keluar").textContent = rupiah(sum(rows, "keluar"));

    // Transaksi
    const list = $("tx-list");
    list.replaceChildren();
    $("tx-count").textContent = rows.length + " transaksi, " + namaBulan(b);
    if (!rows.length) list.append(el("li", "empty", "Belum ada transaksi di bulan ini. Isi formulir di atas untuk mencatat yang pertama."));
    rows.forEach((t) => {
        const li = el("li");
        const info = el("div", "grow", t.ket);
        info.append(el("small", "", new Date(t.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })));
        const amt = el("span", "amt " + (t.jenis === "masuk" ? "in" : "out"),
            (t.jenis === "masuk" ? "+" : "-") + rupiah(t.jumlah));
        const del = el("button", "del", "×");
        del.title = "Hapus transaksi";
        del.setAttribute("aria-label", "Hapus transaksi " + t.ket);
        del.onclick = () => {
            if (confirm("Hapus transaksi ini?")) {
                state.tx = state.tx.filter((x) => x.id !== t.id);
                save(); render();
            }
        };
        li.append(info, amt, del);
        list.append(li);
    });

    // Anggota
    const ml = $("m-list");
    ml.replaceChildren();
    const lunas = state.members.filter((m) => state.tx.some((t) => t.ref === m.id + "|" + b)).length;
    $("m-count").textContent = state.members.length
        ? lunas + " dari " + state.members.length + " sudah bayar, " + namaBulan(b) : "";
    if (!state.members.length) ml.append(el("li", "empty", "Belum ada anggota. Tambahkan nama anggota kelas di atas."));
    state.members.forEach((m) => {
        const ref = m.id + "|" + b;
        const paid = state.tx.some((t) => t.ref === ref);
        const li = el("li");
        const cb = el("input", "check");
        cb.type = "checkbox";
        cb.checked = paid;
        cb.setAttribute("aria-label", m.nama + " sudah bayar iuran");
        cb.onchange = () => {
            if (cb.checked) {
                state.tx.push({ id: uid(), ref, tanggal: hariIni.startsWith(b) ? hariIni : b + "-01",
                    jenis: "masuk", jumlah: state.iuran, ket: "Iuran " + m.nama + " " + namaBulan(b) });
            } else {
                state.tx = state.tx.filter((t) => t.ref !== ref);
            }
            save(); render();
        };
        const name = el("div", "grow" + (paid ? " paid" : ""), m.nama);
        name.append(el("small", "", paid ? "Lunas" : "Belum bayar"));
        const del = el("button", "del", "×");
        del.title = "Hapus anggota";
        del.setAttribute("aria-label", "Hapus anggota " + m.nama);
        del.onclick = () => {
            if (confirm("Hapus " + m.nama + " dari daftar? Catatan transaksinya tetap ada.")) {
                state.members = state.members.filter((x) => x.id !== m.id);
                save(); render();
            }
        };
        li.append(cb, name, del);
        ml.append(li);
    });
}

$("form-tx").onsubmit = (e) => {
    e.preventDefault();
    state.tx.push({
        id: uid(),
        tanggal: $("tx-tanggal").value,
        jenis: $("tx-jenis").value,
        jumlah: Math.round(Number($("tx-jumlah").value)),
        ket: $("tx-ket").value.trim(),
    });
    $("tx-jumlah").value = "";
    $("tx-ket").value = "";
    save(); render();
};

$("form-member").onsubmit = (e) => {
    e.preventDefault();
    const nama = $("m-nama").value.trim();
    if (!nama) return;
    state.members.push({ id: uid(), nama });
    $("m-nama").value = "";
    save(); render();
};

$("iuran").onchange = () => {
    state.iuran = Math.max(0, Math.round(Number($("iuran").value) || 0));
    $("iuran").value = state.iuran;
    save();
};

$("bulan").onchange = render;

$("export").onclick = () => {
    const rows = state.tx.filter((t) => t.tanggal.startsWith(bulan())).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    if (!rows.length) return alert("Belum ada transaksi di bulan ini untuk diunduh.");
    const esc = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const csv = ["Tanggal,Jenis,Jumlah,Keterangan"]
        .concat(rows.map((t) => [t.tanggal, t.jenis === "masuk" ? "Pemasukan" : "Pengeluaran", t.jumlah, esc(t.ket)].join(",")))
        .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "kas-" + bulan() + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
};

render();
