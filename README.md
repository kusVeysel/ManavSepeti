### 🍏 Manav Sepeti

Manav Sepeti, JavaScript ile yazılmış mini bir meyve & sebze alışveriş sitesidir.

Ürün verileri JSON dosyasından, yemek tarifleri ise [public-apis](https://github.com/public-apis/public-apis) listesinin **Food & Drink** bölümünde yer alan [TheMealDB](https://www.themealdb.com) API'sinden çekilmektedir.

### 📸 Ekran Görüntüleri

**🔐 Giriş & Kayıt**

| Giriş | Kayıt |
|:---:|:---:|
| ![Giriş sayfası](screenshots/giris.png) | ![Kayıt sayfası](screenshots/kayit.png) |

**🛒 Mağaza**

| Ana sayfa | Kategori filtresi & sıralama |
|:---:|:---:|
| ![Mağaza ana sayfası](screenshots/magaza.png) | ![Sebze filtresi, fiyata göre artan sıralama](screenshots/filtre.png) |

<details>
<summary><b>🖼️ Mağazanın tam sayfa görünümü (görmek için tıklayın)</b></summary>
<br>

![Mağazanın tam sayfa görünümü](screenshots/magaza_tam.png)

</details>

**🧺 Sepet & Sipariş**

| Sepet | Siparişlerim |
|:---:|:---:|
| ![Sepet paneli](screenshots/sepet.png) | ![Sipariş geçmişi](screenshots/siparisler.png) |

**🍲 Tarifler (TheMealDB API)**

| Tarif listesi | Tarif detayı |
|:---:|:---:|
| ![Elma ile yapılan tarifler](screenshots/tarifler.png) | ![Tarif detayı](screenshots/tarif-detay.png) |

### ▶️ Çalıştırma

>[!CAUTION]
> **Veriler JSON üzerinden çekildiği için projeyi F5 ile değil, `index.html` dosyasını Alt + L + O (Open with Live Server) ile başlatın. Aksi takdirde ürünler gelmeyecektir.**

1. `index.html` → **Hemen kayıt ol** ile hesap oluşturun.
2. Oluşturduğunuz kullanıcı adı ve şifre ile giriş yapın.
3. Ürünleri sepete ekleyin, tariflere göz atın ve sipariş verin.

### ✨ Özellikler

**🔐 Giriş & Kayıt**
- Modern, cam (glassmorphism) görünümlü giriş ve kayıt ekranları
- Yukarı kayan (floating) etiketler, şifreyi göster / gizle butonu
- **Beni hatırla** seçeneği ile kullanıcı adının hatırlanması
- Boş alan, email formatı, şifre uzunluğu ve aynı kullanıcı adı kontrolleri
- Enter tuşu ile giriş / kayıt
- Kullanıcılar `localStorage`, aktif oturum `sessionStorage` üzerinde tutulur; giriş yapılmadan mağazaya girilemez

**🛒 Mağaza**
- Ürünler `data.json` dosyasından `fetch` + `async/await` ile çekilir
- Ürün arama, kategori filtresi (Tümü / Meyve / Sebze), fiyat ve isme göre sıralama (Türkçe alfabeye uygun)
- Stok durumu gösterimi (Son X kg!, Tükendi)
- Saate göre kişisel selamlama (Günaydın, İyi akşamlar...) ve güncel tarih

**🧺 Sepet & Sipariş**
- Sepete ekleme, miktar arttırma / azaltma, ürün kaldırma ve sepeti boşaltma
- Stoktan fazla ürün eklenmesinin engellenmesi
- Kargo hesabı (**250 ₺** ve üzeri alışverişte kargo bedava)
- Sipariş verildiğinde stoktan düşme ve **Siparişlerim** bölümünde sipariş geçmişi
- Sepet ve siparişler her kullanıcıya özel olarak saklanır

**🍲 Tarifler (TheMealDB API)**
- Her ürün için o ürünle yapılan yemek tarifleri
- Tarife tıklayınca malzemeler, yapılışı ve YouTube videosu
- Aynı ürün için tekrar istek atılmaması için `Map` ile önbellekleme
- Tarifler API'den **İngilizce** olarak gelmektedir (Ayva, Karpuz ve Kavun için API'de tarif bulunmamaktadır)

**🔔 Bildirimler**
- Tüm bildirimler Toastr ile sağ üst köşede gösterilir

### 📚 Kullanılan Konular

Sınıflar (OOP), `static`, kalıtım (`extends`, `super`), getter, `Map`, `Set`, destructuring, spread operatörü, arrow function, `fetch`, `async/await`, `try/catch`, Local & Session Storage, dizi metotları (`map`, `filter`, `find`, `some`, `reduce`, `sort`...), string metotları, koşul yapıları, `switch-case`, döngüler (`for`, `for...of`, `break`, `continue`), `Date`, `Math`, diyalog kutuları (`confirm`), klavye ve input eventleri, DOM işlemleri.

Ek olarak: **Bootstrap 5**, **Toastr** ve **jQuery** (Toastr için).

### 📁 Klasör Yapısı

```
MeyveSebzeAlisveris
├── index.html           → Giriş sayfası
├── app.js               → Giriş / kayıt işlemleri
├── data.json            → Ürün verileri
├── html
│   ├── Anasayfa.html    → Mağaza sayfası
│   └── kayit.html       → Kayıt sayfası
├── js
│   └── magaza.js        → Ürün, sepet, sipariş ve tarif işlemleri
├── css
│   ├── style.css        → Giriş & kayıt ortak stilleri
│   ├── giris.css        → Giriş sayfasına özel stiller
│   └── anasayfa.css     → Mağaza stilleri
├── images               → Ürün görselleri
├── screenshots          → README ekran görüntüleri
└── Toastr               → Bildirim kütüphanesi
```

---

**Veysel KUŞ**
