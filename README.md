<div align="center">

<img src="assets/icon.png" width="110" alt="Icona di Orion">

# Orion

**L'intelligenza artificiale che vive nel tuo PC.**

Privata, gratuita e funziona anche senza internet.

[![Scarica per Windows](https://img.shields.io/badge/Scarica_per_Windows-Orion--Setup.exe-8b6cff?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/crisssssss86/orion/releases/latest/download/Orion-Setup.exe)

[![Ultima versione](https://img.shields.io/github/v/release/crisssssss86/orion?label=versione&color=c56fd0)](https://github.com/crisssssss86/orion/releases/latest)
[![Download](https://img.shields.io/github/downloads/crisssssss86/orion/total?label=download&color=ff8a65)](https://github.com/crisssssss86/orion/releases)
![Windows 10 e 11](https://img.shields.io/badge/Windows-10%20%7C%2011-2b2b3a)

<img src="docs/chat.png" width="860" alt="Orion mentre risolve un calcolo passo per passo">

</div>

## Cos'è Orion

Orion è un assistente di intelligenza artificiale per Windows. Risponde alle domande, scrive codice, ti aiuta a studiare e ragiona prima di rispondere.

A differenza degli assistenti online, **tutto succede sul tuo computer**: le conversazioni non vengono mai inviate a nessun server, non serve un account e non c'è nessun abbonamento.

## Funzioni

| | |
|---|---|
| 🔒 **Privato al 100%** | Il modello di IA è installato sul tuo PC. Nessun messaggio esce di casa. |
| ⚡ **Ragiona solo quando serve** | Modalità *Veloce*, *Auto* e *Profondo*. In Auto risponde subito alle domande semplici e ragiona passo per passo su calcoli, codice e problemi. |
| 💻 **Scrive codice** | Python, JavaScript, C# e altri, con il pulsante per copiare ogni blocco. |
| 📄 **Legge i tuoi file** | Trascina un file di testo o di codice nella chat. Con Gemma 3 capisce anche le immagini. |
| 🧠 **Più cervelli tra cui scegliere** | Qwen 3, Gemma 3, DeepSeek R1, Llama 3.1 e qualsiasi modello della libreria Ollama, scaricabili dalle impostazioni. |
| 💬 **Ricorda le chat** | Conversazioni salvate, divise per giorno e con la ricerca. |
| 📴 **Funziona offline** | Internet serve solo la prima volta, per scaricare il cervello. |

## Installazione

1. Scarica **[Orion-Setup.exe](https://github.com/crisssssss86/orion/releases/latest/download/Orion-Setup.exe)**.
2. Aprilo e premi **Installa**. Trovi Orion sul desktop e nel menu Start.
3. Al primo avvio premi **Prepara Orion**: scarica da solo il motore (Ollama, circa 2 GB) e il cervello (Qwen 3 8B, circa 5 GB). Si fa una volta sola.

<div align="center"><img src="docs/preparazione.png" width="720" alt="La schermata di preparazione al primo avvio"></div>

> **Windows dice "Windows ha protetto il PC"?** Succede con i programmi nuovi che non hanno ancora una firma digitale. Clicca **Ulteriori informazioni** e poi **Esegui comunque**.

## Requisiti

| | Minimo | Consigliato |
|---|---|---|
| Sistema | Windows 10, 64 bit | Windows 11 |
| Memoria RAM | 8 GB | 16 GB o più |
| Spazio libero | 8 GB | 15 GB |
| Scheda video | Non serve | NVIDIA con 6 GB o più |
| Internet | Solo per la prima preparazione | |

Senza scheda video Orion funziona lo stesso, ma scrive più lentamente. Su un PC con poca memoria scegli il modello **Qwen 3 · 4B** dalle impostazioni.

## Modelli disponibili

| Modello | Dimensione | Punto forte |
|---|---|---|
| Qwen 3 · 8B *(consigliato)* | 5,2 GB | Il miglior tuttofare: ragiona, scrive codice, parla bene italiano |
| Gemma 3 · 12B | 8,1 GB | Capisce anche le immagini |
| DeepSeek R1 · 8B | 5,2 GB | Matematica e logica |
| Llama 3.1 · 8B | 4,9 GB | Veloce e affidabile |
| Qwen 3 · 4B | 2,6 GB | Leggero, per PC meno potenti |

## Domande frequenti

**È davvero gratis?**
Sì. Orion e i modelli sono gratuiti e non c'è nessun abbonamento.

**È intelligente come ChatGPT?**
È bravo nelle cose di tutti i giorni, nel codice e nei ragionamenti. I grandi assistenti online girano su supercomputer e restano più forti sui compiti molto difficili: Orion in cambio è privato e senza costi.

**Dove vengono salvate le chat?**
Solo sul tuo PC, nella cartella `%APPDATA%\orion`.

**Funziona su Mac o sul telefono?**
Per ora solo su Windows 10 e 11.

## Per sviluppatori

Orion è fatto con [Electron](https://www.electronjs.org/) e usa [Ollama](https://ollama.com) per far girare i modelli in locale.

```powershell
git clone https://github.com/crisssssss86/orion.git
cd orion
npm install
npm start          # avvia Orion in modalità sviluppo
npm run dist       # crea dist\Orion-Setup.exe
```

Struttura del progetto:

```
main.js            finestra, salvataggi, collegamento a Ollama e installazione automatica del motore
preload.js         ponte sicuro tra finestra e processo principale
renderer/          interfaccia (HTML, CSS, JavaScript)
assets/icon.png    icona dell'app
```

## Crediti

Orion usa il motore open-source [Ollama](https://github.com/ollama/ollama) (licenza MIT) e modelli di terze parti, ognuno con la propria licenza: [Qwen 3](https://huggingface.co/Qwen) di Alibaba (Apache 2.0), [Gemma 3](https://ai.google.dev/gemma) di Google, [Llama 3.1](https://www.llama.com) di Meta e [DeepSeek R1](https://github.com/deepseek-ai/DeepSeek-R1) (MIT).

<div align="center"><sub>Fatto con cura da criss · © 2026 Orion</sub></div>
