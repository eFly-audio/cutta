# CUTTA

Tavo asmeninis cut app'as: valgymų planas su auto-skaičiuojamais gramais, sekmadienio prep'as su pirkinių sąrašu, svoris ir gym logas. Veikia offline, be account'o, o visi duomenys lieka tik telefone.

## 1. Įkelk į internetą (vieną kartą, ~3 min, MacBook'e)

```bash
cd ~/Downloads/cutta-app      # arba nutempk aplanką į Terminal po "cd "
bash deploy.sh
```

Pirmą kartą skriptas paprašys prisijungti prie GitHub (eFly-audio) naršyklėje. Tada sukurs repo `cutta`, įjungs GitHub Pages ir parodys nuorodą, pvz. `https://efly-audio.github.io/cutta/`.

Atnaujinimai vėliau įkeliami ta pačia komanda: `bash deploy.sh`.

## 2. iPhone

1. Atidaryk nuorodą **Safari** naršyklėje.
2. Spausk Share → **Add to Home Screen** → Add.
3. Atidaryk app'ą nuo Home Screen ir eik į Profile (ikona viršuje dešinėje): patikrink svorį, ūgį, amžių ir gym dienas.

Nuo šiol app'as veikia ir be interneto. Svarbu: app'as nuo Home Screen ir Safari turi **atskiras** atmintis, todėl naudok tik Home Screen versiją.

## 3. Priminimai: Shortcuts (~10 min, vieną kartą)

Web app'ai iPhone'e negali patys planuoti pranešimų, todėl priminimus kuria Shortcuts + Reminders. Viskas veikia lokaliai.

### Shortcut „CUTTA Remind"
Shortcuts → **+** → pavadink tiksliai `CUTTA Remind`:
1. **Receive** *Text* input from *Share Sheet* (if no input: Ask For Text).
2. **Split Text** *Shortcut Input* by *Custom* → `|`
3. **Get Item from List** → *First Item* (tai minutės)
4. **Adjust Date** → *Add* [First Item] *minutes* to *Current Date*
5. **Get Item from List** → *Last Item* iš Split Text (tai žinutė)
6. **Add New Reminder** → title: *Last Item*, alert: *Adjusted Date*, list: pasirink, pvz. „CUTTA"

Kai app'e uždedi varnelę ant valgymo, CUTTA atidaro šitą shortcut'ą su tekstu, pvz. `240|Dinner: Chicken bolognese — 650 kcal / 45 g protein left`, ir Reminders priminimas ateina laiku. Po to grįžk į CUTTA (swipe arba ‹ CUTTA viršuje kairėje).

### Shortcut „CUTTA Steps"
Pavadink tiksliai `CUTTA Steps`:
1. **Find Health Samples** where *Type* is *Steps* and *Start Date* is *Today*
2. **Calculate Statistics** → *Sum* of Health Samples
3. **Copy to Clipboard**
4. **Show Notification** „Steps copied — back to CUTTA → Paste"

App'e: Steps → *Get from Health* → grįžti → *Paste* → *Save*.

### Automatizacijos (Shortcuts → Automation → **+** → Run Immediately)
Jos tiesiog paleidžia **CUTTA Remind** su fiksuotu tekstu (Text action → Run Shortcut):

| Trigger | Tekstas |
|---|---|
| Alarm → *Is Stopped* | `1\|Breakfast — open CUTTA` |
| Leave → *Sportgates* | `10\|Shake + creatine` |
| Arrive → *Home* | `15\|Dinner — weigh your plate` |

### Kodėl ne viskas automatiškai?
iOS URL'us iš Shortcuts atidaro Safari, o ne Home Screen app'ą, kuris turi atskirą atmintį. Todėl žingsniai perduodami per clipboard, o priminimai eina per Reminders. Tai yra iOS riba, ne bug'as.

## Duomenys
- Profile → **Export backup**: JSON failas į Files / iCloud Drive. Daryk kartą per savaitę.
- Jei ištrinsi app'ą nuo Home Screen, duomenys dings. Atkursi per **Import**.

## Draugui
Nusiųsk tą pačią nuorodą. Jis įsidiegs tą patį app'ą, susivesi savo profilį, ir visi gramai persiskaičiuos pagal jį. Jo duomenys liks jo telefone. Jei nori duoti jam savo receptus, nusiųsk jam savo backup'ą: jis jį importuos ir pakeis profilį į savo.
