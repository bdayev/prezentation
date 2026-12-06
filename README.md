# Ներկայացումների կայք (GitHub Pages)

Միայն HTML / CSS / JS, backend չկա։

## Տեղադրում GitHub Pages-ում
1. Ստեղծիր նոր repo GitHub-ում և դիր այս պապկայի բոլոր ֆայլերը **root-ում** (նաև թաքնված `.github/` պապկան)։
2. Repo → **Settings → Pages** → *Deploy from a branch* → `main` / `(root)`։
3. Կայքը կբացվի `https://<քո-անունը>.github.io/<repo>/` հասցեով։ Անվճար պլանում repo-ն պետք է լինի **public**։

## Նոր ներկայացում ավելացնել
1. Դիր `.html` ֆայլը `presentations/` պապկայում (GitHub-ում *Add file → Upload files*, git push կամ ադմին էջը)։
2. GitHub Action-ը ինքնուրույն կթարմացնի `presentations.json` և `presentations.js` ֆայլերը (վերնագիրը վերցվում է `<title>`-ից)։
3. Էջը կթարմացվի մի քանի րոպեից։

Լոկալ ստուգելու համար՝ `node scripts/build-manifest.js`, հետո բացիր `index.html`-ը (կամ `python3 -m http.server 8000`)։

## Գնահատական
1–5 աստղ, պահվում է **քո բրաուզերում** (localStorage)։ Այլ մարդիկ քո գնահատականը չեն տեսնում, և ընդհանուր միջինը չի հաշվվում։ Բոլորի համար միասին գնահատելու համար պետք է backend (օրինակ՝ Supabase կամ Firebase)։

## Ադմին (վերբեռնել բրաուզերից)
Բացիր `admin.html` (օրինակ՝ `https://<անուն>.github.io/<repo>/admin.html`)։
1. Լրացրու Owner, Repo, Branch և **Personal Access Token** (fine-grained, միայն այս repo, *Contents: Read and write*)։
2. Քաշիր `.html` ֆայլերը և սեղմիր «Վերբեռնել»։ Ֆայլերը commit-ով գնում են `presentations/` պապկա։
3. Action-ը և Pages-ը ցանկը կթարմացնեն 1–2 րոպեում։
4. Նույն էջից կարող ես ջնջել արդեն եղած ներկայացումները։

Անվտանգություն. ադմին էջի հասցեն հասանելի է բոլորին, բայց այն աշխատում է միայն քո token-ով։ Token-ը չի պահվում կայքում, միայն քո բրաուզերում (եթե նշես «Հիշել այս բրաուզերում»)։ Token-ը ստեղծիր միայն այս repo-ի համար։
