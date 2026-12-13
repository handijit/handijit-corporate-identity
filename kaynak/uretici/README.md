# Kurumsal kimlik üreticisi

Paketteki renkli dosyaları ve kılavuzu tasarım tokenlarından üretir. Renk, logo ve font değerlerinin tek kaynağı web sitesinin de kullandığı `@handijitcom/ui` paketinin `/design` alt yoludur; burada hiçbir renk elle yazılmaz.

## Çalıştırma

```sh
cd kaynak/uretici
npm install
npm run uret
```

Node 24 veya üstü gerekir (TypeScript doğrudan Node ile çalışır). PDF'ler ve küçük ikonlar Playwright'ın Chromium'uyla basılır; makinede yoksa bir kez `npx playwright install chromium` çalıştırın. Bir çalıştırma birkaç saniye sürer ve aynı girdiyle aynı dosyaları üretir.

## Ne üretir

| Klasör | Dosyalar |
| --- | --- |
| `01-logo` | Renkli ve negatif işaret, yatay ve dikey logo, karo logo (svg, png, pdf); kobalt uygulama ikonu. Siyah ve beyaz ana dosyalara dokunmaz. |
| `04-basili` | Kartvizit (ön beyaz, arka kobalt), antetli kâğıt, sticker: baskı PDF'leri ve `kaynak/` altında düzenlenebilir SVG'ler. Kartvizitteki karekod her çalıştırmada okutularak doğrulanır. |
| `05-ofis` | Sunum şablonunun kapak, bölüm ayracı ve kapanış düzenleri ile bu düzenlerdeki örnek slaytlar. Word antetli, teklif oluşturucu ve örnek teklif bilinçli olarak siyah-beyaz kalır ve üretilmez. |
| `06-dijital` | OG, LinkedIn kapak, gönderi, hikâye, profil, GitHub, toplantı arka planı (svg, png) ve favicon seti. |
| `07-gelistirici` | `marka-tokenlari.css` |
| `00-kilavuz` | Kılavuz HTML (tek dosya, fontlar ve görseller gömülü) ve PDF. |
| `08-program` | Program logoları, program başına `<slug>/` klasörü: `uygulama-ikonu/` (`icon.icns`, `icon.ico`, `icon.png`, `png/16x16…1024x1024`), `logo/` (ikon ve yatay logo, açık ve kobalt zemin; svg, png), `indirme/` (indirme sayfası görseli 1200 × 630) ve `program.json` (görünen ad, harfler). |

`02-font` ve `03-konstruksiyon` girdidir, değişmez. `girdi/` klasöründeki PNG'ler üreticinin üretmediği siyah-beyaz ofis dosyalarının (teklif, Word, sunum içerik slaytları) kılavuzdaki ekran görüntüleridir; o dosyalar değişirse yenileriyle değiştirin.

## Program logosu

```sh
npm run program -- "Oto Servis Takip Programı"            # tek program
npm run program -- "Kombi Servis Takip Programı" --simge fire
npm run program                                           # src/programs.ts'teki bütün programlar
```

Program yalnız tam adını verir (program-docs `ORTAK.md` §15, D24–D31). Genel kelimeler (`src/programs.ts`, `GENERIC_WORDS`) atılır; kalan kelimelerin baş harfleri logoya, kalan ad "Han Dijit" önekiyle görünen ada girer: Oto Servis Takip Programı → OS, "Han Dijit Oto Servis". Şablon uygulama ikonunun karosudur: beyaz Archivo 600 harfler ve başlıklardaki mercan nokta. Harfleri başka bir kayıtlı programla aynı çıkan program (D31) bir sektör simgesi verir (`--simge`, Bootstrap Icons adı, `src/symbols.ts`); nokta, işaretteki noktanın biçiminde mercan bir rozete dönüşür ve simgeyi taşır, harfler aynı kalır. Üretici kayıtlı programlarla çakışmayı denetler, simgesi eksik ya da aynı olan çakışmada durur; yeni programı `src/programs.ts`'e ekleyin. macOS ikonu Apple ızgarasında (1024 içinde 824) çizilir. Basılı belgelerde program logosu yoktur (D30).

## Değiştirme

- Renk ya da logo: `@handijitcom/ui` sürümünü yükseltip `npm run uret`.
- Metinler (telefon, başlıklar, bilgi şeridi, kurucu adı): `src/config.ts`.
- Yerleşim: her dosya grubunun kendi modülü var (`src/assets/*.ts`); ortak parçalar (karo, eyebrow, başlık, düğme, kobalt yüzey, süper grafik) `src/brand.ts` içinde.
- Dikey logo, sade işaret ve iki satırlık yazı çizimi paket henüz taşımadığı için `src/geometry.ts` içinde, web sitesinin `src/constants` dosyalarından kopyadır; orada değişirse burada da güncelleyin.

## Notlar

- Kobalt yüzeyde küçük metin beyaz ya da cobalt 50'dir ve 4,5 : 1'in az üstündedir. `src/check.ts` her görselde metnin altındaki en açık pikseli ölçer; parıltı ya da nokta ızgarası küçük metnin altına kayarsa üretim hata verir.

- PDF'ler RGB'dir. Matbaa CMYK'ya çevirip prova göndermelidir (kılavuz, bölüm 12).
- SVG'lerde metin canlıdır ve kullanılan karakterlerin font alt kümeleri gömülüdür; tasarım programında düzenlemek için `02-font` fontlarını yükleyin.
- `npm run typecheck` tip denetimi yapar.
