<div align="center">

<img src="assets/icon.png" width="110" alt="Icona di Orion">

# Orion

**L'assistente IA che fa tutto.** · *The AI assistant that does it all.*

Risponde, cerca sul web, legge foto e PDF, crea immagini. Gratis, senza account.

[![Scarica per Windows](https://img.shields.io/badge/Scarica_per_Windows-Orion--Setup.exe-8b6cff?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/crisssssss86/orion/releases/latest/download/Orion-Setup.exe)
[![Usa sul telefono](https://img.shields.io/badge/Telefono-orionassistant.xyz/app-c56fd0?style=for-the-badge&logo=android&logoColor=white)](https://orionassistant.xyz/app/)

[![Ultima versione](https://img.shields.io/github/v/release/crisssssss86/orion?label=versione&color=c56fd0)](https://github.com/crisssssss86/orion/releases/latest)
[![Download](https://img.shields.io/github/downloads/crisssssss86/orion/total?label=download&color=ff8a65)](https://github.com/crisssssss86/orion/releases)
![PC, Android, iPhone](https://img.shields.io/badge/PC%20·%20Android%20·%20iPhone-2b2b3a)

[🇮🇹 Italiano](#italiano) · [🇬🇧 English](#english)

<img src="docs/chat.png" width="860" alt="Orion mentre risolve un calcolo passo per passo">

</div>

## Italiano

### Cosa sa fare
| | |
|---|---|
| ✨ **Risponde a tutto** | Spiegazioni semplici, consigli, traduzioni, codice e calcoli passo per passo. |
| 🧠 **Ragiona quando serve** | *Veloce* per le domande semplici, *Profondo* per i problemi difficili, con il ragionamento visibile. |
| 🌐 **Cerca sul web** | Per notizie e fatti recenti cerca online da solo e mostra le fonti. |
| 📄 **Legge foto e PDF** | Fotografa un esercizio o allega i tuoi appunti: li spiega, li riassume e ti interroga. |
| 🎤 **Parla con te** | Gli fai le domande a voce e lui ti risponde a voce (sul telefono). |
| 🎨 **Crea immagini** | Scrivi `/immagine` seguito dalla descrizione. |
| 🔒 **Modalità privata** | Se vuoi, il cervello gira sul tuo dispositivo, anche senza internet. |

### Due modalità
| | **Orion Cloud** (predefinita) | **Modalità privata** |
|---|---|---|
| Dove pensa | Online, con grandi modelli open-source | Sul tuo PC o telefono |
| Intelligenza | Alta | Buona |
| Web, foto, voce, immagini | ✅ | Solo testo (e foto con alcuni modelli) |
| Internet | Serve | Non serve |
| Limiti | Limite giornaliero gratuito | Nessuno |

### Installazione
**PC (Windows 10/11):**
1. Scarica **[Orion-Setup.exe](https://github.com/crisssssss86/orion/releases/latest/download/Orion-Setup.exe)**.
2. Aprilo e premi **Installa**. Funziona subito con Orion Cloud.
3. *(Facoltativo)* Per la modalità privata: menu in alto → **Gestisci modelli** → scarica un modello.

> **Windows dice "Windows ha protetto il PC"?** Clicca **Ulteriori informazioni** → **Esegui comunque**: succede ai programmi nuovi senza firma digitale.

**Telefono (Android e iPhone):** apri **[orionassistant.xyz/app](https://orionassistant.xyz/app/)** e aggiungilo alla schermata Home.

### Requisiti (PC)
| | Orion Cloud | Modalità privata |
|---|---|---|
| Sistema | Windows 10/11, 64 bit | Windows 10/11, 64 bit |
| RAM | 4 GB | 16 GB consigliati |
| Spazio | 1 GB | 8–15 GB |
| Scheda video | Non serve | NVIDIA da 6 GB consigliata |

### Domande frequenti
**È gratis?** Sì, senza abbonamenti né account. Orion Cloud ha un limite giornaliero generoso; la modalità privata non ha limiti.
**Le mie chat sono private?** Le chat sono salvate solo sul tuo dispositivo. Con Orion Cloud i messaggi passano dal server per ottenere la risposta ma non vengono conservati; in modalità privata non lasciano mai il dispositivo. Dettagli: [informativa sulla privacy](https://orionassistant.xyz/privacy/).

---

## English

### What it does
| | |
|---|---|
| ✨ **Answers anything** | Simple explanations, advice, translations, code and step-by-step math. |
| 🧠 **Thinks when it matters** | *Fast* for simple questions, *Deep* for hard problems, with visible reasoning. |
| 🌐 **Searches the web** | For news and recent facts it searches online and shows its sources. |
| 📄 **Reads photos and PDFs** | Snap an exercise or attach your notes: it explains, summarizes and quizzes you. |
| 🎤 **Talks with you** | Ask out loud and hear the answer (on phone). |
| 🎨 **Creates images** | Type `/image` followed by a description. |
| 🔒 **Private mode** | If you want, the brain runs on your device, even offline. |

### Install
- **PC (Windows 10/11):** download **[Orion-Setup.exe](https://github.com/crisssssss86/orion/releases/latest/download/Orion-Setup.exe)**, open it and click **Install**. It works right away with Orion Cloud. If Windows warns you, click **More info** → **Run anyway**.
- **Phone (Android and iPhone):** open **[orionassistant.xyz/app](https://orionassistant.xyz/app/)** and add it to your Home screen.

More: [website](https://orionassistant.xyz/en/) · [privacy policy](https://orionassistant.xyz/en/privacy/)

---

## Per sviluppatori · For developers

Orion per PC è fatto con [Electron](https://www.electronjs.org/). Orion Cloud usa modelli open-source tramite un server su Netlify; la modalità privata usa [Ollama](https://ollama.com).

```powershell
git clone https://github.com/crisssssss86/orion.git
cd orion
npm install
npm start          # avvia Orion
npm run dist       # crea dist\Orion-Setup.exe
```

## Crediti
Orion usa modelli open-source come GPT-OSS, Qwen e Llama e, in modalità privata, il motore [Ollama](https://github.com/ollama/ollama) (licenza MIT). Ogni modello ha la propria licenza.

<div align="center"><sub>© 2026 Orion</sub></div>
