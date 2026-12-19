# Indeks diagram

Gambar disimpan dalam PNG dan SVG. SVG tetap tajam saat diperbesar. Versi yang dapat disunting ada di Lucidchart (tautan lihat).

## Dari UTS
| Berkas | Isi |
| --- | --- |
| `BPMN_AsIs.png`, `BPMN_ToBe.png` | Proses bisnis kondisi sekarang dan usulan |
| `UserPersona.png` | Persona pengguna |
| `UML_UseCase.png`, `UML_Activity.png`, `UML_Class.png` | Use Case, Activity, dan Class Diagram domain |

## Setelah UTS
| Berkas | Isi | Sumber |
| --- | --- | --- |
| `C4_1_System_Context.png/.svg` | C4 level 1: System Context | Digambar dari `Dokumen/C4.dsl`; versi Lucid: [buka](https://lucid.app/lucidchart/ef782ac7-8ed6-4115-8610-02d5248dc813/view) |
| `C4_2_Container.png/.svg` | C4 level 2: Container | idem |
| `C4_3_Component_Backend.png/.svg` | C4 level 3: Component (Backend); relasi Baca/tulis ke Repositori Data tidak digambar agar terbaca | idem |
| `C4_3_Component_Backend_Lengkap.png/.svg` | Versi lengkap dengan seluruh relasi | `Dokumen/C4.dsl` |
| `Arsitektur_Event_Driven.png` | Diagram gaya arsitektur Event-Driven | Lucid: [buka](https://lucid.app/lucidchart/c5747873-e5dd-4b8b-9072-ba782d641249/view) |
| `Arsitektur_Pipes_and_Filters.png` | Diagram pola Pipes and Filters (alur deteksi hingga dosing) | idem |
| `ERD_0_Gambaran_Umum.png/.svg` | ERD gambaran umum (26 tabel, relasi saja) | Digambar dari skema `prototipe/prisma/schema.prisma`; Lucid: [buka](https://lucid.app/lucidchart/e12863e9-3639-40c0-b4c0-a6e383a4cdf6/view) |
| `ERD_1` sampai `ERD_5` (`.png/.svg`) | ERD per modul: akses, perangkat, deteksi dan dosing, daya dan notifikasi, tahap lanjut | idem |

## Sequence Diagram dan wireframe (di Lucidchart)
| Diagram | Tautan Lucid | Berkas PNG yang perlu disimpan di folder ini |
| --- | --- | --- |
| UC-01 Memantau kondisi | [buka](https://lucid.app/lucidchart/3a2efd58-65b7-42f1-bf76-df4c667380e6/view) | `Sequence_UC01.png` |
| UC-02 bagian 1: deteksi dan status | [buka](https://lucid.app/lucidchart/ee25a913-f868-4a76-b1f9-a85183d51195/view) | `Sequence_UC02_1_Deteksi.png` |
| UC-02 bagian 2: dosing adaptif | [buka](https://lucid.app/lucidchart/40bc1359-d150-434c-b7c4-19b4a80b7bb7/view) | `Sequence_UC02_2_Dosing.png` |
| UC-03 Listrik padam | [buka](https://lucid.app/lucidchart/fdefaa82-6310-493c-8c93-00ebdde486e9/view) | `Sequence_UC03.png` |
| Wireframe dan wireflow UC-01 (5 halaman) | [buka](https://lucid.app/lucidchart/edbf18ec-8e8a-44a1-b7f0-0c9bfb636084/view) | `Wireframe_W01.png` sampai `Wireframe_W04.png`, `Wireflow_UC01.png` |

Cara menyimpan dari Lucidchart: buka dokumen, File, Download, PNG (pilih halaman), lalu simpan dengan nama di atas.
