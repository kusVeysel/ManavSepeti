//? GİRİŞ / KAYIT İŞLEMLERİ
//* Kullanıcılar localStorage'da "kullanicilar" anahtarı altında dizi olarak tutulur.
//* Giriş yapan kullanıcı sessionStorage'a yazılır (sekme kapanınca oturum biter).

class Kullanici {
    constructor(id, name, surname, username, password, email, phone) {
        this.id = id;
        this.name = name;
        this.surname = surname;
        this.username = username;
        this.password = password;
        this.email = email;
        this.phone = phone;
    }
}

toastr.options = { positionClass: "toast-top-right", timeOut: 2500, progressBar: true };

const YESIL = "#66bb6a";
const KIRMIZI = "#ef5350";

//* Şifreyi göster / gizle
const sifreGoster = (inputId, buton) => {
    const input = document.getElementById(inputId);
    if (input.getAttribute("type") === "password") {
        input.setAttribute("type", "text");
        buton.textContent = "🙈";
    }
    else {
        input.setAttribute("type", "password");
        buton.textContent = "👁️";
    }
};

const kullanicilariGetir = () => {
    if (localStorage.getItem("kullanicilar") == null) {
        return [];
    }
    return JSON.parse(localStorage.getItem("kullanicilar"));
};

//* Kullanıcı adları büyük/küçük harf duyarsız karşılaştırılır (Veysel = veysel = VEYSEL)
const ayniKullaniciAdi = (a, b) =>
    a.trim().toLocaleLowerCase("tr-TR") === b.trim().toLocaleLowerCase("tr-TR");

const kenarlikRengi = (renk) => {
    document.getElementById("kullaniciadi").style.setProperty("border", `2px solid ${renk}`, "important");
    document.getElementById("sifre").style.setProperty("border", `2px solid ${renk}`, "important");
    document.querySelectorAll(".kutu label").forEach((label) => label.style.setProperty("color", renk, "important"));
};

const giriscontrol = (kullaniciadi, sifre) => {

    if (kullaniciadi.trim() === "" && sifre.trim() === "") {
        toastr.warning("Kullanıcı adı ve şifre giriniz", "Uyarı");
        return;
    }
    else if (sifre.trim() === "") {
        toastr.warning("Şifre giriniz", "Uyarı");
        return;
    }
    else if (kullaniciadi.trim() === "") {
        toastr.warning("Kullanıcı adı giriniz", "Uyarı");
        return;
    }

    const kullanici = kullanicilariGetir().find((k) => ayniKullaniciAdi(k.username, kullaniciadi) && k.password === sifre);

    if (kullanici) {
        toastr.success(`Hoş geldin ${kullanici.name}`, "Giriş başarılı");
        kenarlikRengi(YESIL);

        if (document.getElementById("benihatirla").checked) {
            localStorage.setItem("hatirlananKullanici", kullanici.username);
        }
        else {
            localStorage.removeItem("hatirlananKullanici");
        }

        const { id, name, surname, username } = kullanici;
        sessionStorage.setItem("aktifKullanici", JSON.stringify({ id, name, surname, username }));

        setTimeout(() => {
            window.location.replace("html/Anasayfa.html");
        }, 1000);
    }
    else {
        toastr.error("Kullanıcı adı veya şifre hatalı", "Hata");
        kenarlikRengi(KIRMIZI);
    }
};

const kayitol = () => {
    let name = document.getElementById("isim");
    let surname = document.getElementById("soyisim");
    let username = document.getElementById("kullaniciadi");
    let password = document.getElementById("sifre");
    let email = document.getElementById("email");
    let phone = document.getElementById("telefon");
    let gec = 0;

    const kayit = [name, surname, username, password, email, phone];

    kayit.forEach((item) => {
        if (item.value.trim() === "") {
            toastr.warning(item.getAttribute("data-uyari"));
            item.style.setProperty("border", `2px solid ${KIRMIZI}`, "important");
        }
        else {
            item.style.setProperty("border", `2px solid ${YESIL}`, "important");
            gec++;
        }
    });

    if (gec !== kayit.length) return;

    if (!email.value.includes("@") || !email.value.includes(".")) {
        toastr.warning("Geçerli bir email giriniz");
        email.style.setProperty("border", `2px solid ${KIRMIZI}`, "important");
        return;
    }

    if (password.value.length < 4) {
        toastr.warning("Şifre en az 4 karakter olmalıdır");
        password.style.setProperty("border", `2px solid ${KIRMIZI}`, "important");
        return;
    }

    const kullanicilar = kullanicilariGetir();

    if (kullanicilar.some((k) => ayniKullaniciAdi(k.username, username.value))) {
        toastr.error("Bu kullanıcı adı zaten alınmış");
        username.style.setProperty("border", `2px solid ${KIRMIZI}`, "important");
        return;
    }

    const yeniKullanici = new Kullanici(kullanicilar.length + 1, name.value.trim(), surname.value.trim(),
        username.value.trim(), password.value, email.value.trim(), phone.value.trim());

    localStorage.setItem("kullanicilar", JSON.stringify([...kullanicilar, yeniKullanici]));
    toastr.success("Kayıt başarılı, giriş sayfasına yönlendiriliyorsunuz");
    setTimeout(() => {
        window.location.href = "../index.html";
    }, 1000);
};

//* Enter tuşuyla giriş / kayıt
document.addEventListener("keyup", (e) => {
    if (e.key !== "Enter") return;
    if (document.getElementById("telefon")) {
        kayitol();
    }
    else if (document.getElementById("kullaniciadi")) {
        giriscontrol(document.getElementById("kullaniciadi").value, document.getElementById("sifre").value);
    }
});

//* "Beni hatırla" seçildiyse kullanıcı adını doldur
document.addEventListener("DOMContentLoaded", () => {
    const hatirlanan = localStorage.getItem("hatirlananKullanici");
    const benihatirla = document.getElementById("benihatirla");
    if (hatirlanan != null && benihatirla) {
        document.getElementById("kullaniciadi").value = hatirlanan;
        benihatirla.checked = true;
    }
});
