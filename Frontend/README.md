# Yo'lchi frontend

React, Vite, React Router va Tailwind CSS v3 asosidagi Yo'lchi foydalanuvchi interfeysi.

## Ishga tushirish

```sh
npm install
npm run dev
```

Production build va lokal preview:

```sh
npm run build
npm run preview
```

API manzili `VITE_API_BASE_URL` orqali belgilanadi; qiymat berilmasa, frontend `http://127.0.0.1:8000` manziliga murojaat qiladi. API so'rovlari Django uslubidagi oxirgi `/` bilan yuboriladi.

Kirishdan so'ng himoyalangan API so'rovlari `Authorization: Bearer <token>` sarlavhasini oladi. AI diagnostikasi `/api/ai/recommend/` manziliga 5 ta javobdan iborat `answers` ro'yxatini, erkin tahlil esa `/api/ai/analyze/` manziliga kamida 10 belgili `text` yuboradi. AI javoblari backendda Gemini orqali yaratiladi; ishlashi uchun backend muhitida `GEMINI_API_KEY` sozlangan bo'lishi kerak.
