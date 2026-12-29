
/* =========================================
   KENT BİSİKLET KİRALAMA YÖNETİM SİSTEMİ
========================================= */


/* 1. KİRALAMA TARİFESİ */

const MIN_BAKIYE = 20;

const ILK_SURE = 30;
const ILK_UCRET = 15;

const BLOK = 15;
const BLOK_UCRET = 7;

const TOPLAM_BISIKLET = 150;
const ISTASYON_SAYISI = 8;


/* 2. SİSTEM VERİLERİ */

const S = {

    kartlar: {
        "5501": 85,
        "5502": 10,
        "5503": 200
    },

    borc: {},

    aktif: {},

    ist: {
        1: 19,
        2: 19,
        3: 19,
        4: 19,
        5: 19,
        6: 19,
        7: 18,
        8: 18
    }

};


/* 3. YARDIMCI FONKSİYONLAR */

// HTML elemanını ID üzerinden bulur.
const $ = id => document.getElementById(id);


// Para değerlerini iki ondalık basamağa yuvarlar.
function yuvarla(sayi) {

    return Math.round(
        (sayi + Number.EPSILON) * 100
    ) / 100;

}


// TL biçiminde gösterim yapar.
function para(sayi) {

    return yuvarla(sayi).toLocaleString("tr-TR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }) + " TL";

}


// Kartın sistemde kayıtlı olup olmadığını kontrol eder.
function kartVar(kart) {

    return Object.hasOwn(S.kartlar, kart);

}


// Güvenli tablo hücresi oluşturur.
function hucre(metin) {

    const td = document.createElement("td");

    td.textContent = metin;

    return td;

}


// İşlem mesajlarını gösterir.
function mesaj(ok, metin) {

    const alan = $("msg");

    alan.className = ok ? "ok" : "err";

    alan.textContent = metin;

    alan.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

}


// Verileri tarayıcıya kaydeder.
function kaydet() {

    try {

        localStorage.setItem("kbk", JSON.stringify(S));

    } catch (hata) {

        console.error("Veriler kaydedilemedi:", hata);

    }

}


/* 4. KAYITLI VERİLERİ YÜKLEME */

function verileriYukle() {

    try {

        const kayit = JSON.parse(
            localStorage.getItem("kbk") || "null"
        );

        if (!kayit || typeof kayit !== "object") return;


        // Kart bakiyelerini yükle.
        if (
            kayit.kartlar &&
            typeof kayit.kartlar === "object" &&
            !Array.isArray(kayit.kartlar)
        ) {

            for (const [kart, bakiye] of Object.entries(kayit.kartlar)) {

                if (
                    /^\d{4,10}$/.test(kart) &&
                    Number.isFinite(bakiye) &&
                    bakiye >= 0
                ) {

                    S.kartlar[kart] = yuvarla(bakiye);

                }

            }

        }


        // Kart borçlarını yükle.
        if (kayit.borc && typeof kayit.borc === "object") {

            for (const [kart, borc] of Object.entries(kayit.borc)) {

                if (
                    kartVar(kart) &&
                    Number.isFinite(borc) &&
                    borc > 0
                ) {

                    S.borc[kart] = yuvarla(borc);

                }

            }

        }


        // Aktif kiralamaları yükle.
        if (kayit.aktif && typeof kayit.aktif === "object") {

            for (const [kart, bilgi] of Object.entries(kayit.aktif)) {

                if (
                    kartVar(kart) &&
                    bilgi &&
                    Number.isInteger(bilgi.ist) &&
                    bilgi.ist >= 1 &&
                    bilgi.ist <= ISTASYON_SAYISI &&
                    Number.isFinite(bilgi.t)
                ) {

                    S.aktif[kart] = bilgi;

                }

            }

        }


        // İstasyonlardaki bisiklet sayılarını yükle.
        if (kayit.ist && typeof kayit.ist === "object") {

            for (let i = 1; i <= ISTASYON_SAYISI; i++) {

                const sayi = kayit.ist[i];

                if (
                    Number.isInteger(sayi) &&
                    sayi >= 0
                ) {

                    S.ist[i] = sayi;

                }

            }

        }

    } catch (hata) {

        console.error("Kayıtlı veriler yüklenemedi:", hata);

    }

}


/* 5. ÜCRET HESAPLAMA */

function ucret(dakika) {

    if (dakika <= ILK_SURE) {

        return ILK_UCRET;

    }

    const ekSure = Math.ceil(
        (dakika - ILK_SURE) / BLOK
    );

    return ILK_UCRET + ekSure * BLOK_UCRET;

}


/* 6. KİRALAMA BAŞLATMA */

function baslat() {

    const kart = $("k1").value.trim();

    const istasyon = Number($("i1").value);


    // Kart kontrolü
    if (!kartVar(kart)) {

        return mesaj(false, "Bu kart numarası sistemde kayıtlı değil.");

    }


    // Aynı kartla ikinci kiralama engellenir.
    if (S.aktif[kart]) {

        return mesaj(false, "Bu kartla zaten aktif bir kiralama bulunuyor.");

    }


    // Önceki borç kontrolü
    if ((S.borc[kart] || 0) > 0) {

        return mesaj(
            false,
            "Kartta " + para(S.borc[kart]) +
            " borç bulunuyor. Önce bakiye yüklenmeli."
        );

    }


    // Minimum bakiye kontrolü
    if (S.kartlar[kart] < MIN_BAKIYE) {

        return mesaj(
            false,
            "Yetersiz bakiye! Kiralama için en az 20 TL gerekli."
        );

    }


    // İstasyon kontrolü
    if (!Number.isInteger(istasyon) || !Object.hasOwn(S.ist, istasyon)) {

        return mesaj(false, "Geçerli bir istasyon seçmelisiniz.");

    }


    // Boş bisiklet kontrolü
    if (S.ist[istasyon] <= 0) {

        return mesaj(false, "Bu istasyonda boş bisiklet bulunmuyor.");

    }


    // Bisiklet istasyondan alınır.
    S.ist[istasyon]--;


    // Kiralama kaydı oluşturulur.
    S.aktif[kart] = {

        ist: istasyon,

        t: Date.now()

    };


    kaydet();

    render();


    $("k1").value = "";


    mesaj(
        true,
        "Kiralama başarıyla başlatıldı! Kart: " +
        kart + " | İstasyon: " + istasyon
    );

}


/* 7. BİSİKLET TESLİMİ */

function teslim() {

    const kart = $("k2").value.trim();

    const istasyon = Number($("i2").value);


    // Aktif kiralama kontrolü
    if (!S.aktif[kart]) {

        return mesaj(
            false,
            "Bu karta ait aktif bir kiralama bulunamadı."
        );

    }


    // Teslim istasyonu kontrolü
    if (
        !Number.isInteger(istasyon) ||
        !Object.hasOwn(S.ist, istasyon)
    ) {

        return mesaj(false, "Geçerli bir teslim istasyonu seçmelisiniz.");

    }


    // Manuel süre girilmiş mi?
    const girilenSure = $("s2").value.trim();

    let dakika;


    if (girilenSure !== "") {

        dakika = Number(girilenSure);

        if (!Number.isFinite(dakika) || dakika < 0) {

            return mesaj(
                false,
                "Kiralama süresi sıfır veya daha büyük olmalıdır."
            );

        }

    } else {

        // Gerçek kiralama süresi hesaplanır.
        dakika = (
            Date.now() - S.aktif[kart].t
        ) / 60000;

    }


    // Süre yukarı yuvarlanır.
    const hesaplananSure = Math.ceil(dakika);


    // Ücret hesaplanır.
    const tutar = ucret(dakika);


    // Kart bakiyesi
    const bakiye = S.kartlar[kart];


    // Bakiyeden en fazla mevcut bakiye kadar kesilir.
    const kesilen = Math.min(tutar, bakiye);

    S.kartlar[kart] = yuvarla(bakiye - kesilen);


    // Yetmeyen miktar borç olarak kaydedilir.
    const kalanBorc = yuvarla(tutar - kesilen);


    if (kalanBorc > 0) {

        S.borc[kart] = yuvarla(
            (S.borc[kart] || 0) + kalanBorc
        );

    }


    // Bisiklet teslim alınan istasyona eklenir.
    S.ist[istasyon]++;


    // Aktif kiralama sona erer.
    delete S.aktif[kart];


    kaydet();

    render();


    $("k2").value = "";

    $("s2").value = "";


    let sonuc =
        "Bisiklet başarıyla teslim alındı! " +
        "Süre: " + hesaplananSure + " dakika. " +
        "Ücret: " + para(tutar) + ". " +
        "Kalan bakiye: " + para(S.kartlar[kart]) + ".";


    if (kalanBorc > 0) {

        sonuc +=
            " Bakiye yetersiz olduğu için " +
            para(kalanBorc) + " borç kaydedildi.";

    }


    mesaj(true, sonuc);

}


/* 8. BAKİYE YÜKLEME */

function yukle() {

    const kart = $("k3").value.trim();

    const miktar = Number($("m3").value);


    if (!kartVar(kart)) {

        return mesaj(false, "Kart bulunamadı.");

    }


    if (!Number.isFinite(miktar) || miktar <= 0) {

        return mesaj(false, "Yüklenecek tutar sıfırdan büyük olmalıdır.");

    }


    const yuklenen = yuvarla(miktar);

    if (yuklenen <= 0) {

        return mesaj(false, "Geçerli bir yükleme tutarı giriniz.");

    }


    let kalan = yuklenen;

    let odenenBorc = 0;


    // Önce mevcut borç tahsil edilir.
    const borc = S.borc[kart] || 0;


    if (borc > 0) {

        odenenBorc = Math.min(borc, kalan);

        kalan = yuvarla(kalan - odenenBorc);


        const yeniBorc = yuvarla(borc - odenenBorc);


        if (yeniBorc > 0) {

            S.borc[kart] = yeniBorc;

        } else {

            delete S.borc[kart];

        }

    }


    // Kalan para karta eklenir.
    S.kartlar[kart] = yuvarla(
        S.kartlar[kart] + kalan
    );


    kaydet();

    render();


    $("k3").value = "";

    $("m3").value = "";


    mesaj(
        true,
        "Bakiye yükleme tamamlandı! " +
        "Yüklenen: " + para(yuklenen) +
        " | Ödenen borç: " + para(odenenBorc) +
        " | Yeni bakiye: " + para(S.kartlar[kart])
    );

}


/* 9. YENİ KART OLUŞTURMA */

function yeniKart() {

    const kart = $("k4").value.trim();

    const bakiyeGirdisi = $("m4").value.trim();

    const bakiye = bakiyeGirdisi === ""
        ? 0
        : Number(bakiyeGirdisi);


    // Kart numarası 4-10 haneli olmalı.
    if (!/^\d{4,10}$/.test(kart)) {

        return mesaj(
            false,
            "Kart numarası 4 ile 10 haneli rakamlardan oluşmalıdır."
        );

    }


    // Aynı kart tekrar eklenemez.
    if (kartVar(kart)) {

        return mesaj(false, "Bu kart numarası zaten kayıtlı.");

    }


    if (!Number.isFinite(bakiye) || bakiye < 0) {

        return mesaj(
            false,
            "Başlangıç bakiyesi sıfır veya daha büyük olmalıdır."
        );

    }


    S.kartlar[kart] = yuvarla(bakiye);


    kaydet();

    render();


    $("k4").value = "";

    $("m4").value = "";


    let sonuc =
        "Yeni kart başarıyla oluşturuldu! Kart: " +
        kart + " | Bakiye: " + para(bakiye);


    if (bakiye < MIN_BAKIYE) {

        sonuc += " Kiralama için en az 20 TL yüklenmelidir.";

    }


    mesaj(true, sonuc);

}


/* 10. AKTİF KİRALAMALAR TABLOSU */

function renderAktif() {

    const tablo = $("aktif");

    tablo.replaceChildren();


    const kartlar = Object.keys(S.aktif);


    $("aktifSayi").textContent = kartlar.length;


    if (kartlar.length === 0) {

        const satir = document.createElement("tr");

        const hucreBos = hucre("Şu anda aktif kiralama bulunmuyor.");

        hucreBos.colSpan = 5;

        satir.appendChild(hucreBos);

        tablo.appendChild(satir);

        return;

    }


    kartlar.forEach(kart => {

        const bilgi = S.aktif[kart];

        const dakika = Math.max(
            0,
            (Date.now() - bilgi.t) / 60000
        );


        const baslangic = new Date(bilgi.t).toLocaleTimeString(
            "tr-TR",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );


        const satir = document.createElement("tr");


        satir.appendChild(hucre(kart));

        satir.appendChild(hucre("İstasyon " + bilgi.ist));

        satir.appendChild(hucre(baslangic));

        satir.appendChild(
            hucre(Math.ceil(dakika) + " dk")
        );

        satir.appendChild(
            hucre(para(ucret(dakika)))
        );


        tablo.appendChild(satir);

    });

}


/* 11. KART TABLOSU */

function renderKartlar() {

    const tablo = $("kartlar");

    tablo.replaceChildren();


    Object.keys(S.kartlar).forEach(kart => {

        const satir = document.createElement("tr");

        const bakiye = S.kartlar[kart];

        const borc = S.borc[kart] || 0;

        let durum = "Boşta";


        if (S.aktif[kart]) {

            durum = "Kirada (İstasyon " +
                S.aktif[kart].ist + ")";

        } else if (borc > 0) {

            durum = "Borçlu";

        } else if (bakiye < MIN_BAKIYE) {

            durum = "Bakiye yetersiz";

        }


        satir.appendChild(hucre(kart));

        satir.appendChild(hucre(para(bakiye)));

        satir.appendChild(hucre(para(borc)));

        satir.appendChild(hucre(durum));


        tablo.appendChild(satir);

    });

}


/* 12. İSTASYON TABLOSU */

function renderIstasyonlar() {

    const alan = $("ist");

    alan.replaceChildren();


    for (let i = 1; i <= ISTASYON_SAYISI; i++) {

        const kutu = document.createElement("div");

        const baslik = document.createElement("span");

        baslik.textContent = "İstasyon " + i;


        const sayi = document.createElement("strong");

        sayi.textContent = S.ist[i];


        kutu.appendChild(baslik);

        kutu.appendChild(sayi);


        alan.appendChild(kutu);

    }


    // İstasyonlarda bulunan boş bisikletlerin toplamı.
    const bosBisiklet = Object.values(S.ist).reduce(
        (toplam, sayi) => toplam + sayi,
        0
    );


    $("toplam").textContent = bosBisiklet;

}


/* 13. HARİTA OLUŞTURMA */

function renderHarita() {

    const alan = $("haritaNoktalari");

    if (!alan) return;

    alan.replaceChildren();


    const konumlar = [
        { id: 1, x: 30, y: 20 },
        { id: 2, x: 55, y: 17 },
        { id: 3, x: 78, y: 30 },
        { id: 4, x: 42, y: 42 },
        { id: 5, x: 68, y: 53 },
        { id: 6, x: 88, y: 65 },
        { id: 7, x: 35, y: 75 },
        { id: 8, x: 65, y: 83 }
    ];


    konumlar.forEach(konum => {

        const nokta = document.createElement("div");

        nokta.className = "map-marker";

        nokta.style.left = konum.x + "%";

        nokta.style.top = konum.y + "%";


        const baslik = document.createElement("span");

        baslik.textContent = "İstasyon " + konum.id;


        const sayi = document.createElement("strong");

        sayi.textContent = S.ist[konum.id] + " bisiklet";


        nokta.appendChild(baslik);

        nokta.appendChild(sayi);

        alan.appendChild(nokta);

    });

}


/* 14. MÜŞTERİ İSTASYONLARINI GÖSTERME */

function renderMusteriIstasyonlari() {

    const alan = $("musteriIstasyonlari");

    if (!alan) return;

    alan.replaceChildren();


    for (let i = 1; i <= ISTASYON_SAYISI; i++) {

        const kutu = document.createElement("div");

        kutu.className = "customer-station";


        const baslik = document.createElement("span");

        baslik.textContent = "📍 İstasyon " + i;


        const sayi = document.createElement("strong");

        sayi.textContent = S.ist[i];


        const aciklama = document.createElement("small");

        aciklama.textContent = "Boş bisiklet";


        kutu.appendChild(baslik);

        kutu.appendChild(sayi);

        kutu.appendChild(aciklama);


        alan.appendChild(kutu);

    }

}


/* 15. MÜŞTERİ BAKİYE SORGULAMA */

function musteriBakiyeSorgula() {

    const kart = $("musteriKart").value.trim();

    const sonuc = $("musteriBakiyeSonuc");

    sonuc.className = "";


    if (!kartVar(kart)) {

        sonuc.textContent = "Bu kart numarası sistemde bulunamadı.";

        sonuc.className = "error";

        return;

    }


    const bakiye = S.kartlar[kart];

    const borc = S.borc[kart] || 0;


    sonuc.className = "success";

    sonuc.textContent =
        "Kart bakiyesi: " + para(bakiye) +
        " | Kart borcu: " + para(borc) +
        (S.aktif[kart]
            ? " | Bisikletiniz şu anda kullanımda."
            : " | Kartınızda aktif kiralama bulunmuyor.");

}


/* 16. TÜM EKRANI GÜNCELLEME */

function render() {

    renderAktif();

    renderKartlar();

    renderIstasyonlar();

    renderHarita();

    renderMusteriIstasyonlari();

}


/* 17. GÖRÜNÜMLER ARASI GEÇİŞ */

function musteriGorunumunuAc() {

    $("yonetimGorunumu").hidden = true;

    $("musteriGorunumu").hidden = false;


    renderMusteriIstasyonlari();


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


function yonetimGorunumunuAc() {

    $("musteriGorunumu").hidden = true;

    $("yonetimGorunumu").hidden = false;


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* 18. MENÜ BAĞLANTILARI */

function menuBaglantilariniHazirla() {

    const baglantilar = document.querySelectorAll(".navigation a");


    baglantilar.forEach(link => {

        link.addEventListener("click", function(event) {

            event.preventDefault();


            const hedef = this.getAttribute("href");


            // Müşteri görünümünü aç.
            if (hedef === "#musteri") {

                musteriGorunumunuAc();

            } else {

                // Yönetim görünümünü aç.
                yonetimGorunumunuAc();


                // Tıklanan menü bağlantısını aktif yap.
                if (hedef === "#dashboard") {

                    window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                    });

                } else {

                    const bolum = document.querySelector(hedef);

                    if (bolum) {

                        bolum.scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        });

                    }

                }

            }


            // Menüde aktif bağlantıyı güncelle.
            baglantilar.forEach(item => {

                item.classList.remove("active");

            });

            this.classList.add("active");

        });

    });

}


/* 19. İSTASYON SEÇENEKLERİNİ OLUŞTURMA */

function istasyonlariHazirla() {

    ["i1", "i2"].forEach(id => {

        const secim = $(id);

        secim.replaceChildren();


        for (let i = 1; i <= ISTASYON_SAYISI; i++) {

            const secenek = document.createElement("option");

            secenek.value = i;

            secenek.textContent = "İstasyon " + i;

            secim.appendChild(secenek);

        }

    });

}


/* 20. BUTONLARI SİSTEME BAĞLAMA */

function butonlariHazirla() {

    $("b1").addEventListener("click", baslat);

    $("b2").addEventListener("click", teslim);

    $("b3").addEventListener("click", yukle);

    $("b4").addEventListener("click", yeniKart);


    $("musteriSorgula").addEventListener(
        "click",
        musteriBakiyeSorgula
    );

}


/* 21. SİSTEMİ BAŞLATMA */
/* 21. SİSTEMİ BAŞLATMA */

verileriYukle();

istasyonlariHazirla();

butonlariHazirla();

menuBaglantilariniHazirla();

render();


/* 22. AKTİF KİRALAMALARI 15 SANİYEDE BİR GÜNCELLE */

setInterval(() => {

    renderAktif();

}, 15000);

butonlariHazirla();

menuBaglantilariniHazirla();

render();


/* 22. AKTİF KİRALAMALARI 15 SANİYEDE BİR GÜNCELLE */

setInterval(() => {

    renderAktif();

}, 15000);
