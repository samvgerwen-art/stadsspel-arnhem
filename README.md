# Stadsspel Arnhem

De webpagina bij vijf stadsspellen voor Arnhem. Zonder de doos met kaarten doet de pagina niets.

- Geen account en geen teller. Alleen de code van de navulset gaat naar het register, met het spel en een willekeurig getal van de telefoon. Dat getal wordt na twaalf uur gewist bij de volgende opening.
- Plaats, foto's, namen en antwoorden blijven op de telefoon van de speler. Wie de pagina na zeven dagen weer opent, begint schoon. Met een knop is alles meteen te wissen.
- De webhost ziet, zoals bij elke website, het ip-adres van bezoekers. De maker krijgt dat niet te zien.
- Na de eerste keer laden werkt de pagina ook zonder internet.

## Codes per klant (het register)

Elke groep die betaalt, krijgt een eigen code. Die werkt één keer en gaat daarna niet meer open. Het register staat in de map `register` en draait bij Cloudflare. De database bewaart alleen: code, spel, volgnummer, soort, en wanneer de code is gemaakt, gebruikt of gesloten. Geen namen.

1. Kies in het Cloudflare-dashboard Workers & Pages, dan Create application, dan GitHub. Kies deze repository en klik op Save and Deploy. De instellingen staan in `wrangler.jsonc`, en de database wordt vanzelf gemaakt.
2. Open de nieuwe Worker en ga naar Settings, Variables and Secrets, Add. Kies het type Secret, noem hem `BEHEER` en vul een lange, willekeurige sleutel in van minstens twintig tekens. Klik op Deploy. Zet deze sleutel nooit in deze repository.
3. Open het adres van de site met `/beheer` erachter. Daar maak je codes.

Zonder register, zoals op GitHub Pages, gebruikt de pagina de proefcodes uit `codes.json`. Dat bestand gaat niet mee naar Cloudflare.

## Alleen de testsite online zetten

Instellingen van deze repository, dan Pages, dan "Deploy from a branch", branch `main`, map `/ (root)`.
De pagina heeft https nodig, anders geeft een telefoon geen camera en geen plaats door. GitHub Pages regelt dat zelf.

## Bronnen

- Plaatsgegevens: © OpenStreetMap-bijdragers (ODbL) en Overture Maps Foundation.
- Woordenlijst: Stichting OpenTaal, zie `licenties/OpenTaal.txt`. `woorden.bin` is daarvan afgeleid.
- Lettertypen: IM Fell Double Pica, Alegreya en Alegreya Sans, SIL Open Font License, zie `licenties/`.

De teksten, tekeningen en spelregels zijn niet vrij te gebruiken.
