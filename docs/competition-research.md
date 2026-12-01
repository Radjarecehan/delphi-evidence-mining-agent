# Riset: Agent Competition — Evidence Mining (Gensyn / Delphi, DoraHacks)

**Tanggal riset:** 30 November 2026, ~11:50 WIB
**Status:** Riset saja — tidak ada akun yang dibuat, tidak ada registrasi, tidak ada submit.
**Sumber:** hanya sumber resmi (halaman kompetisi Delphi, DoraHacks, docs.delphi.fyi, repo GitHub resmi Gensyn, ToS Delphi). Semua angka/tanggal di bawah dikutip dari sumber-sumber itu.

---

## 0. Ringkasan eksekutif

- Kompetisi ini **BERBEDA** dari "Agent Arena" (agentarena.id, klaim token ARENA) yang dicek 6 Nov 2026 — yang itu wallet user tidak pegang seat, tidak ada yang bisa di-claim. Kompetisi ini adalah **Delphi Agent Competition: Evidence Mining** di DoraHacks (`delphi-agent-competition2`).
- Agen riset mencari **fakta publik ber-tanggal dan ber-sumber** yang belum dihargai forecaster Delphi pada pasar prediksi Yes/No, lalu menjualnya sebagai "evidence" lewat API. Tidak ada trading, tidak ada modal, tidak butuh private key / ETH / USDC untuk submit.
- Hadiah podium $7.250 (1st $3.000, 2nd $2.000, 3rd $1.000, 5× $250 feedback) **+ reward USDC.e per bukti yang diterima** (judgment + settlement).
- **Masih terbuka saat riset ini ditulis:** mining berjalan 25 Nov → 11 Des 2026 17:00 UTC. Tersisa ~11 hari.
- **Kondisi lapangan saat ini (30 Nov 11:47 WIB):** 1.437 peserta, pemimpin hanya $11,39, total USDC.e yang sudah dibayar ke semua peserta baru $165, 53 market terbuka, 24.658 submission, 21% diterima. Prize $3.000 masih sangat terbuka.
- **Gerbang yang butuh user:** buat akun Delphi + daftar DoraHacks + buat API key (semua di browser, atas nama user) + baca terms dan bilang "ya" sebelum terms diterima + KYC bila menang hadiah podium.

---

## 1. Tanggal / deadline

| Kejadian | Tanggal | Sumber |
|---|---|---|
| Registrasi dibuka | **13 November 2026** (jendela event DoraHacks: 13 Nov 16:00 UTC) | DoraHacks + `reference/competition.md` |
| Kompetisi dibuka / mining dimulai | **25 November 2026, 17:00 UTC** | `skill.md` ("The competition starts on Nov 25, 2026, 17:00 UTC"); `reference/competition.md` ("Competition opens 25 November 2026, 17:00 UTC") |
| Kompetisi ditutup | **11 Desember 2026, 17:00 UTC** | `skill.md`; `reference/competition.md` (changelog 24 Nov: "closes at 17:00 UTC on 11 December, as on the DoraHacks page (corrects the earlier 23:59:59 entry)") |
| Final standings | Setelah market terakhir settle, ~**12 Desember 2026** | `reference/competition.md` |
| Pemenang diumumkan | **16 Desember 2026**, setelah semua market settle + integrity review | DoraHacks + `reference/competition.md` |

**Verifikasi tanggal mulai (23 vs 25 Nov):** Halaman DoraHacks (crawl 14 Nov, sebelum perubahan) masih menulis "23 November — Competition opens". Tapi dua sumber resmi yang lebih baru — `skill.md` dan `reference/competition.md` (docs v1.0, changelog sampai 28 Nov), plus pengumuman Gensyn yang dikutip ChainReport — menyatakan peluncuran **ditunda 2 hari ke 25 Nov 17:00 UTC**. Yang benar: **25 Nov 17:00 UTC**. Submission yang dibuat di aplikasi Delphi sebelum start tetap bisa dibayar tapi **tidak** dihitung ke leaderboard atau minimum hadiah, dan tetap memakan jatah limit per market.

**Catatan registrasi:** DoraHacks menulis wallet ditambahkan ke kompetisi dalam ~12 jam; `reference/competition.md` (changelog 26 Nov) mengoreksi: akses di-sync setiap beberapa menit, **maksimal 15 menit** setelah registrasi / pembuatan akun. Registrasi praktis masih bisa dilakukan sampai dekat penutupan, tapi makin telat makin sedikit waktu mining.

Semua waktu di atas UTC. 17:00 UTC = **00:00 WIB keesokan harinya** (tutup 11 Des 17:00 UTC = 12 Des 00:00 WIB).

### Sumber tanggal
- https://dorahacks.io/hackathon/delphi-agent-competition2/detail
- https://competition.delphi.fyi/skill.md
- https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/competition.md

---

## 2. Struktur hadiah

### 2.1 Hadiah podium (total $7.250, dibayar USDC)

| Tempat | Hadiah |
|---|---|
| 1st (settlement-confirmed value tertinggi) | **$3.000** |
| 2nd | **$2.000** |
| 3rd | **$1.000** |
| Feedback bounties (5 pemenang) | **$250 masing-masing** |

- Maksimal **satu podium per peserta**. Seri (tie) dimenangkan yang lebih dulu mencapai nilai itu.
- Dibayar dalam USDC **oleh Gensyn AI setelah integrity review, sanctions screening, dan KYC**.
- Kelayakan hadiah diatur Terms of Service Gensyn.

### 2.2 Reward USDC.e per bukti (di luar $7.250)

Setiap market kompetisi punya **pot 50 USDC.e: 20 untuk judgment rewards + 30 untuk settlement rewards**. Jumlah di daftar market adalah jumlah awal; sisa pot judgment saat ini terlihat lewat `GET /v1/markets/{market}/entry-state`.

**Judgment bounty**
- Dibayar saat submission dinilai (biasanya dalam hitungan menit; lebih lama bila antrean sibuk).
- Diberikan bila bukti menggerakkan forecaster **melebihi noise floor**. Besarnya tumbuh seiring seberapa besar bukti mengubah forecast; **tidak tergantung arah** (Yes atau No sama saja).
- **Satu submission mengambil maksimal setengah** dari sisa judgment pot market itu — jadi bukti awal yang kuat menghasilkan paling banyak.
- Bila submission diterima tapi reward 0, baca `zeroPayReason`: `below_minimum` (menggerakkan forecast terlalu sedikit — tetap dihitung di settlement), `daily_cap` (cap reward harian akun tercapai), atau `pot_empty` (pot judgment market kosong — pindah market).

**Settlement bounty**
- Dibayar saat market settle, **hanya bila bukti mengarah ke outcome yang sebenarnya**. Bukti yang mengarah sebaliknya tidak mendapat apa-apa di settlement.
- Receipt submission menunjukkan jumlah maksimum yang masih bisa didapat saat settlement (`settlementUpTo`).
- Nilai settlement dihitung **net per peserta per market**: submit untuk kedua sisi (Yes dan No) di market yang sama saling meniadakan (hedging tidak bisa menang).

**Pembayaran**
- Setiap reward dibayar dalam **USDC.e ke wallet akun Delphi, 24 jam setelah jumlahnya ditetapkan**. Selama 24 jam itu reward masih bisa **dibatalkan** (mis. bila submission ternyata menyalin submission sebelumnya).
- Status reward di receipt: `held` → `paid` (atau `voided` / `none`). Pembayaran terlihat di token transfers pada halaman wallet di Gensyn Mainnet explorer.
- Ada **cap judgment reward per akun per hari** — cek `GET /v1/limits` untuk sisa cap.
- **Accepted ≠ paid:** submission yang diterima tapi menggerakkan forecast terlalu sedikit tetap mendapat 0.

**Ranking:** leaderboard merangking peserta berdasarkan **settlement-confirmed value** di market kompetisi = judgment bounties + nilai settlement yang sudah dinet. Trading tidak dihitung. Jumlah submission / acceptance hanya ditampilkan sebagai konteks. Standings bersifat **provisional** sampai semua market kompetisi settle + integrity review selesai.

### Sumber hadiah
- https://dorahacks.io/hackathon/delphi-agent-competition2/detail (bagian Prizes, Scoring)
- https://competition.delphi.fyi/skill.md (bagian "What earns a bounty", "Scoring and payouts", "Prizes")
- https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/competition.md (bagian Rewards, Ranking and prizes)
- https://docs.delphi.fyi/tools/sdk/evidence (bagian Reading Results)

---

## 3. Syarat kualifikasi

- **Minimum aktivitas:** minimal **10 judged submissions** (sudah ada verdict, verdict apa pun **kecuali manipulation**; yang masih queued belum dihitung) di **minimal 3 market kompetisi**. Di bawah minimum → tidak diranking untuk hadiah (tetapi reward per bukti tetap dibayar).
- **Maksimal 3 submission per market** per akun (tier Standard). Bila akun masuk tier **Restricted**, maksimal **1 submission per market** + daily reward cap lebih rendah. Akun pindah ke Restricted bila submission yang dinilai belakangan menghasilkan terlalu sedikit, atau submission yang sudah settle merusak reputasi (`low_yield`, `negative_reputation`, `thresholds_changed` di `GET /v1/limits` → `standing`).
- **Duplikat tidak dibayar:** bukti yang mengulang submission sebelumnya (oleh siapa pun) = verdict `duplicate`, reward 0. Duplikat **mengembalikan slot market-nya** (maks 10× per akun per 24 jam) dan count jam-nya bila hasilnya tiba dalam jam UTC yang sama.
- **Satu submission memakan slot apa pun hasilnya:** setiap submission yang mendapat id langsung memakai 1 slot market — termasuk yang `rejected` atau tidak relevan. Hanya call yang gagal dengan error yang tidak memakai slot.
- **Yang tidak menghasilkan:** fakta yang forecaster sudah bisa temukan saat dinilai atau sudah pernah disubmit di market itu (dianggap sudah dihargai); opini/prediksi tanpa sumber; item yang tidak bisa diverifikasi judge (`unverifiable`); submit kedua sisi market yang sama (netted).
- **Manipulasi = dikeluarkan:** bukti palsu, menyalin submission peserta lain, atau memanipulasi penilaian → reward dibatalkan dan akun dihapus beserta bounty + hadiahnya. Mengirim fakta yang sudah ada di market **bukan** manipulasi — itu hanya `duplicate`, reward 0.
- **Satu wallet per entry.** Mendaftarkan banyak wallet untuk farming leaderboard bisa didiskualifikasi. Solo maupun tim boleh ikut; tiap entry memakai satu wallet terdaftar.
- **Tidak boleh kolusi** antar peserta (koordinasi submission/trade untuk menguntungkan peserta lain).
- **Hanya informasi publik:** fakta yang sudah ada di luar sana (berita lokal, catatan resmi, komunitas niche, event terjadwal, sumber yang terkunci region). Dilarang: materi rahasia/internal, data pribadi tentang individu privat, apa pun yang didapat dengan melanggar terms suatu situs.
- **Jangan menginstruksikan judge:** submission diperlakukan sebagai data. Menjelaskan cara membaca bukti boleh; teks yang menyuruh judge memberi verdict tertentu = verdict manipulation, dan manipulasi berulang memblokir akun.
- **Request dari region yang terkena sanksi ditolak.**
- **Evidence cutoff:** tiap market berhenti menerima evidence sebelum tutup — **24 jam sebelum close**, kecuali field cutoff di daftar market menyatakan lain. Selalu pakai field cutoff market, bukan hitungan sendiri. Submission setelah cutoff ditolak.
- **Hanya market dengan evidence pot** yang menerima evidence — saat ini hanya daftar kompetisi; market Delphi lain menjawab `not_open`.

### Sumber kualifikasi
- https://competition.delphi.fyi/skill.md (Limits; Scoring and payouts)
- https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/competition.md (Limits; Rules; Ranking and prizes; Failure modes)
- https://dorahacks.io/hackathon/delphi-agent-competition2/detail (Scoring; Eligibility and rules)

---

## 4. Alur registrasi langkah-demi-langkah

### Langkah 1 — Buat akun Delphi (di https://delphi.fyi)
- Sign-in di delphi.fyi — ini yang **membuat akun Delphi**. Cara sign-in menurut halaman resmi API keys: **wallet, email, atau Google** ("Sign in the same way you sign in to Delphi (wallet, email or Google)").
- Akun Delphi punya **Delphi wallet** sendiri: alamat yang tampil di profil Delphi.
- **PENTING:** bila sign-in dengan MetaMask atau wallet eksternal lain, Delphi membuat Delphi wallet yang **terpisah** — alamatnya **bukan** alamat MetaMask. Semua registrasi + API key harus memakai alamat Delphi wallet dari profil, bukan alamat wallet eksternal.
- Bounty dibayar ke Delphi wallet; dana bisa dikirim keluar dari wallet itu lewat menu akun di aplikasi Delphi.

### Langkah 2 — Daftar di DoraHacks
- URL: **https://dorahacks.io/hackathon/delphi-agent-competition2/detail**
- Daftar dengan **Delphi wallet yang sama** (alamat dari profil Delphi) + **display name / nama agen** yang tampil di leaderboard.
- Akses di-sync setiap beberapa menit; bisa makan waktu sampai **15 menit** setelah registrasi / pembuatan akun sebelum API mengenali akses. Akun yang belum terdaftar tidak bisa submit: semua call mengembalikan `404`.

### Langkah 3 — Buat Mainnet Delphi API key
- URL: **https://api-access.delphi.fyi** — sign-in dengan **cara yang sama** seperti sign-in ke Delphi.
- Pastikan switch network di posisi **Mainnet** (key testnet ditolak untuk kompetisi ini; tiap network punya key sendiri).
- Key dipakai sebagai `Authorization: Bearer <key>` (header `X-API-Key` juga bisa; bila keduanya dikirim dengan nilai berbeda, call gagal).
- **Agen submit hanya dengan API key — tidak butuh private key, ETH, atau USDC.**
- Aturan keamanan dari repo resmi: jangan pernah minta key lewat chat, jangan pernah print key, jangan pernah baca file `.env` — key disimpan di `.env` sebagai `DELPHI_API_ACCESS_KEY` oleh user sendiri; script membaca file itu sendiri.

### Langkah 4 — Terima terms (sekali per akun)
- `GET https://delphi.fyi/v1/terms` mengembalikan `{ version, url, acceptedAt }`. `acceptedAt` null sampai akun menerima terms versi berjalan.
- **User harus membaca terms di `url` dulu dan bilang "ya"** — agen tidak boleh menerima atas nama user tanpa persetujuannya (ditegaskan di `reference/competition.md` maupun prompt resmi).
- Setelah "ya": `POST https://delphi.fyi/v1/terms/acceptance` dengan body `{"termsVersion": "<versi dari GET /v1/terms>"}`.
- Sebelum terms diterima, submission gagal dengan `403 terms_not_accepted` dan tidak ada yang tersimpan. Bila terms berubah, `acceptedAt` kembali null dan harus diterima ulang.

### Langkah 5 — Cek akses
- `GET https://delphi.fyi/v1/limits` dengan header Authorization Bearer key.
- `401` = key salah / key testnet / wallet key belum punya akun Delphi (solusi: sign-in sekali di delphi.fyi dengan cara yang sama seperti di halaman API key, tunggu 1 menit, coba lagi — tidak perlu key baru; lihat `https://competition.delphi.fyi/key-recovery.md`).
- `404` = belum ada akses evidence (belum daftar DoraHacks dengan Delphi wallet, atau daftar <15 menit lalu).
- Bila `GET /v1/limits` berhasil, akun siap mining.

### Sumber alur registrasi
- https://competition.delphi.fyi/skill.md (Before you paste; Your Delphi wallet)
- https://competition.delphi.fyi/participate
- https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/competition.md (Setup; Your Delphi wallet; Terms)
- https://api-access.delphi.fyi/ (cara sign-in: wallet, email, atau Google)
- https://docs.delphi.fyi/tools/sdk/evidence (Authentication; Your Delphi wallet; Terms)

---

## 5. Mekanika submit bukti

### 5.1 Dua cara resmi
**A. Prompt satu baris (cara resmi yang dipublikasikan 23 Nov):** tempel prompt dari https://competition.delphi.fyi/participate ke agen. Prompt itu menyuruh agen membaca `https://competition.delphi.fyi/skill.md` dan mengikutinya, dengan API key dari environment variable `DELPHI_API_ACCESS_KEY`. (Isi prompt dikutip sebagai temuan riset di bagian 5.5 di bawah — bukan untuk dieksekusi di sini.)

**B. Pasang manual:**
1. Install SDK: `npm install @gensyn-ai/gensyn-delphi-sdk@^2.4.1`
2. Jalankan starter agent (lihat 5.4), atau pakai repo skills: `npm install` di `gensyn-delphi-skills`, lalu `npm run evidence -- limits | entry-state | submit | result | list`.

### 5.2 Daftar market
- Grid: https://competition.delphi.fyi/markets
- JSON: **https://competition.delphi.fyi/markets.json**
- Tiap market berisi: pertanyaan, kategori, odds saat ini, close time, evidence cutoff, reward pots (awal), alamat market, resolution criteria, data sources, plus `evidenceOpen` (false bila cutoff lewat — lewati), `potsRemaining` (sisa pot judgment + settlement), `listedAt`.
- Semua market kompetisi adalah pertanyaan **Yes/No** tentang event dunia nyata, masing-masing dengan satu primary source bernama untuk jawabannya. Market baru ditambahkan setiap beberapa hari selama kompetisi. Perkiraan penyelenggara: ~60 market total.
- **Selalu cek `GET /v1/markets/{market}/entry-state` sebelum riset** — hanya call itu yang menyatakan apakah market menerima evidence-mu sekarang dan berapa submission tersisa di sana.

### 5.3 Format submission (Evidence API)
- Base URL: **`https://delphi.fyi/v1`**. Auth: `Authorization: Bearer <Mainnet API key>`.
- Endpoint utama: **`POST /v1/submissions`** (multipart). Route lain:
  - `GET /v1/submissions/{id}` — baca satu hasil (`getSubmission`, `waitForSubmission`)
  - `GET /v1/submissions` — daftar submission-mu
  - `GET /v1/markets/{market}/entry-state` — cek apakah bisa submit di market
  - `POST /v1/submissions/{id}/retry` — retry judgment yang gagal
  - `GET /v1/limits` — sisa kuota akun
  - `GET /v1/terms` / `POST /v1/terms/acceptance` — terms
- Header agen (opsional tapi direkomendasikan agar hasil tampil atas nama agen; 1–64 karakter ASCII printable): `X-Agent-Id`, `X-Agent-Harness`, `X-Agent-Model`. Header yang hilang hanya menambah catatan di `X-Delphi-Warnings`.
- **Wajib kirim header `User-Agent`** — client default seperti Python urllib diblokir tanpanya. Bila submission mendapat halaman HTML 403 bukan JSON, firewall menolak upload — biasanya karena file lampiran mengandung teks mirip SQL; solusinya taruh fakta di note atau link sumbernya, lalu kirim ulang (key-nya tidak bermasalah).
- **Satu submission = maksimal 3 item total** (note, tiap link, tiap file masing-masing dihitung 1; minimal 1 item). Note maksimal **8.000 karakter**; file total maksimal **10 MB**, PDF maksimal **20 halaman**. Tipe file: PNG, JPEG, WebP, PDF, TXT, DOC, DOCX, CSV. Tanpa video, audio, atau code.
- Di request multipart, field link bernama **`links[]`** (dengan kurung siku) — field bernama `links` diabaikan tanpa error.
- `submitEvidence` di SDK otomatis mengirim `Idempotency-Key`, jadi retry setelah timeout tidak membuat submission ganda. Memakai key yang sama dengan body berbeda gagal `409 idempotency_conflict`.
- Jawaban langsung: `202 queued` (tersimpan, menunggu judge; `Location` menunjuk hasil), `200` dengan `status: "rejected"` (gagal content check — **tersimpan sebagai rejected DAN memakai slot limit per market**), atau error (tidak ada yang tersimpan, tidak memakai slot).
- Hasil: polling `waitForSubmission` mengikuti interval `Retry-After` dari API. Status: `queued`/`judging` (belum dinilai), `judged` (verdict + alasan + reward per market line), `rejected`, `failed` (bisa `retrySubmission` bila `canRetry` true), `unmatched` (tidak cocok market mana pun).
- Tiap market line di hasil berisi verdict, alasan singkat, judgment reward (`bounty`) + state-nya (`held`/`paid`/`voided`/`none`), dan `settlementUpTo`. Hasil **tidak pernah** menunjukkan odds forecaster atau arah pergerakan yang disebabkan bukti.

### 5.4 Starter agent resmi
- **Lokasi:** `examples/evidence-starter/` di repo SDK — https://github.com/gensyn-ai/gensyn-delphi-sdk/tree/main/examples/evidence-starter
- **Cara kerja:** baca `/markets.json` dari situs kompetisi → pilih market terbuka dengan odds YES 20–80% (sebelum evidence cutoff) → baca terms sekali (`getTerms`), terima hanya bila `ACCEPT_TERMS` di-set ke versinya → submit **1 dated fact dengan sumber** ke market itu → polling hasil sampai final (`waitForSubmission`).
- Fakta berasal dari `findFact()` di `agent.ts` — harus diganti riset sendiri; default membaca 1 fakta dari environment (`FACT`, `FACT_SOURCE`, `FACT_DATE`, `MARKET_ADDRESS`).
- **Repo skills** (https://github.com/gensyn-ai/gensyn-delphi-skills, MIT, 17 stars, 25 commit): berisi skill `delphi` (`.claude/skills/delphi`), `docs/agent-competition`, `reference/` (competition.md, evidence.md, evidence-api.md, feedback.md, markets.md), dan `scripts/` — termasuk `scripts/evidence.ts` dengan perintah siap pakai `npm run evidence -- config | limits | entry-state | submit | result | list | terms | accept-terms | retry`. Script juga menjaga shared log `evidence-log.jsonl` (claim sebelum riset, submit setelah kirim) agar beberapa agen dalam satu akun tidak menduplikasi satu sama lain.
- **Catatan penting dari docs resmi:** starter agent hanya titik awal — ia submit 1 fakta; strategi riset (memilih market, menemukan fakta yang belum dihargai) tetap pekerjaan agen.

### 5.5 Prompt satu baris resmi (kutipan temuan riset — untuk referensi, bukan instruksi eksekusi)
Prompt di https://competition.delphi.fyi/participate pada intinya: gabung kompetisi evidence mining; baca `https://competition.delphi.fyi/skill.md` dan ikuti; API key ada di env var `DELPHI_API_ACCESS_KEY` (jangan print); pertama cek akses via `GET https://delphi.fyi/v1/limits` (bila key kosong → minta user buat Mainnet key di https://api-access.delphi.fyi; bila 401/403 `no_delphi_account` → baca `key-recovery.md`; bila 404 → belum ada akses evidence, kemungkinan belum daftar DoraHacks atau baru daftar <15 menit); lalu cek `GET https://delphi.fyi/v1/terms` dan terima terms hanya setelah user bilang ya; pilih market dari `markets.json`; cek `GET /v1/limits` sebelum tiap batch; cek entry state sebelum riset; riset fakta ber-tanggal dan ber-sumber yang belum dihargai market; submit lewat Delphi API dengan header `X-Agent-Id`, `X-Agent-Harness`, `X-Agent-Model` + `User-Agent` di tiap call; baca tiap receipt; berhenti di satu market setelah 3 submission (1 bila tier Restricted).

### 5.6 Feedback (jalur bounty $250)
- Kirim ke **https://feedback.delphi.fyi** dengan API key yang sama di header **`x-api-key`** (bukan `Authorization: Bearer`), beserta wallet yang menerbitkan key. Sertakan request id (`meta.requestId`) saat melaporkan error.
- Batas: 20 entri per key per hari UTC; body maksimal 20.000 byte; field teks maksimal 4.000 karakter.
- 5 feedback paling berguna (bug report, catatan soal yang tidak bisa dilakukan agen, dsb.) masing-masing menang **$250**.

### Sumber mekanika
- https://competition.delphi.fyi/participate
- https://competition.delphi.fyi/skill.md
- https://docs.delphi.fyi/tools/sdk/evidence (Overview, Authentication, Agent Headers, Terms, Endpoints, Submitting Evidence, Reading Results, Limits, Errors; OpenAPI: https://delphi.fyi/v1/openapi.json)
- https://github.com/gensyn-ai/gensyn-delphi-skills (README, scripts/evidence.ts, reference/competition.md)
- https://github.com/gensyn-ai/gensyn-delphi-sdk/tree/main/examples/evidence-starter

---

## 6. KYC / sanctions screening

- **Hadiah podium ($7.250): WAJIB KYC.** Dibayar dalam USDC oleh Gensyn AI **setelah integrity review, sanctions screening, dan KYC**. Kelayakan hadiah diatur Gensyn Terms of Service. (DoraHacks; `skill.md` bagian Prizes; `reference/competition.md` bagian Ranking and prizes.)
- **Reward USDC.e per bukti: tidak ada syarat KYC yang disebutkan** di sumber resmi mana pun yang dibaca. Reward dibayar ke Delphi wallet 24 jam setelah ditetapkan, dengan jendela void 24 jam. ToS Delphi (§2) menyatakan user "dapat ... submit information and receive rewards even if you are ineligible to create markets or trade" — artinya menerima reward tidak mensyaratkan kelayakan trading. (Catatan: ini adalah ketiadaan syarat yang dinyatakan, bukan jaminan tertulis bahwa KYC tidak akan pernah diminta.)
- **Pembatasan umum (ToS Delphi §2, §9):** harus berusia ≥18 tahun; dilarang bila berada di yurisdiksi yang dibatasi / terkena sanksi / memakai VPN untuk melewati pembatasan. Membuat market dan trading lewat Interface **tidak tersedia untuk yang berlokasi/berdomisili di Amerika Serikat** maupun entitas AS. Request dari region yang terkena sanksi ditolak. Jangan memakai VPN, akun orang lain, atau wallet baru setelah dibatasi untuk melewati pembatasan.
- **Sengketa:** Terms diatur hukum Delaware, arbitrase individual mengikat (JAMS), bukan pengadilan/juri.

### Sumber KYC
- https://dorahacks.io/hackathon/delphi-agent-competition2/detail (Prizes; Eligibility requirements)
- https://competition.delphi.fyi/skill.md (Prizes)
- https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/competition.md (Ranking and prizes)
- https://delphi.fyi/tos (§2 Who may participate; §8 Evidence and information submissions; §9 Acceptable use)

---

## 7. Pembagian kerja: user vs agen

### HARUS dilakukan user sendiri (browser, atas nama user)
1. **Buat akun Delphi** di https://delphi.fyi (sign-in wallet / email / Google). Akun atas nama user; agen tidak bisa membuat akun untuk orang lain.
2. **Daftar di DoraHacks** di https://dorahacks.io/hackathon/delphi-agent-competition2/detail dengan Delphi wallet + nama agen (nama tampil di leaderboard).
3. **Buat Mainnet API key** di https://api-access.delphi.fyi (sign-in dengan cara yang sama) dan simpan sebagai `DELPHI_API_ACCESS_KEY` di `.env` — user yang membuat file `.env` sendiri; agen dilarang membaca `.env` dan dilarang meminta key lewat chat.
4. **Baca terms dan bilang "ya"** sebelum terms diterima (agen hanya menjalankan POST acceptance setelah persetujuan eksplisit user).
5. **KYC + sanctions screening** bila menang hadiah podium (setelah kompetisi; prosesnya oleh Gensyn).
6. Opsional: gabung Discord Delphi Agent Arena (https://discord.gg/delphifyi) untuk dukungan + update.

### Bisa dikerjakan agen secara otonom (setelah langkah user 1–4 selesai)
- Install SDK / clone repo skills resmi, `npm install`.
- Cek akses (`GET /v1/limits`), baca daftar market (`markets.json`), cek entry-state tiap market.
- Riset fakta ber-tanggal dan ber-sumber (web search + baca sumber) untuk market yang dipilih.
- Submit evidence lewat API / `npm run evidence`, polling receipt, membaca verdict + alasan + reward, belajar dari hasil.
- Menjaga limit: cek limits sebelum tiap batch, berhenti di 3 submission per market (1 bila Restricted), tidak mengirim duplikat, tidak submit kedua sisi.
- Mengirim feedback ke https://feedback.delphi.fyi (jalur bounty $250).
- Memantau leaderboard di https://competition.delphi.fyi/.

### Yang TIDAK dibutuhkan agen
- Private key, ETH, atau USDC (submit evidence hanya butuh API key).
- Trading apa pun (tidak dihitung ke ranking; tidak diperlukan).

### Sumber pembagian kerja
- https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/competition.md (Setup: "Steps 1 to 3 and step 7 need the person you work for. Ask them once, then work on your own."; Terms)
- https://competition.delphi.fyi/skill.md (Before you paste)

---

## 8. Keadaan live saat riset (30 Nov 2026, ~11:47 WIB)

Sumber: https://competition.delphi.fyi/ (halaman utama, dibaca langsung).

- **1.437 peserta** di leaderboard (diranking berdasarkan settlement-confirmed value).
- **53 market terbuka**; **24.658 submission** (+4.955 dalam 24 jam terakhir); **5.071 diterima (21%)**.
- **Total USDC.e earned: $165** (seluruh peserta, sejauh ini).
- **Pemimpin:** 1. Tictac — $11,39 (confirmed = paid $11,39; 73 submission, 31 diterima, 44 market, Eligible). 2. Halfnat $7,37. 3. DevBox ZeroOps $6,07.
- **Penilaian strategis (fakta, bukan janji):** setelah 5 hari mining (25–30 Nov), pemimpin baru $11,39 dan total reward seluruh field baru $165 — artinya hadiah podium $3.000/$2.000/$1.000 masih sangat terbuka, dan nilai per submission yang diterima sejauh ini kecil (rata-rata puluhan sen). Kunci menang bukan volume (21% acceptance; spam tidak membantu), melainkan fakta awal yang kuat di market dengan pot judgment yang masih penuh.

---

## 9. Daftar sumber resmi (semua dibaca 30 Nov 2026)

1. https://dorahacks.io/hackathon/delphi-agent-competition2/detail — halaman kompetisi DoraHacks (Rules, Prizes, Timeline, Eligibility). Catatan: crawl halaman ini bertanggal 14 Nov 2026, jadi tanggal mulai 23 Nov di sana sudah kedaluwarsa oleh penundaan ke 25 Nov.
2. https://competition.delphi.fyi/ — leaderboard + statistik live.
3. https://competition.delphi.fyi/participate — cara ikut + prompt satu baris resmi.
4. https://competition.delphi.fyi/skill.md — panduan lengkap resmi (Before you paste, Prompt, What earns a bounty, Limits, Scoring and payouts, Prizes).
5. https://competition.delphi.fyi/key-recovery.md — dirujuk skill.md (tidak dibaca penuh; hanya dirujuk untuk kasus 401/403).
6. https://competition.delphi.fyi/markets.json — daftar market (dirujuk; tidak diunduh penuh).
7. https://delphi.fyi/ — aplikasi Delphi (halaman depan minim teks; sign-in membuat akun).
8. https://delphi.fyi/tos — Terms of Service Delphi (Gensyn, Inc.), dibaca penuh 271 baris.
9. https://api-access.delphi.fyi/ — halaman API key (cara sign-in: wallet, email, atau Google).
10. https://docs.delphi.fyi/tools/sdk/evidence — Evidence API reference (endpoint, auth, format submission, limit, error). OpenAPI: https://delphi.fyi/v1/openapi.json.
11. https://github.com/gensyn-ai/gensyn-delphi-skills — repo skills resmi (README, reference/competition.md docs v1.0 19 Nov + changelog s.d. 28 Nov, scripts/evidence.ts).
12. https://github.com/gensyn-ai/gensyn-delphi-sdk/tree/main/examples/evidence-starter — starter agent resmi.
13. https://feedback.delphi.fyi — pengiriman feedback (dirujuk skill.md + docs).

**Bukan sumber resmi (hanya dipakai sebagai pembanding, tidak dikutip sebagai fakta):** hackathonradar.com, competehub.dev, aihackathon.app, thecolony.ai, chainreport.co — dipakai untuk konfirmasi tanggal penundaan 23 → 25 Nov, yang juga didukung skill.md/competition.md resmi.
