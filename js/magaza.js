//? MANAV SEPETİ - MAĞAZA SAYFASI
//* Ürünler data.json'dan (fetch + async/await), tarifler TheMealDB API'sinden çekilir.
//* Sepet, siparişler ve stok bilgisi kullanıcıya özel olarak localStorage'da tutulur.

//! OTURUM KONTROLÜ
const aktifKullanici = JSON.parse(sessionStorage.getItem("aktifKullanici"));

if (aktifKullanici == null) {
    window.location.replace("../index.html");
}

//! SABİTLER
const KARGO_UCRETI = 29.9;
const UCRETSIZ_KARGO_LIMITI = 250;
const TARIF_API = "https://www.themealdb.com/api/json/v1/1";
const TURK_ALFABESI = "abcçdefgğhıijklmnoöprsştuüvyz";

//! SINIFLAR
class Urun {
    constructor({ id, ad, ingilizce, kategori, dosya, fiyat, birim, stok, aciklama }) {
        this.id = id;
        this.ad = ad;
        this.ingilizce = ingilizce;
        this.kategori = kategori;
        this.dosya = dosya;
        this.fiyat = fiyat;
        this.birim = birim;
        this.stok = stok;
        this.aciklama = aciklama;
        this.emoji = "🛒";
        this.rozetRengi = "bg-secondary";
    }

    static paraFormat(tutar) {
        return tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
    }

    stokDurumu() {
        if (this.stok === 0) return `<span class="text-danger fw-bold">Tükendi</span>`;
        else if (this.stok <= 10) return `<span class="text-warning fw-bold">Son ${this.stok} ${this.birim}!</span>`;
        else return `<span class="text-muted">Stok: ${this.stok} ${this.birim}</span>`;
    }
}

class Meyve extends Urun {
    constructor(veri) {
        super(veri);
        this.emoji = "🍎";
        this.rozetRengi = "bg-danger";
    }
}

class Sebze extends Urun {
    constructor(veri) {
        super(veri);
        this.emoji = "🥕";
        this.rozetRengi = "bg-success";
    }
}

class Sepet {
    constructor(anahtar) {
        this.anahtar = anahtar;
        this.urunler = new Map(); //* id => miktar
        this.yukle();
    }

    yukle() {
        const kayit = localStorage.getItem(this.anahtar);
        if (kayit != null) {
            JSON.parse(kayit).forEach(([id, miktar]) => this.urunler.set(id, miktar));
        }
    }

    kaydet() {
        localStorage.setItem(this.anahtar, JSON.stringify([...this.urunler]));
    }

    miktar(id) {
        return this.urunler.has(id) ? this.urunler.get(id) : 0;
    }

    ekle(id, miktar) {
        this.urunler.set(id, this.miktar(id) + miktar);
        this.kaydet();
    }

    guncelle(id, miktar) {
        if (miktar <= 0) this.urunler.delete(id);
        else this.urunler.set(id, miktar);
        this.kaydet();
    }

    sil(id) {
        this.urunler.delete(id);
        this.kaydet();
    }

    bosalt() {
        this.urunler.clear();
        this.kaydet();
    }

    get adet() {
        return this.urunler.size;
    }
}

//! DEĞİŞKENLER
let urunler = [];
let aktifKategori = "Tümü";
let sonTarifListesi = "";
const tarifOnbellek = new Map(); //* Aynı ürün için API'ye tekrar istek atmamak için
const sepet = new Sepet(`sepet_${aktifKullanici == null ? "misafir" : aktifKullanici.username}`);

const urunListesi = document.getElementById("urunListesi");
const aramaInput = document.getElementById("aramaInput");
const siralamaSelect = document.getElementById("siralama");
const kategoriButonlari = document.getElementById("kategoriButonlari");
const sepetListesi = document.getElementById("sepetListesi");
const tarifIcerik = document.getElementById("tarifIcerik");

toastr.options = { positionClass: "toast-top-right", timeOut: 2000, progressBar: true };

//! YARDIMCI FONKSİYONLAR
const urunBul = (id) => urunler.find((urun) => urun.id === id);

const stokDurumlariniGetir = () => {
    const kayit = localStorage.getItem("stokDurumu");
    return kayit == null ? {} : JSON.parse(kayit);
};

const turkceKarsilastir = (a, b) => {
    a = a.toLocaleLowerCase("tr");
    b = b.toLocaleLowerCase("tr");
    const uzunluk = Math.min(a.length, b.length);

    for (let i = 0; i < uzunluk; i++) {
        if (a[i] === b[i]) continue;
        return TURK_ALFABESI.indexOf(a[i]) - TURK_ALFABESI.indexOf(b[i]);
    }
    return a.length - b.length;
};

const sepetToplami = () => {
    const araToplam = [...sepet.urunler].reduce((toplam, [id, miktar]) => toplam + urunBul(id).fiyat * miktar, 0);
    const kargo = araToplam === 0 || araToplam >= UCRETSIZ_KARGO_LIMITI ? 0 : KARGO_UCRETI;
    return { araToplam, kargo, genelToplam: araToplam + kargo };
};

//! VERİ ÇEKME
const urunleriGetir = async () => {
    try {
        const response = await fetch("../data.json");
        if (!response.ok) throw new Error(`Ürünler alınamadı: ${response.status}`);
        const veri = await response.json();

        const stoklar = stokDurumlariniGetir();

        urunler = veri
            .filter((urun) => urun.aktif)
            .map((urun) => {
                if (stoklar[urun.id] !== undefined) urun.stok = stoklar[urun.id];
                return urun.kategori === "Meyve" ? new Meyve(urun) : new Sebze(urun);
            });

        //* Sepette artık bulunmayan ürün varsa temizle
        [...sepet.urunler.keys()].forEach((id) => {
            if (!urunBul(id)) sepet.sil(id);
        });

        kategorileriOlustur();
        urunleriListele();
        sepetiGoster();
    }
    catch (error) {
        console.error(error);
        urunListesi.innerHTML = `
            <div class="alert alert-danger text-center">
                Ürünler yüklenemedi. Projeyi <b>Live Server</b> ile açtığınızdan emin olun.
            </div>`;
    }
};

const tarifleriGetir = async (malzeme) => {
    if (tarifOnbellek.has(malzeme)) return tarifOnbellek.get(malzeme);

    const response = await fetch(`${TARIF_API}/filter.php?i=${malzeme}`);
    if (!response.ok) throw new Error(`Tarifler alınamadı: ${response.status}`);
    const { meals } = await response.json();

    const tarifler = meals == null ? [] : meals;
    tarifOnbellek.set(malzeme, tarifler);
    return tarifler;
};

const tarifDetayGetir = async (tarifId) => {
    const response = await fetch(`${TARIF_API}/lookup.php?i=${tarifId}`);
    if (!response.ok) throw new Error(`Tarif detayı alınamadı: ${response.status}`);
    const { meals } = await response.json();
    return meals[0];
};

//! ARAYÜZ - ÜRÜNLER
const kategorileriOlustur = () => {
    const kategoriler = new Set(urunler.map((urun) => urun.kategori));

    kategoriButonlari.innerHTML = ["Tümü", ...kategoriler].map((kategori) => `
        <button class="btn btn-sm ${kategori === aktifKategori ? "btn-success" : "btn-outline-success"}"
            data-kategori="${kategori}">${kategori}</button>
    `).join("");
};

const urunleriListele = () => {
    const arama = aramaInput.value.trim().toLocaleLowerCase("tr");

    let liste = urunler.filter((urun) =>
        (aktifKategori === "Tümü" || urun.kategori === aktifKategori) &&
        (urun.ad.toLocaleLowerCase("tr").includes(arama) || urun.aciklama.toLocaleLowerCase("tr").includes(arama))
    );

    switch (siralamaSelect.value) {
        case "fiyatArtan":
            liste.sort((a, b) => a.fiyat - b.fiyat);
            break;
        case "fiyatAzalan":
            liste.sort((a, b) => b.fiyat - a.fiyat);
            break;
        case "adAZ":
            liste.sort((a, b) => turkceKarsilastir(a.ad, b.ad));
            break;
        case "adZA":
            liste.sort((a, b) => turkceKarsilastir(b.ad, a.ad));
            break;
        default:
            break;
    }

    document.getElementById("sonucBilgi").textContent = `${liste.length} ürün listeleniyor`;

    if (liste.length === 0) {
        urunListesi.innerHTML = `
            <div class="text-center py-5 text-muted">
                <div class="bos-sepet">🔍</div>
                "${aramaInput.value}" için ürün bulunamadı.
            </div>`;
        return;
    }

    urunListesi.innerHTML = liste.map((urun) => `
        <div class="col-6 col-md-4 col-lg-3">
            <div class="card urun-kart shadow-sm h-100">
                <div class="position-relative">
                    <img src="${urun.dosya}" class="card-img-top urun-resim" alt="${urun.ad}">
                    <span class="badge ${urun.rozetRengi} kategori-rozet">${urun.emoji} ${urun.kategori}</span>
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title mb-1">${urun.ad}</h5>
                    <p class="card-text small text-muted flex-grow-1">${urun.aciklama}</p>
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="fiyat">${Urun.paraFormat(urun.fiyat)}<small class="text-muted fw-normal">/${urun.birim}</small></span>
                    </div>
                    <p class="small mb-2">${urun.stokDurumu()}</p>
                    <div class="d-flex gap-2 mb-2">
                        <input type="number" class="form-control form-control-sm miktar-input" id="miktar-${urun.id}"
                            value="1" min="1" max="${urun.stok}" ${urun.stok === 0 ? "disabled" : ""}>
                        <button class="btn btn-success btn-sm flex-grow-1" data-islem="ekle" data-id="${urun.id}"
                            ${urun.stok === 0 ? "disabled" : ""}>Sepete Ekle</button>
                    </div>
                    <button class="btn btn-outline-secondary btn-sm" data-islem="tarif" data-id="${urun.id}"
                        data-bs-toggle="modal" data-bs-target="#tarifModal">🍲 Tarifler</button>
                </div>
            </div>
        </div>
    `).join("");
};

const sepeteEkle = (id) => {
    const urun = urunBul(id);
    const miktarInput = document.getElementById(`miktar-${id}`);
    const miktar = parseInt(miktarInput.value);

    if (isNaN(miktar) || miktar < 1) {
        toastr.warning("Geçerli bir miktar giriniz");
        return;
    }

    if (sepet.miktar(id) + miktar > urun.stok) {
        toastr.error(`Stokta yeterli ${urun.ad} yok. (Sepetinizde: ${sepet.miktar(id)} ${urun.birim})`);
        return;
    }

    sepet.ekle(id, miktar);
    miktarInput.value = 1;
    sepetiGoster();
    toastr.success(`${miktar} ${urun.birim} ${urun.ad} sepete eklendi`);
};

//! ARAYÜZ - SEPET
const sepetiGoster = () => {
    document.getElementById("sepetAdet").textContent = sepet.adet;

    if (sepet.adet === 0) {
        sepetListesi.innerHTML = `
            <div class="text-center text-muted mt-5">
                <div class="bos-sepet">🧺</div>
                <p>Sepetiniz boş</p>
            </div>`;
    }
    else {
        sepetListesi.innerHTML = [...sepet.urunler].map(([id, miktar]) => {
            const urun = urunBul(id);
            return `
                <div class="d-flex align-items-center gap-2 border-bottom py-2">
                    <img src="${urun.dosya}" class="sepet-resim" alt="${urun.ad}">
                    <div class="flex-grow-1">
                        <div class="fw-bold">${urun.ad}</div>
                        <small class="text-muted">${Urun.paraFormat(urun.fiyat)} / ${urun.birim}</small>
                        <div class="d-flex align-items-center gap-2 mt-1">
                            <button class="btn btn-outline-secondary btn-sm py-0" data-islem="azalt" data-id="${id}">−</button>
                            <span>${miktar} ${urun.birim}</span>
                            <button class="btn btn-outline-secondary btn-sm py-0" data-islem="arttir" data-id="${id}">+</button>
                        </div>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold">${Urun.paraFormat(urun.fiyat * miktar)}</div>
                        <button class="btn btn-link text-danger btn-sm p-0" data-islem="sil" data-id="${id}">Kaldır</button>
                    </div>
                </div>`;
        }).join("");
    }

    const { araToplam, kargo, genelToplam } = sepetToplami();
    document.getElementById("araToplam").textContent = Urun.paraFormat(araToplam);
    document.getElementById("kargoUcret").textContent = kargo === 0 ? "Ücretsiz" : Urun.paraFormat(kargo);
    document.getElementById("genelToplam").textContent = Urun.paraFormat(genelToplam);

    const kalan = UCRETSIZ_KARGO_LIMITI - araToplam;
    document.getElementById("kargoUcret").setAttribute("title",
        kalan > 0 ? `${Urun.paraFormat(kalan)} daha ekleyin, kargo bedava!` : "Kargo bedava");
};

const sepetIslemi = (e) => {
    const islem = e.target.getAttribute("data-islem");
    const id = Number(e.target.getAttribute("data-id"));
    if (islem == null) return;

    const urun = urunBul(id);
    const miktar = sepet.miktar(id);

    switch (islem) {
        case "arttir":
            if (miktar + 1 > urun.stok) {
                toastr.warning(`${urun.ad} için stok sınırına ulaştınız`);
                return;
            }
            sepet.guncelle(id, miktar + 1);
            break;
        case "azalt":
            sepet.guncelle(id, miktar - 1);
            break;
        case "sil":
            sepet.sil(id);
            toastr.info(`${urun.ad} sepetten çıkarıldı`);
            break;
    }
    sepetiGoster();
};

const sepetiBosalt = () => {
    if (sepet.adet === 0) {
        toastr.warning("Sepetiniz zaten boş");
        return;
    }
    if (confirm("Sepetteki tüm ürünler silinsin mi?")) {
        sepet.bosalt();
        sepetiGoster();
        toastr.info("Sepet boşaltıldı");
    }
};

//! SİPARİŞ
const siparisleriGetir = () => {
    const kayit = localStorage.getItem(`siparisler_${aktifKullanici.username}`);
    return kayit == null ? [] : JSON.parse(kayit);
};

const siparisVer = () => {
    if (sepet.adet === 0) {
        toastr.warning("Sipariş vermek için sepetinize ürün ekleyin");
        return;
    }

    const { araToplam, kargo, genelToplam } = sepetToplami();

    if (!confirm(`Toplam tutar: ${Urun.paraFormat(genelToplam)}\nSiparişi onaylıyor musunuz?`)) return;

    const siparis = {
        no: Math.floor(Math.random() * 900000) + 100000,
        tarih: new Date().toLocaleString("tr-TR"),
        kalemler: [...sepet.urunler].map(([id, miktar]) => {
            const { ad, fiyat, birim } = urunBul(id);
            return { ad, fiyat, birim, miktar };
        }),
        araToplam,
        kargo,
        genelToplam
    };

    //* Stokları düş ve kaydet
    const stoklar = stokDurumlariniGetir();
    for (const [id, miktar] of sepet.urunler) {
        const urun = urunBul(id);
        urun.stok -= miktar;
        stoklar[id] = urun.stok;
    }
    localStorage.setItem("stokDurumu", JSON.stringify(stoklar));

    localStorage.setItem(`siparisler_${aktifKullanici.username}`, JSON.stringify([siparis, ...siparisleriGetir()]));

    sepet.bosalt();
    sepetiGoster();
    urunleriListele();
    toastr.success(`Sipariş No: #${siparis.no}`, "Siparişiniz alındı 🎉");
};

const siparisleriGoster = () => {
    const siparisler = siparisleriGetir();
    const icerik = document.getElementById("siparisIcerik");

    if (siparisler.length === 0) {
        icerik.innerHTML = `<p class="text-center text-muted my-4">Henüz siparişiniz yok.</p>`;
        return;
    }

    icerik.innerHTML = siparisler.map((siparis) => `
        <div class="card shadow-sm mb-3">
            <div class="card-header d-flex justify-content-between">
                <b>#${siparis.no}</b><small class="text-muted">${siparis.tarih}</small>
            </div>
            <ul class="list-group list-group-flush">
                ${siparis.kalemler.map((k) => `
                    <li class="list-group-item d-flex justify-content-between small">
                        <span>${k.ad} × ${k.miktar} ${k.birim}</span>
                        <span>${Urun.paraFormat(k.fiyat * k.miktar)}</span>
                    </li>`).join("")}
            </ul>
            <div class="card-footer d-flex justify-content-between">
                <small>Kargo: ${siparis.kargo === 0 ? "Ücretsiz" : Urun.paraFormat(siparis.kargo)}</small>
                <b>${Urun.paraFormat(siparis.genelToplam)}</b>
            </div>
        </div>
    `).join("");
};

//! TARİFLER (TheMealDB API)
const yukleniyor = (mesaj) => `
    <div class="text-center py-5">
        <div class="spinner-border text-success"></div>
        <p class="mt-2 text-muted">${mesaj}</p>
    </div>`;

const tarifleriGoster = async (id) => {
    const urun = urunBul(id);
    document.getElementById("tarifBaslik").textContent = `${urun.emoji} ${urun.ad} ile yapılan tarifler`;
    tarifIcerik.innerHTML = yukleniyor("Tarifler getiriliyor...");

    try {
        const tarifler = await tarifleriGetir(urun.ingilizce);

        if (tarifler.length === 0) {
            tarifIcerik.innerHTML = `
                <div class="text-center py-5 text-muted">
                    <div class="bos-sepet">🤷</div>
                    ${urun.ad} için tarif bulunamadı.
                </div>`;
            return;
        }

        sonTarifListesi = `
            <p class="small text-muted">${tarifler.length} tarif bulundu. Detay için bir tarife tıklayın.</p>
            <div class="row g-3">
                ${tarifler.slice(0, 12).map(({ idMeal, strMeal, strMealThumb }) => `
                    <div class="col-6 col-md-4">
                        <div class="card tarif-kart shadow-sm h-100" data-tarif="${idMeal}">
                            <img src="${strMealThumb}/preview" class="card-img-top" alt="${strMeal}" data-tarif="${idMeal}">
                            <div class="card-body p-2 small fw-bold" data-tarif="${idMeal}">${strMeal}</div>
                        </div>
                    </div>`).join("")}
            </div>`;
        tarifIcerik.innerHTML = sonTarifListesi;
    }
    catch (error) {
        console.error(error);
        tarifIcerik.innerHTML = `<div class="alert alert-danger">Tarifler yüklenemedi. İnternet bağlantınızı kontrol edin.</div>`;
    }
};

const tarifDetayGoster = async (tarifId) => {
    tarifIcerik.innerHTML = yukleniyor("Tarif detayı getiriliyor...");

    try {
        const tarif = await tarifDetayGetir(tarifId);

        const malzemeler = [];
        for (let i = 1; i <= 20; i++) {
            const malzeme = tarif[`strIngredient${i}`];
            const olcu = tarif[`strMeasure${i}`];
            if (malzeme == null || malzeme.trim() === "") break;
            malzemeler.push(`<li>${olcu ? olcu.trim() : ""} ${malzeme}</li>`);
        }

        tarifIcerik.innerHTML = `
            <button class="btn btn-sm btn-outline-secondary mb-3" id="tarifGeriBtn">← Tariflere dön</button>
            <div class="row g-3">
                <div class="col-md-5">
                    <img src="${tarif.strMealThumb}" class="img-fluid rounded shadow-sm" alt="${tarif.strMeal}">
                    <div class="mt-2">
                        <span class="badge bg-success">${tarif.strCategory}</span>
                        <span class="badge bg-secondary">${tarif.strArea}</span>
                    </div>
                    <h6 class="mt-3">Malzemeler</h6>
                    <ul class="small">${malzemeler.join("")}</ul>
                </div>
                <div class="col-md-7">
                    <h4>${tarif.strMeal}</h4>
                    <p class="small tarif-adimlar" id="tarifAdimlar"></p>
                    ${tarif.strYoutube ? `<a href="${tarif.strYoutube}" target="_blank" class="btn btn-danger btn-sm">▶ YouTube'da izle</a>` : ""}
                </div>
            </div>`;

        //* Uzun metin textContent ile güvenli şekilde yazılır
        document.getElementById("tarifAdimlar").textContent = tarif.strInstructions;
    }
    catch (error) {
        console.error(error);
        tarifIcerik.innerHTML = `<div class="alert alert-danger">Tarif detayı yüklenemedi.</div>`;
    }
};

const tarifTiklama = (e) => {
    if (e.target.id === "tarifGeriBtn") {
        tarifIcerik.innerHTML = sonTarifListesi;
        return;
    }
    const tarifId = e.target.getAttribute("data-tarif");
    if (tarifId != null) tarifDetayGoster(tarifId);
};

//! SAYFA BİLGİLERİ
const sayfaBilgileriniDoldur = () => {
    const simdi = new Date();
    const saat = simdi.getHours();
    let selam;

    if (saat < 6) selam = "İyi geceler";
    else if (saat < 12) selam = "Günaydın";
    else if (saat < 18) selam = "İyi günler";
    else selam = "İyi akşamlar";

    document.getElementById("selamlama").textContent = `${selam} ${aktifKullanici.name}!`;
    document.getElementById("kullaniciAdi").textContent = `👤 ${aktifKullanici.name} ${aktifKullanici.surname}`;
    document.getElementById("tarih").textContent = simdi.toLocaleDateString("tr-TR", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    });

    const kargoMetni = `${UCRETSIZ_KARGO_LIMITI} ₺ ve üzeri alışverişte kargo bedava!`;
    document.getElementById("kargoBilgi").textContent = kargoMetni;
    document.getElementById("kargoKart").textContent = `Aynı gün teslimat. ${kargoMetni}`;
    document.getElementById("telif").textContent = `© ${simdi.getFullYear()} Manav Sepeti`;
};

const cikisYap = () => {
    if (confirm("Çıkış yapmak istediğinize emin misiniz?")) {
        sessionStorage.removeItem("aktifKullanici");
        window.location.replace("../index.html");
    }
};

//! EVENTLER
function runEvents() {
    document.addEventListener("DOMContentLoaded", () => {
        sayfaBilgileriniDoldur();
        urunleriGetir();
    });

    aramaInput.addEventListener("input", urunleriListele);
    siralamaSelect.addEventListener("change", urunleriListele);

    kategoriButonlari.addEventListener("click", (e) => {
        const kategori = e.target.getAttribute("data-kategori");
        if (kategori == null) return;
        aktifKategori = kategori;
        kategorileriOlustur();
        urunleriListele();
    });

    urunListesi.addEventListener("click", (e) => {
        const islem = e.target.getAttribute("data-islem");
        const id = Number(e.target.getAttribute("data-id"));
        if (islem === "ekle") sepeteEkle(id);
        else if (islem === "tarif") tarifleriGoster(id);
    });

    sepetListesi.addEventListener("click", sepetIslemi);
    tarifIcerik.addEventListener("click", tarifTiklama);
    document.getElementById("sepetiBosaltBtn").addEventListener("click", sepetiBosalt);
    document.getElementById("siparisVerBtn").addEventListener("click", siparisVer);
    document.getElementById("siparislerimLink").addEventListener("click", siparisleriGoster);
    document.getElementById("cikisBtn").addEventListener("click", cikisYap);
}

if (aktifKullanici != null) runEvents();
