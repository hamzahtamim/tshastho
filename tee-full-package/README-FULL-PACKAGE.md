# Tshastho Tee — Full Package (ekbare sob)

Ek package ei sob ache:
- Tee jibonto animation: 18 pose, hata / hat nara / jump / spin / dance / doctor / blood / ambulance soho
- Android + PC: transparent video, iPhone/iPad (Safari + Chrome): animated transparent chobi, kalo box nai
- Bangla AI chat (Gemini free): specialist suggestion, report sohoj Banglay, diagnosis/prescription nai
- Voice: mic e Banglay bolo, Tee voice e uttor dibe, "Hey Tee" bollei jege uthbe, nije theke salam dibe
- Account khulle thank you, protita page e Tee, emergency te age 999
- Disclaimer: Tee helper, diagnosis doctor er kaj

## Install (current branch ei, checkout nai)
Zip repo root e upload kore ekta ekta kore command chalao:

```
unzip -o Tshastho_Tee_FULL_Package.zip -d tee-full-package
```

```
cp -r tee-full-package/public/tee public/
```

```
mkdir -p src/components src/app/api/tee-chat
```

```
cp tee-full-package/src/components/TeeWidget.tsx tee-full-package/src/components/TeeAlive.tsx src/components/
```

```
cp tee-full-package/src/app/api/tee-chat/route.ts src/app/api/tee-chat/
```

```
python3 tee-full-package/install-tee.py
```

## Gemini free key
1. aistudio.google.com -> "Get API key" -> "Create API key"
2. Repo root e `.env.local` file banao, likho: `TEE_AI_API_KEY=tomar-key`
3. Key chat e ba code e paste korbe na, commit o korbe na

```
npm run dev
```

Ports tab e preview kholo. Key bodlale dev server bondho kore abar `npm run dev` chalao.

## Test
- "amar 3 din dhore jor, matha betha" -> specialist suggestion + doctor page, diagnosis na
- "oshudh order korte chai" -> /medicines
- "blood test / report bujhte chai" -> /diagnostics, sohoj Bangla, disclaimer
- "kacher hospital" -> /hospitals
- "rokto dite chai" -> /blood-bank/donate
- "buk betha, shash koshto" -> age 999
- Mic chap diye "Hey Tee" -> salam diye jege uthbe
- iPhone e kholo -> kalo box nai, Tee transparent jibonto
- Key na thakleo site bhangbe na, safe fallback reply asbe
