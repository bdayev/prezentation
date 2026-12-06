# Prezentacianeri kayq (GitHub Pages)

Miayn HTML / CSS / JS, backend chka.

## Kargavorum GitHub Pages-um
1. Sarqir nor repo GitHub-um ev dir ays papkayi bolor fayler@ (ayn hatuk `.github/` papka@ ). 
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)`.
3. Kayq@ kkangni `https://<qo-anun>.github.io/<repo>/` hasceum.

## Nor prezentacia avelacnel
1. Dir `.html` fayl@ `presentations/` papkayum (GitHub-i *Add file → Upload files*-ov kam git push).
2. GitHub Action-@ kavtomat kvernaxorri `presentations.json`-@ (title-@ vercnum e `<title>`-ic).
3. Ej@ kpoxvi mi qani varkyanum heto.

Lokal stugelu hamar:
```
node scripts/build-manifest.js
python3 -m http.server 8000
```

## Gnahatum
1-5 astgh, pahvum e **qo brauzerum** (localStorage). Het gnahatum@ chi erevum ayl mardkanc, ev mek brauzer@ mek e: Bolor mardkanc hamar miasin gnahatum petq e backend (orinak Supabase, Firebase kam Giscus).

## Admin (nor prezentacianer verbeertel brauzerov)
Bac `admin.html` (orinak `https://<anun>.github.io/<repo>/admin.html`):
1. Lracru Owner, Repo, Branch ev **Personal Access Token** (fine-grained, miayn ays repo, *Contents: Read and write*).
2. Qaqir `.html` fayler@ ev sexmir *Verbeertel*: Fayler@ gnum en `presentations/` papkayum (commit-ov).
3. Action-@ kvernaxorri `presentations.json`-@, Pages-@ kpoxi ej@ 1-2 ropeic.
4. Nuyn ejits karelia jnjel arden kan prezentacianer@:

Anvtangutyun: admin.html-i hancum@ hasaneli e bolorin, bayc ayn ashxatum e miayn token-ov: Token-@ chi pahvum kayqum, miayn qo brauzerum (ete tikt es dnum "Hishel"): Dra hamar token-@ sarqir miayn ays repo-i hamar ev tur Contents: Read and write:
