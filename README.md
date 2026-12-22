# מאצ׳פוינט

אפליקציה לגילוי משחקים: מחליקים ימינה או שמאלה, ומקבלים המלצות ועדכון יומי לפי הטעם שלך.

**האתר:** https://yehudaharush.github.io/Matchpoint/

## איך זה עובד

- `tools/build.py` בונה את הקטלוג מ-Steam (משחקי PC, תגיות וביקורות) ומ-RAWG (פלטפורמות ומשחקי קונסולות).
- `.github/workflows/update.yml` מריץ אותו כל בוקר ומעלה את האתר ל-GitHub Pages. אפשר גם להריץ ידנית מהלשונית Actions.
- `site/` היא האפליקציה עצמה: `index.html` (מסכים), `engine.js` (מנוע ההמלצות) ו-`sw.js` (עבודה בלי חיבור).
- הבחירות של כל משתמש נשמרות רק בדפדפן שלו.

צריך secret בשם `RAWG_API_KEY` (מפתח חינמי מ-https://rawg.io/apidocs).

## קבצים לעריכה ידנית

- `tools/he.json`: תיאורים בעברית למשחקי Steam, לפי מספר המשחק ב-Steam.
- `tools/extra.json`: תיאורים, תגיות ותיקונים למשחקי קונסולות, לפי ה-slug ב-RAWG (`skip` מסתיר משחק, `released` מתקן תאריך).

הנתונים והתמונות מ-[Steam](https://store.steampowered.com/) ומ-[RAWG](https://rawg.io/), והזכויות שייכות ליוצרי המשחקים. פרויקט לא מסחרי.
