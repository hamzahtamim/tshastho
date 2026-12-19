// 6-language helper: en / bn / hi / ar / ur / ms.
// Pages that were written as t(bangla, english) keep their call sites;
// tr6() picks bn for Bangla, the EXTRA6 translation for hi/ar/ur/ms,
// and English otherwise. KEY6 fills dictionary keys missing in hi/ar/ur/ms
// (blood-bank bb.* and a few w.* nav/footer labels) — merged in LanguageProvider.
export const LOCALE6 = ["en", "bn", "hi", "ar", "ur", "ms"] as const;
export const isRtl6 = (l: string) => l === "ar" || l === "ur";
const DATE_LOCALE: Record<string, string> = {
  en: "en-GB", bn: "bn-BD", hi: "hi-IN", ar: "ar-EG", ur: "ur-PK", ms: "ms-MY",
};
export const dateLocale6 = (l: string) => DATE_LOCALE[l] || "en-GB";
// All Tshastho dates/times are Bangladesh time, whatever the visitor's device zone.
export const fmtDate6 = (d: any, l: string) =>
  new Date(d).toLocaleDateString(dateLocale6(l), { timeZone: "Asia/Dhaka" });
export const fmtDateTime6 = (d: any, l: string) =>
  new Date(d).toLocaleString(dateLocale6(l), { timeZone: "Asia/Dhaka" });
export const todayDhaka = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
export const tomorrowDhaka = () =>
  new Date(Date.now() + 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
// datetime-local min value in Dhaka wall-clock time (not device/UTC time).
export function dhakaDateTimeLocalMin() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value || "00";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour") === "24" ? "00" : g("hour")}:${g("minute")}`;
}


// Bidi-safe money/numbers: isolate ৳ amounts and phone/ID strings so RTL
// (Arabic/Urdu) text never reorders the digits or the taka sign.
export const fmtPrice6 = (v: any) =>
  "\u2066\u09F3" + Number(v || 0).toLocaleString("en-IN") + "\u2069";
export const bidi6 = (v: any) => "\u2066" + String(v ?? "") + "\u2069";
export const fmtNum6 = (v: any, l: string) =>
  Number(v || 0).toLocaleString(dateLocale6(l));

type L4 = { hi: string; ar: string; ur: string; ms: string };
const EXTRA6_BASE: Record<string, L4> = {
 "I confirm I am 18–60 years old, weigh at least 50 kg and am in good health. I understand the blood bank will check my haemoglobin and blood pressure before every donation.": {"hi":"मैं पुष्टि करता हूँ कि मेरी उम्र 18–60 वर्ष है, वजन कम से कम 50 किग्रा है और मैं स्वस्थ हूँ। मैं समझता हूँ कि हर दान से पहले ब्लड बैंक मेरा हीमोग्लोबिन और रक्तचाप जांचेगा।","ar":"أؤكد أن عمري 18–60 عامًا ووزني 50 كغ على الأقل وأنا بصحة جيدة. وأفهم أن بنك الدم سيتحقق من الهيموغلوبين وضغط الدم قبل كل تبرع.","ur":"میں تصدیق کرتا ہوں کہ میری عمر 18–60 سال ہے، وزن کم از کم 50 کلو ہے اور میں صحت مند ہوں۔ سمجھتا ہوں کہ ہر عطیے سے پہلے بلڈ بینک ہیموگلوبن اور بلڈ پریشر چیک کرے گا۔","ms":"Saya mengesahkan umur saya 18–60 tahun, berat sekurang-kurangnya 50 kg dan saya sihat. Saya faham bank darah akan memeriksa hemoglobin dan tekanan darah sebelum setiap derma."},
 "Good afternoon": {"hi":"नमस्कार","ar":"مساء الخير","ur":"دوپہر بخیر","ms":"Selamat tengah hari"},
 "Good morning": {"hi":"सुप्रभात","ar":"صباح الخير","ur":"صبح بخیر","ms":"Selamat pagi"},
 "Good evening": {"hi":"शुभ संध्या","ar":"مساء الخير","ur":"شام بخیر","ms":"Selamat petang"},
 "Good night": {"hi":"शुभ रात्रि","ar":"تصبح على خير","ur":"شب بخیر","ms":"Selamat malam"},
 "I'm Tee": {"hi":"मैं Tee हूँ","ar":"أنا Tee","ur":"میں Tee ہوں","ms":"Saya Tee"},
 "How can I help you today?": {"hi":"आज मैं आपकी कैसे मदद कर सकता हूँ?","ar":"كيف يمكنني مساعدتك اليوم؟","ur":"آج میں آپ کی کیسے مدد کر سکتا ہوں؟","ms":"Bagaimana saya boleh membantu anda hari ini?"},
 "You are signed in — see your real balance and transactions in the dashboard wallet.": {"hi":"आप लॉग इन हैं — डैशबोर्ड वॉलेट में अपना वास्तविक बैलेंस और लेनदेन देखें।","ar":"أنت مسجل الدخول — راجع رصيدك الحقيقي ومعاملاتك في محفظة لوحة التحكم.","ur":"آپ لاگ ان ہیں — ڈیش بورڈ والیٹ میں اپنا اصل بیلنس اور لین دین دیکھیں۔","ms":"Anda telah log masuk — lihat baki sebenar dan transaksi anda dalam dompet papan pemuka."},
 "Checking your balance…": {"hi":"आपका बैलेंस जांचा जा रहा है…","ar":"جارٍ التحقق من رصيدك…","ur":"آپ کا بیلنس چیک کیا جا رہا ہے…","ms":"Menyemak baki anda…"},
 "Share on WhatsApp": {"hi":"WhatsApp पर साझा करें","ar":"شارك على WhatsApp","ur":"WhatsApp پر شیئر کریں","ms":"Kongsi di WhatsApp"},
 "Copy link": {"hi":"लिंक कॉपी करें","ar":"انسخ الرابط","ur":"لنک کاپی کریں","ms":"Salin pautan"},
 "Team / club / department (optional)": {"hi":"टीम / क्लब / विभाग (वैकल्पिक)","ar":"الفريق / النادي / القسم (اختياري)","ur":"ٹیم / کلب / شعبہ (اختیاری)","ms":"Pasukan / kelab / jabatan (pilihan)"},
 "Last donation date (leave empty if never)": {"hi":"अंतिम दान तिथि (कभी नहीं तो खाली छोड़ें)","ar":"تاريخ آخر تبرع (اتركه فارغًا إن لم يحدث أبدًا)","ur":"آخری عطیہ کی تاریخ (کبھی نہیں تو خالی چھوڑیں)","ms":"Tarikh derma terakhir (biarkan kosong jika tidak pernah)"},
 "Allow requesters to see my phone after I accept": {"hi":"स्वीकार करने के बाद अनुरोधकर्ताओं को मेरा फोन देखने दें","ar":"اسمح للطالبين برؤية هاتفي بعد القبول","ur":"قبول کرنے کے بعد درخواست گزاروں کو میرا فون دیکھنے دیں","ms":"Benarkan pemohon melihat telefon saya selepas saya menerima"},
 "Can I donate blood?": {"hi":"क्या मैं रक्तदान कर सकता हूँ?","ar":"هل يمكنني التبرع بالدم؟","ur":"کیا میں خون عطیہ کر سکتا ہوں؟","ms":"Bolehkah saya menderma darah?"},
 "30-second eligibility check": {"hi":"30-सेकंड पात्रता जांच","ar":"فحص الأهلية في 30 ثانية","ur":"30 سیکنڈ اہلیت جانچ","ms":"Semakan kelayakan 30 saat"},
 "Do you have fever, cold, cough, sore throat or feel unwell today?": {"hi":"क्या आज आपको बुखार, सर्दी, खांसी, गले में खराश है या अस्वस्थ लग रहा है?","ar":"هل لديك حمى أو برد أو سعال أو التهاب حلق أو تشعر بتوعك اليوم؟","ur":"کیا آج بخار، زکام، کھانسی، گلے کی خراش ہے یا طبیعت خراب ہے؟","ms":"Adakah anda demam, selsema, batuk, sakit tekak atau rasa tidak sihat hari ini?"},
 "Are you taking antibiotics, or finished a course in the last 7 days?": {"hi":"क्या आप एंटीबायोटिक्स ले रहे हैं, या पिछले 7 दिनों में कोर्स खत्म किया?","ar":"هل تتناول مضادات حيوية أو أنهيت دورة في آخر 7 أيام؟","ur":"کیا اینٹی بایوٹک لے رہے ہیں یا پچھلے 7 دن میں کورس ختم کیا؟","ms":"Adakah anda mengambil antibiotik atau tamat kursus dalam 7 hari lepas?"},
 "Did you receive any vaccination in the last 4 weeks?": {"hi":"क्या पिछले 4 सप्ताह में कोई टीका लगा?","ar":"هل تلقيت أي لقاح في آخر 4 أسابيع؟","ur":"کیا پچھلے 4 ہفتوں میں کوئی ویکسین لگی؟","ms":"Adakah anda menerima vaksin dalam 4 minggu lepas?"},
 "Did you have a tooth extraction or dental surgery in the last week?": {"hi":"क्या पिछले सप्ताह दांत निकाला या दंत शल्य चिकित्सा हुई?","ar":"هل خلعت سنًا أو أجريت جراحة أسنان في الأسبوع الماضي؟","ur":"کیا پچھلے ہفتے دانت نکالا یا دانتوں کی سرجری ہوئی؟","ms":"Adakah anda cabut gigi atau pembedahan gigi minggu lepas?"},
 "Did you drink alcohol in the last 24 hours?": {"hi":"क्या पिछले 24 घंटों में शराब पी?","ar":"هل شربت الكحول في آخر 24 ساعة؟","ur":"کیا پچھلے 24 گھنٹوں میں شراب پی؟","ms":"Adakah anda minum alkohol dalam 24 jam lepas?"},
 "Tattoo, piercing or acupuncture in the last 6 months?": {"hi":"पिछले 6 महीनों में टैटू, पियर्सिंग या एक्यूपंक्चर?","ar":"وشم أو ثقب أو وخز بالإبر في آخر 6 أشهر؟","ur":"پچھلے 6 مہینوں میں ٹیٹو، چھید یا ایکیوپنکچر؟","ms":"Tatu, tindik atau akupunktur dalam 6 bulan lepas?"},
 "Major surgery or blood transfusion in the last 6 months?": {"hi":"पिछले 6 महीनों में बड़ी शल्य चिकित्सा या रक्त आधान?","ar":"جراحة كبرى أو نقل دم في آخر 6 أشهر؟","ur":"پچھلے 6 مہینوں میں بڑی سرجری یا خون چڑھا؟","ms":"Pembedahan besar atau transfusi darah dalam 6 bulan lepas?"},
 "Pregnant, breastfeeding, or gave birth in the last 6 months?": {"hi":"गर्भवती, स्तनपान, या पिछले 6 महीनों में प्रसव?","ar":"حامل أو ترضعين أو أنجبت في آخر 6 أشهر؟","ur":"حاملہ، دودھ پلانا، یا پچھلے 6 مہینوں میں بچہ ہوا؟","ms":"Hamil, menyusu, atau melahirkan dalam 6 bulan lepas?"},
 "Do you have a serious ongoing illness (heart, kidney, cancer, uncontrolled diabetes, epilepsy)?": {"hi":"क्या कोई गंभीर चल रही बीमारी है (हृदय, गुर्दा, कैंसर, अनियंत्रित मधुमेह, मिर्गी)?","ar":"هل لديك مرض خطير مستمر (قلب، كلى، سرطان، سكري غير منضبط، صرع)؟","ur":"کیا کوئی سنگین جاری بیماری ہے (دل، گردہ، کینسر، بے قابو ذیابیطس، مرگی)؟","ms":"Adakah anda mempunyai penyakit serius berterusan (jantung, buah pinggang, kanser, diabetes tidak terkawal, epilepsi)?"},
 "In the last 4 weeks did you have fever, dengue or malaria, or visit a malaria-prone area?": {"hi":"पिछले 4 सप्ताह में बुखार, डेंगू या मलेरिया हुआ, या मलेरिया क्षेत्र गए?","ar":"في آخر 4 أسابيع هل أصبت بحمى أو ضنك أو ملاريا أو زرت منطقة ملاريا؟","ur":"پچھلے 4 ہفتوں میں بخار، ڈینگی یا ملیریا ہوا یا ملیریا علاقے گئے؟","ms":"Dalam 4 minggu lepas adakah anda demam, denggi atau malaria, atau melawat kawasan malaria?"},
 "Have you ever tested positive for HIV, Hepatitis B or Hepatitis C?": {"hi":"क्या कभी HIV, हेपेटाइटिस B या C पॉजिटिव आया?","ar":"هل ثبتت إصابتك يومًا بـ HIV أو التهاب الكبد B أو C؟","ur":"کیا کبھی HIV، ہیپاٹائٹس B یا C مثبت آیا؟","ms":"Pernahkah anda positif HIV, Hepatitis B atau C?"},
 "Your phone stays private until you accept a request.": {"hi":"अनुरोध स्वीकार करने तक आपका फोन निजी रहता है।","ar":"يبقى هاتفك خاصًا حتى تقبل طلبًا.","ur":"درخواست قبول کرنے تک آپ کا فون نجی رہتا ہے۔","ms":"Telefon anda kekal peribadi sehingga anda menerima permintaan."},
 "Blood group": {"hi":"रक्त समूह","ar":"فصيلة الدم","ur":"بلڈ گروپ","ms":"Kumpulan Darah"},
 "Select district *": {"hi":"जिला चुनें *","ar":"اختر المنطقة *","ur":"ضلع منتخب کریں *","ms":"Pilih daerah *"},
 "Upazila / Thana": {"hi":"उपजिला / थाना","ar":"أوبازيلا / ثانا","ur":"تحصیل / تھانہ","ms":"Upazila / Thana"},
 "Area (optional)": {"hi":"क्षेत्र (वैकल्पिक)","ar":"المنطقة (اختياري)","ur":"علاقہ (اختیاری)","ms":"Kawasan (pilihan)"},
 "Health check": {"hi":"स्वास्थ्य जांच","ar":"فحص صحي","ur":"صحت کی جانچ","ms":"Pemeriksaan kesihatan"},
 "Your answers are not saved. We only keep whether you can donate now.": {"hi":"आपके उत्तर सहेजे नहीं जाते। हम केवल रखते हैं कि आप अभी दान कर सकते हैं या नहीं।","ar":"لا يتم حفظ إجاباتك. نحتفظ فقط بما إذا كان بإمكانك التبرع الآن.","ur":"آپ کے جوابات محفوظ نہیں ہوتے۔ ہم صرف یہ رکھتے ہیں کہ آپ ابھی عطیہ کر سکتے ہیں یا نہیں۔","ms":"Jawapan anda tidak disimpan. Kami hanya menyimpan sama ada anda boleh menderma sekarang."},
 "Yes": {"hi":"हाँ","ar":"نعم","ur":"ہاں","ms":"Ya"},
 "No": {"hi":"नहीं","ar":"لا","ur":"نہیں","ms":"Tidak"},
 "Register as Donor": {"hi":"दाता के रूप में पंजीकरण करें","ar":"سجل كمتبرع","ur":"عطیہ دہندہ کے طور پر رجسٹر کریں","ms":"Daftar sebagai Penderma"},
 "Please log in or create an account to register as a blood donor. After that you will be brought back here.": {"hi":"रक्तदाता के रूप में पंजीकरण के लिए लॉग इन करें या खाता बनाएं। उसके बाद आपको यहां वापस लाया जाएगा।","ar":"يرجى تسجيل الدخول أو إنشاء حساب للتسجيل كمتبرع بالدم. بعد ذلك ستعود إلى هنا.","ur":"خون عطیہ دہندہ کے طور پر رجسٹر کرنے کے لیے لاگ ان کریں یا اکاؤنٹ بنائیں۔ اس کے بعد آپ کو یہاں واپس لایا جائے گا۔","ms":"Sila log masuk atau buat akaun untuk mendaftar sebagai penderma darah. Selepas itu anda akan dibawa kembali ke sini."},
 "Log in": {"hi":"लॉग इन करें","ar":"تسجيل الدخول","ur":"لاگ ان کریں","ms":"Log masuk"},
 "Create account": {"hi":"खाता बनाएं","ar":"إنشاء حساب","ur":"اکاؤنٹ بنائیں","ms":"Buat akaun"},
 "Thank you, donor!": {"hi":"धन्यवाद, दाता!","ar":"شكرًا لك أيها المتبرع!","ur":"شکریہ، عطیہ دہندہ!","ms":"Terima kasih, penderma!"},
 "Booking done — see tracking above.": {
  "hi": "बुकिंग हो गई — ऊपर tracking देखें।",
  "ar": "تم الحجز — راجع التتبع أعلاه.",
  "ur": "بکنگ ہو گئی — اوپر tracking دیکھیں۔",
  "ms": "Tempahan selesai — lihat penjejakan di atas."
 },
 "Verified Home Care at Home": {
  "hi": "घर पर सत्यापित Home Care",
  "ar": "رعاية منزلية موثقة في المنزل",
  "ur": "گھر پر تصدیق شدہ Home Care",
  "ms": "Penjagaan Rumah Disahkan di Rumah"
 },
 "✓ NID & registration verified": {
  "hi": "✓ NID और registration सत्यापित",
  "ar": "✓ تم التحقق من NID والتسجيل",
  "ur": "✓ NID اور registration تصدیق شدہ",
  "ms": "✓ NID & pendaftaran disahkan"
 },
 "✓ OTP check-in/out": {
  "hi": "✓ OTP check-in/out",
  "ar": "✓ تسجيل دخول/خروج بـ OTP",
  "ur": "✓ OTP check-in/out",
  "ms": "✓ Daftar masuk/keluar OTP"
 },
 "✓ No hidden charges": {
  "hi": "✓ कोई छिपा शुल्क नहीं",
  "ar": "✓ لا رسوم خفية",
  "ur": "✓ کوئی پوشیدہ چارج نہیں",
  "ms": "✓ Tiada caj tersembunyi"
 },
 "Join as a provider": {
  "hi": "Provider के रूप में जुड़ें",
  "ar": "انضم كمقدم خدمة",
  "ur": "Provider کے طور پر شامل ہوں",
  "ms": "Sertai sebagai penyedia"
 },
 "Pick service, district, date & shift — see price upfront.": {
  "hi": "सेवा, ज़िला, तारीख़ और shift चुनें — दाम पहले देखें।",
  "ar": "اختر الخدمة والمنطقة والتاريخ والوردية — اعرف السعر مسبقاً.",
  "ur": "سروس، ضلع، تاریخ اور shift منتخب کریں — قیمت پہلے دیکھیں۔",
  "ms": "Pilih perkhidmatan, daerah, tarikh & syif — lihat harga awal."
 },
 "Matched by qualification; supervisor assessment for complex cases.": {
  "hi": "योग्यता अनुसार matching; जटिल मामलों में supervisor assessment।",
  "ar": "مطابقة حسب المؤهل؛ تقييم المشرف للحالات المعقدة.",
  "ur": "اہلیت کے مطابق matching؛ پیچیدہ کیسز میں supervisor assessment۔",
  "ms": "Dipadankan mengikut kelayakan; penilaian penyelia untuk kes kompleks."
 },
 "Check-in, checklist, vitals & family report — even from abroad.": {
  "hi": "Check-in, checklist, vitals और family report — विदेश से भी।",
  "ar": "تسجيل الوصول وقائمة الفحص والعلامات الحيوية وتقرير العائلة — حتى من الخارج.",
  "ur": "Check-in، checklist، vitals اور family report — بیرون ملک سے بھی۔",
  "ms": "Daftar masuk, senarai semak, vital & laporan keluarga — walaupun dari luar negara."
 },
 "Status": {
  "hi": "स्थिति",
  "ar": "الحالة",
  "ur": "حالت",
  "ms": "Status"
 },
 "Provider": {
  "hi": "Provider",
  "ar": "مقدم الخدمة",
  "ur": "Provider",
  "ms": "Penyedia"
 },
 "Family check-in OTP (tell provider on arrival)": {
  "hi": "परिवार check-in OTP (provider के पहुँचने पर बताएँ)",
  "ar": "OTP تسجيل وصول العائلة (أخبر مقدم الخدمة عند الوصول)",
  "ur": "خاندان check-in OTP (provider کے پہنچنے پر بتائیں)",
  "ms": "OTP daftar masuk keluarga (beritahu penyedia semasa tiba)"
 },
 "Cancel booking?": {
  "hi": "बुकिंग रद्द करें?",
  "ar": "إلغاء الحجز؟",
  "ur": "بکنگ منسوخ کریں؟",
  "ms": "Batalkan tempahan?"
 },
 "Describe incident/complaint": {
  "hi": "घटना/शिकायत लिखें",
  "ar": "صِف الحادث/الشكوى",
  "ur": "واقعہ/شکایت لکھیں",
  "ms": "Terangkan insiden/aduan"
 },
 "Share link copied": {
  "hi": "Share link copy हो गया",
  "ar": "تم نسخ رابط المشاركة",
  "ur": "Share link copy ہو گیا",
  "ms": "Pautan kongsi disalin"
 },
 "Book a service": {
  "hi": "सेवा बुक करें",
  "ar": "احجز خدمة",
  "ur": "سروس بک کریں",
  "ms": "Tempah perkhidmatan"
 },
 "Patient name": {
  "hi": "मरीज़ का नाम",
  "ar": "اسم المريض",
  "ur": "مریض کا نام",
  "ms": "Nama pesakit"
 },
 "For whom": {
  "hi": "किसके लिए",
  "ar": "لمن",
  "ur": "کس کے لیے",
  "ms": "Untuk siapa"
 },
 "Parent": {
  "hi": "माता-पिता",
  "ar": "الوالد/الوالدة",
  "ur": "والدین",
  "ms": "Ibu bapa"
 },
 "Other": {
  "hi": "अन्य",
  "ar": "أخرى",
  "ur": "دیگر",
  "ms": "Lain-lain"
 },
 "Select district": {
  "hi": "ज़िला चुनें",
  "ar": "اختر المنطقة",
  "ur": "ضلع منتخب کریں",
  "ms": "Pilih daerah"
 },
 "Date": {
  "hi": "तारीख़",
  "ar": "التاريخ",
  "ur": "تاریخ",
  "ms": "Tarikh"
 },
 "Night shift (+20%) applies": {
  "hi": "रात की shift (+20%) लागू है",
  "ar": "تنطبق وردية الليل (+20%)",
  "ur": "رات کی shift (+20%) لاگو ہے",
  "ms": "Syif malam (+20%) terpakai"
 },
 "Provider preference": {
  "hi": "Provider पसंद",
  "ar": "تفضيل مقدم الخدمة",
  "ur": "Provider پسند",
  "ms": "Keutamaan penyedia"
 },
 "Female": {
  "hi": "महिला",
  "ar": "أنثى",
  "ur": "خاتون",
  "ms": "Perempuan"
 },
 "Home address & landmark": {
  "hi": "घर का पता और landmark",
  "ar": "عنوان المنزل والمعلم القريب",
  "ur": "گھر کا پتہ اور landmark",
  "ms": "Alamat rumah & mercu tanda"
 },
 "Night shift (+20%)": {
  "hi": "रात की shift (+20%)",
  "ar": "وردية الليل (+20%)",
  "ur": "رات کی shift (+20%)",
  "ms": "Syif malam (+20%)"
 },
 "Any emergency signs? If yes, call 999 first": {
  "hi": "आपात लक्षण हैं? हों तो पहले 999 पर कॉल करें",
  "ar": "هل توجد علامات طارئة؟ إذا نعم، اتصل بـ 999 أولاً",
  "ur": "ہنگامی علامات ہیں؟ ہوں تو پہلے 999 پر کال کریں",
  "ms": "Ada tanda kecemasan? Jika ya, hubungi 999 dahulu"
 },
 "Clear form & start again": {
  "hi": "Form साफ़ कर फिर शुरू करें",
  "ar": "امسح النموذج وابدأ من جديد",
  "ur": "Form صاف کر کے دوبارہ شروع کریں",
  "ms": "Kosongkan borang & mula semula"
 },
 "Home Care is not an emergency service. Tee/providers do not diagnose or prescribe — that is the doctor's job.": {
  "hi": "Home Care आपात सेवा नहीं है। Tee/provider निदान या prescription नहीं देते — यह doctor का काम है।",
  "ar": "الرعاية المنزلية ليست خدمة طوارئ. Tee/مقدمو الخدمة لا يشخصون ولا يصفون علاجاً — هذا عمل الطبيب.",
  "ur": "Home Care ہنگامی سروس نہیں ہے۔ Tee/provider تشخیص یا prescription نہیں دیتے — یہ doctor کا کام ہے۔",
  "ms": "Penjagaan Rumah bukan perkhidmatan kecemasan. Tee/penyedia tidak mendiagnosis atau memberi preskripsi — itu tugas doktor."
 },
 "Will do": {
  "hi": "क्या करेंगे",
  "ar": "ما سيتم",
  "ur": "کیا کریں گے",
  "ms": "Akan dilakukan"
 },
 "Service fee": {
  "hi": "सेवा शुल्क",
  "ar": "رسوم الخدمة",
  "ur": "سروس فیس",
  "ms": "Yuran perkhidmatan"
 },
 "Night surcharge": {
  "hi": "रात का अतिरिक्त शुल्क",
  "ar": "رسوم إضافية ليلية",
  "ur": "رات کا اضافی چارج",
  "ms": "Caj tambahan malam"
 },
 "Experience": {
  "hi": "अनुभव",
  "ar": "الخبرة",
  "ur": "تجربہ",
  "ms": "Pengalaman"
 },
 "No verified provider online in this district right now — book and the control room will arrange by phone. We never show fake availability.": {
  "hi": "इस ज़िले में अभी कोई सत्यापित provider online नहीं — बुक करें, control room फ़ोन से व्यवस्था करेगा। हम नकली उपलब्धता नहीं दिखाते।",
  "ar": "لا يوجد مقدم خدمة موثق متاح الآن في هذه المنطقة — احجز وستقوم غرفة التحكم بالترتيب عبر الهاتف. لا نعرض توفراً وهمياً أبداً.",
  "ur": "اس ضلع میں ابھی کوئی تصدیق شدہ provider online نہیں — بک کریں، control room فون سے انتظام کرے گا۔ ہم جعلی دستیابی نہیں دکھاتے۔",
  "ms": "Tiada penyedia disahkan dalam talian di daerah ini sekarang — tempah dan bilik kawalan akan uruskan melalui telefon. Kami tidak pernah tunjuk ketersediaan palsu."
 },
 "Mobile number": {
  "hi": "मोबाइल नंबर",
  "ar": "رقم الجوال",
  "ur": "موبائل نمبر",
  "ms": "Nombor mudah alih"
 },
 "All services & prices": {
  "hi": "सभी सेवाएँ और दाम",
  "ar": "كل الخدمات والأسعار",
  "ur": "تمام سروسز اور قیمتیں",
  "ms": "Semua perkhidmatan & harga"
 },
 "day": {
  "hi": "दिन",
  "ar": "يوم",
  "ur": "دن",
  "ms": "hari"
 },
 "Special packages": {
  "hi": "विशेष package",
  "ar": "باقات خاصة",
  "ur": "خصوصی package",
  "ms": "Pakej istimewa"
 },
 "Every provider's NID, photo, education/registration and references are verified; expired documents auto-offline them. Providers never ask for money, jewellery, bank details or OTP. Patient photos/videos on social media are strictly forbidden. Complaints trigger immediate suspension & investigation.": {
  "hi": "हर provider के NID, photo, शिक्षा/registration और reference सत्यापित होते हैं; document expire होने पर auto-offline हो जाते हैं। Provider कभी पैसे, गहने, bank विवरण या OTP नहीं माँगते। मरीज़ की photo/video social media पर सख़्त वर्जित है। शिकायत पर तुरंत suspension और जाँच होती है।",
  "ar": "يتم التحقق من NID وصورة وتعليم/تسجيل ومراجع كل مقدم خدمة؛ المستندات المنتهية تجعله غير متاح تلقائياً. لا يطلب مقدمو الخدمة أبداً مالاً أو مجوهرات أو بيانات بنكية أو OTP. صور/فيديوهات المريض على التواصل الاجتماعي ممنوعة تماماً. الشكاوى تؤدي إلى إيقاف فوري وتحقيق.",
  "ur": "ہر provider کے NID، photo، تعلیم/registration اور reference تصدیق شدہ ہوتے ہیں؛ document expire ہونے پر auto-offline ہو جاتے ہیں۔ Provider کبھی پیسے، زیورات، bank تفصیلات یا OTP نہیں مانگتے۔ مریض کی photo/video social media پر سختی سے ممنوع ہے۔ شکایت پر فوری suspension اور تحقیقات ہوتی ہے۔",
  "ms": "NID, foto, pendidikan/pendaftaran dan rujukan setiap penyedia disahkan; dokumen tamat tempoh menjadikan mereka luar talian automatik. Penyedia tidak pernah minta wang, barang kemas, butiran bank atau OTP. Foto/video pesakit di media sosial dilarang sama sekali. Aduan menyebabkan penggantungan & siasatan segera."
 },
 "Diagnostics": {
  "hi": "Diagnostics",
  "ar": "التشخيصات",
  "ur": "Diagnostics",
  "ms": "Diagnostik"
 },
 "Ambulance": {
  "hi": "Ambulance",
  "ar": "سيارة إسعاف",
  "ur": "Ambulance",
  "ms": "Ambulans"
 },
 "Please fix the highlighted fields": {
  "hi": "चिह्नित field ठीक करें",
  "ar": "يرجى تصحيح الحقول المميزة",
  "ur": "نشاندہی شدہ field درست کریں",
  "ms": "Sila betulkan medan yang ditandakan"
 },
 "Network problem — retry or call 999": {
  "hi": "Network समस्या — फिर कोशिश करें या 999 पर कॉल करें",
  "ar": "مشكلة في الشبكة — حاول مجدداً أو اتصل بـ 999",
  "ur": "Network مسئلہ — دوبارہ کوشش کریں یا 999 پر کال کریں",
  "ms": "Masalah rangkaian — cuba lagi atau hubungi 999"
 },
 "GPS not available — type the address": {
  "hi": "GPS उपलब्ध नहीं — पता लिखें",
  "ar": "GPS غير متاح — اكتب العنوان",
  "ur": "GPS دستیاب نہیں — پتہ لکھیں",
  "ms": "GPS tidak tersedia — taip alamat"
 },
 "Enter a valid 11-digit mobile": {
  "hi": "सही 11-अंकों का मोबाइल दें",
  "ar": "أدخل رقم جوال صحيحاً من 11 رقماً",
  "ur": "درست 11 ہندسوں کا موبائل دیں",
  "ms": "Masukkan nombor mudah alih 11 digit yang sah"
 },
 "Life at risk? Call 999 first — do not wait for online booking": {
  "hi": "जान को ख़तरा? पहले 999 पर कॉल करें — online बुकिंग का इंतज़ार न करें",
  "ar": "هل الحياة في خطر؟ اتصل بـ 999 أولاً — لا تنتظر الحجز عبر الإنترنت",
  "ur": "جان کو خطرہ؟ پہلے 999 پر کال کریں — online بکنگ کا انتظار نہ کریں",
  "ms": "Nyawa terancam? Hubungi 999 dahulu — jangan tunggu tempahan dalam talian"
 },
 "Verified providers & hospital fleets across all 64 districts. Fare shown upfront — no hidden cost.": {
  "hi": "सभी 64 ज़िलों में सत्यापित provider और hospital fleet। किराया पहले दिखाया जाता है — कोई छिपा खर्च नहीं।",
  "ar": "مقدمو خدمة موثقون وأساطيل مستشفيات في جميع المناطق الـ 64. الأجرة معروضة مسبقاً — بلا تكاليف خفية.",
  "ur": "تمام 64 اضلاع میں تصدیق شدہ provider اور hospital fleet۔ کرایہ پہلے دکھایا جاتا ہے — کوئی پوشیدہ خرچ نہیں۔",
  "ms": "Penyedia disahkan & armada hospital di semua 64 daerah. Tambang ditunjuk awal — tiada kos tersembunyi."
 },
 "Book": {
  "hi": "बुक करें",
  "ar": "احجز",
  "ur": "بک کریں",
  "ms": "Tempah"
 },
 "Verified ambulance": {
  "hi": "सत्यापित ambulance",
  "ar": "سيارة إسعاف موثقة",
  "ur": "تصدیق شدہ ambulance",
  "ms": "Ambulans disahkan"
 },
 "Live tracking": {
  "hi": "Live tracking",
  "ar": "التتبع المباشر",
  "ur": "Live tracking",
  "ms": "Penjejakan langsung"
 },
 "64 districts": {
  "hi": "64 ज़िले",
  "ar": "64 منطقة",
  "ur": "64 اضلاع",
  "ms": "64 daerah"
 },
 "No hidden cost": {
  "hi": "कोई छिपा खर्च नहीं",
  "ar": "لا تكاليف خفية",
  "ur": "کوئی پوشیدہ خرچ نہیں",
  "ms": "Tiada kos tersembunyi"
 },
 "Booking ID": {
  "hi": "Booking ID",
  "ar": "رقم الحجز",
  "ur": "Booking ID",
  "ms": "ID Tempahan"
 },
 "As soon as a verified ambulance accepts, driver name & number will appear here. Your booking is saved even if you close this page.": {
  "hi": "सत्यापित ambulance स्वीकार करते ही driver का नाम और नंबर यहाँ दिखेगा। यह page बंद करने पर भी आपकी बुकिंग सुरक्षित रहेगी।",
  "ar": "بمجرد قبول سيارة إسعاف موثقة، سيظهر اسم السائق ورقمه هنا. حجزك محفوظ حتى لو أغلقت هذه الصفحة.",
  "ur": "تصدیق شدہ ambulance قبول کرتے ہی driver کا نام اور نمبر یہاں دکھے گا۔ یہ page بند کرنے پر بھی آپ کی بکنگ محفوظ رہے گی۔",
  "ms": "Sebaik ambulans disahkan menerima, nama & nombor pemandu akan muncul di sini. Tempahan anda disimpan walaupun anda tutup halaman ini."
 },
 "No verified ambulance found right now. The control room will call your number to arrange one.": {
  "hi": "अभी कोई सत्यापित ambulance नहीं मिली। Control room आपके नंबर पर कॉल कर व्यवस्था करेगा।",
  "ar": "لم يتم العثور على سيارة إسعاف موثقة الآن. ستتصل غرفة التحكم برقمك للترتيب.",
  "ur": "ابھی کوئی تصدیق شدہ ambulance نہیں ملی۔ Control room آپ کے نمبر پر کال کر کے انتظام کرے گا۔",
  "ms": "Tiada ambulans disahkan ditemui sekarang. Bilik kawalan akan hubungi nombor anda untuk uruskan."
 },
 "Driver": {
  "hi": "Driver",
  "ar": "السائق",
  "ur": "Driver",
  "ms": "Pemandu"
 },
 "ETA": {
  "hi": "अनुमानित पहुँच समय",
  "ar": "الوقت المتوقع للوصول",
  "ur": "متوقع پہنچنے کا وقت",
  "ms": "Anggaran masa tiba"
 },
 "Updates": {
  "hi": "Update",
  "ar": "التحديثات",
  "ur": "Update",
  "ms": "Kemas kini"
 },
 "Tracking link copied": {
  "hi": "Tracking link copy हो गया",
  "ar": "تم نسخ رابط التتبع",
  "ur": "Tracking link copy ہو گیا",
  "ms": "Pautan penjejakan disalin"
 },
 "New booking": {
  "hi": "नई बुकिंग",
  "ar": "حجز جديد",
  "ur": "نئی بکنگ",
  "ms": "Tempahan baharu"
 },
 "Confirm booking": {
  "hi": "बुकिंग की पुष्टि करें",
  "ar": "تأكيد الحجز",
  "ur": "بکنگ کی تصدیق کریں",
  "ms": "Sahkan tempahan"
 },
 "Destination": {
  "hi": "गंतव्य",
  "ar": "الوجهة",
  "ur": "منزل",
  "ms": "Destinasi"
 },
 "Distance": {
  "hi": "दूरी",
  "ar": "المسافة",
  "ur": "فاصلہ",
  "ms": "Jarak"
 },
 "Base fare": {
  "hi": "मूल किराया",
  "ar": "الأجرة الأساسية",
  "ur": "بنیادی کرایہ",
  "ms": "Tambang asas"
 },
 "Extra": {
  "hi": "अतिरिक्त",
  "ar": "إضافي",
  "ur": "اضافی",
  "ms": "Tambahan"
 },
 "Final fare may vary slightly with actual distance. Toll/parking are extra — the driver must state the amount before starting, and the trip starts only if you agree.": {
  "hi": "वास्तविक दूरी से अंतिम किराया थोड़ा बदल सकता है। Toll/parking अतिरिक्त हैं — driver को शुरू करने से पहले राशि बतानी होगी, और यात्रा आपकी सहमति पर ही शुरू होगी।",
  "ar": "قد تختلف الأجرة النهائية قليلاً حسب المسافة الفعلية. الرسوم/مواقف السيارات إضافية — يجب على السائق ذكر المبلغ قبل البدء، ولا تبدأ الرحلة إلا بموافقتك.",
  "ur": "اصل فاصلے سے حتمی کرایہ تھوڑا بدل سکتا ہے۔ Toll/parking اضافی ہیں — driver کو شروع کرنے سے پہلے رقم بتانی ہوگی، اور سفر آپ کی رضامندی پر ہی شروع ہوگا۔",
  "ms": "Tambang akhir mungkin berubah sedikit mengikut jarak sebenar. Tol/parkir adalah tambahan — pemandu mesti nyatakan jumlah sebelum mula, dan perjalanan bermula hanya jika anda setuju."
 },
 "✅ Confirm & find ambulance": {
  "hi": "✅ पुष्टि कर ambulance खोजें",
  "ar": "✅ تأكيد والبحث عن سيارة إسعاف",
  "ur": "✅ تصدیق کر کے ambulance تلاش کریں",
  "ms": "✅ Sahkan & cari ambulans"
 },
 "e.g. Md. Rahim Uddin": {
  "hi": "जैसे Md. Rahim Uddin",
  "ar": "مثال: Md. Rahim Uddin",
  "ur": "جیسے Md. Rahim Uddin",
  "ms": "cth. Md. Rahim Uddin"
 },
 "Pickup district *": {
  "hi": "Pickup ज़िला *",
  "ar": "منطقة الاستلام *",
  "ur": "Pickup ضلع *",
  "ms": "Daerah pengambilan *"
 },
 "Same district": {
  "hi": "वही ज़िला",
  "ar": "نفس المنطقة",
  "ur": "وہی ضلع",
  "ms": "Daerah sama"
 },
 "House, road, area, landmark": {
  "hi": "मकान, सड़क, क्षेत्र, landmark",
  "ar": "المنزل، الطريق، المنطقة، المعلم",
  "ur": "مکان، سڑک، علاقہ، landmark",
  "ms": "Rumah, jalan, kawasan, mercu tanda"
 },
 "📍 Use my location": {
  "hi": "📍 मेरी location उपयोग करें",
  "ar": "📍 استخدم موقعي",
  "ur": "📍 میری location استعمال کریں",
  "ms": "📍 Gunakan lokasi saya"
 },
 "Address mentions another district — please check pickup district": {
  "hi": "पते में दूसरा ज़िला है — pickup ज़िला जाँचें",
  "ar": "العنوان يذكر منطقة أخرى — يرجى التحقق من منطقة الاستلام",
  "ur": "پتے میں دوسرا ضلع ہے — pickup ضلع چیک کریں",
  "ms": "Alamat menyebut daerah lain — sila semak daerah pengambilan"
 },
 "Hospital name": {
  "hi": "Hospital का नाम",
  "ar": "اسم المستشفى",
  "ur": "Hospital کا نام",
  "ms": "Nama hospital"
 },
 "Approx. distance (km) *": {
  "hi": "अनुमानित दूरी (km) *",
  "ar": "المسافة التقريبية (km) *",
  "ur": "تقریبی فاصلہ (km) *",
  "ms": "Anggaran jarak (km) *"
 },
 "Patient condition": {
  "hi": "मरीज़ की स्थिति",
  "ar": "حالة المريض",
  "ur": "مریض کی حالت",
  "ms": "Keadaan pesakit"
 },
 "Time (leave empty for now)": {
  "hi": "समय (अभी के लिए खाली छोड़ें)",
  "ar": "الوقت (اتركه فارغاً للآن)",
  "ur": "وقت (ابھی کے لیے خالی چھوڑیں)",
  "ms": "Masa (kosongkan untuk sekarang)"
 },
 "Review & continue →": {
  "hi": "देखें और आगे बढ़ें →",
  "ar": "مراجعة ومتابعة →",
  "ur": "دیکھیں اور آگے بڑھیں →",
  "ms": "Semak & teruskan →"
 },
 "online verified ambulances": {
  "hi": "online सत्यापित ambulance",
  "ar": "سيارات إسعاف موثقة متاحة",
  "ur": "online تصدیق شدہ ambulance",
  "ms": "ambulans disahkan dalam talian"
 },
 "No online verified ambulance in this district right now. Send a booking and the control room will call to arrange one. In an emergency call": {
  "hi": "इस ज़िले में अभी कोई online सत्यापित ambulance नहीं। बुकिंग भेजें, control room कॉल कर व्यवस्था करेगा। आपात स्थिति में कॉल करें",
  "ar": "لا توجد سيارة إسعاف موثقة متاحة الآن في هذه المنطقة. أرسل حجزاً وستتصل غرفة التحكم للترتيب. في الطوارئ اتصل بـ",
  "ur": "اس ضلع میں ابھی کوئی online تصدیق شدہ ambulance نہیں۔ بکنگ بھیجیں، control room کال کر کے انتظام کرے گا۔ ہنگامی صورت میں کال کریں",
  "ms": "Tiada ambulans disahkan dalam talian di daerah ini sekarang. Hantar tempahan dan bilik kawalan akan hubungi untuk uruskan. Dalam kecemasan hubungi"
 },
 "Verified provider": {
  "hi": "सत्यापित provider",
  "ar": "مقدم خدمة موثق",
  "ur": "تصدیق شدہ provider",
  "ms": "Penyedia disahkan"
 },
 "District-specific fares set by admin will apply where available.": {
  "hi": "Admin द्वारा तय ज़िला-विशेष किराया उपलब्ध होने पर लागू होगा।",
  "ar": "تنطبق الأجور الخاصة بالمنطقة التي يحددها المسؤول حيثما توفرت.",
  "ur": "Admin کے مقرر کردہ ضلع مخصوص کرائے دستیاب ہونے پر لاگو ہوں گے۔",
  "ms": "Tambang khusus daerah ditetapkan admin akan terpakai jika tersedia."
 },
 "Search by mobile number": {
  "hi": "मोबाइल नंबर से खोजें",
  "ar": "ابحث برقم الجوال",
  "ur": "موبائل نمبر سے تلاش کریں",
  "ms": "Cari ikut nombor mudah alih"
 },
 "Bookings saved on this device will appear here.": {
  "hi": "इस device पर सुरक्षित बुकिंग यहाँ दिखेंगी।",
  "ar": "ستظهر الحجوزات المحفوظة على هذا الجهاز هنا.",
  "ur": "اس device پر محفوظ بکنگز یہاں دکھیں گی۔",
  "ms": "Tempahan disimpan pada peranti ini akan muncul di sini."
 },
 "Nurses, caregivers, physiotherapists, doctors, agencies & hospital partners — work across Bangladesh after verification, with clear accounts.": {
  "hi": "Nurse, caregiver, physiotherapist, doctor, agency और hospital partner — सत्यापन के बाद पूरे Bangladesh में काम करें, स्पष्ट हिसाब के साथ।",
  "ar": "الممرضون ومقدمو الرعاية وأخصائيو العلاج الطبيعي والأطباء والوكالات وشركاء المستشفيات — اعملوا في أنحاء Bangladesh بعد التحقق، بحسابات واضحة.",
  "ur": "Nurse، caregiver، physiotherapist، doctor، agency اور hospital partner — تصدیق کے بعد پورے Bangladesh میں کام کریں، واضح حساب کے ساتھ۔",
  "ms": "Jururawat, penjaga, ahli fisioterapi, doktor, agensi & rakan hospital — bekerja di seluruh Bangladesh selepas pengesahan, dengan akaun jelas."
 },
 "Completed": {
  "hi": "पूर्ण",
  "ar": "مكتمل",
  "ur": "مکمل",
  "ms": "Selesai"
 },
 "⚠️ Document/registration expired — renew before going online.": {
  "hi": "⚠️ Document/registration expire हो गया — online होने से पहले renew करें।",
  "ar": "⚠️ انتهت صلاحية المستند/التسجيل — جدّد قبل الاتصال.",
  "ur": "⚠️ Document/registration expire ہو گیا — online ہونے سے پہلے renew کریں۔",
  "ms": "⚠️ Dokumen/pendaftaran tamat tempoh — perbaharui sebelum dalam talian."
 },
 "Go online": {
  "hi": "Online हों",
  "ar": "اتصل الآن",
  "ur": "Online ہوں",
  "ms": "Pergi dalam talian"
 },
 "Renewed registration expiry": {
  "hi": "नवीनीकृत registration expiry",
  "ar": "انتهاء التسجيل المجدّد",
  "ur": "تجدید شدہ registration expiry",
  "ms": "Tarikh luput pendaftaran diperbaharui"
 },
 "Provider ID removed from this device.": {
  "hi": "Provider ID इस device से हटाया गया।",
  "ar": "تمت إزالة Provider ID من هذا الجهاز.",
  "ur": "Provider ID اس device سے ہٹایا گیا۔",
  "ms": "ID Penyedia dialih keluar dari peranti ini."
 },
 "Earned (completed)": {
  "hi": "कमाया (पूर्ण)",
  "ar": "المكتسب (المكتمل)",
  "ur": "کمایا (مکمل)",
  "ms": "Diperoleh (selesai)"
 },
 "Payout due": {
  "hi": "Payout बकाया",
  "ar": "الدفعة المستحقة",
  "ur": "Payout واجب الادا",
  "ms": "Bayaran tertunggak"
 },
 "Weekly off": {
  "hi": "साप्ताहिक छुट्टी",
  "ar": "العطلة الأسبوعية",
  "ur": "ہفتہ وار چھٹی",
  "ms": "Cuti mingguan"
 },
 "My bookings & visits": {
  "hi": "मेरी बुकिंग और visit",
  "ar": "حجوزاتي وزياراتي",
  "ur": "میری بکنگز اور visit",
  "ms": "Tempahan & lawatan saya"
 },
 "On the way": {
  "hi": "रास्ते में हूँ",
  "ar": "في الطريق",
  "ur": "راستے میں ہوں",
  "ms": "Dalam perjalanan"
 },
 "Enter family check-in OTP": {
  "hi": "परिवार check-in OTP डालें",
  "ar": "أدخل OTP تسجيل وصول العائلة",
  "ur": "خاندان check-in OTP درج کریں",
  "ms": "Masukkan OTP daftar masuk keluarga"
 },
 "Visit checklist (what was done)": {
  "hi": "Visit checklist (क्या किया गया)",
  "ar": "قائمة فحص الزيارة (ما تم)",
  "ur": "Visit checklist (کیا کیا گیا)",
  "ms": "Senarai semak lawatan (apa yang dibuat)"
 },
 "Complete with checklist": {
  "hi": "Checklist के साथ पूर्ण करें",
  "ar": "إكمال مع قائمة الفحص",
  "ur": "Checklist کے ساتھ مکمل کریں",
  "ms": "Selesaikan dengan senarai semak"
 },
 "No bookings yet. Once approved and online, matched bookings appear here.": {
  "hi": "अभी कोई बुकिंग नहीं। Approve होकर online होने पर matched बुकिंग यहाँ दिखेंगी।",
  "ar": "لا حجوزات بعد. بعد الموافقة والاتصال، ستظهر الحجوزات المطابقة هنا.",
  "ur": "ابھی کوئی بکنگ نہیں۔ Approve ہو کر online ہونے پر matched بکنگز یہاں دکھیں گی۔",
  "ms": "Belum ada tempahan. Selepas diluluskan dan dalam talian, tempahan sepadan muncul di sini."
 },
 "No one goes online without NID, registration & reference verification.": {
  "hi": "NID, registration और reference सत्यापन के बिना कोई online नहीं होता।",
  "ar": "لا أحد يتصل دون التحقق من NID والتسجيل والمراجع.",
  "ur": "NID، registration اور reference تصدیق کے بغیر کوئی online نہیں ہوتا۔",
  "ms": "Tiada siapa dalam talian tanpa pengesahan NID, pendaftaran & rujukan."
 },
 "Mobile (own name)": {
  "hi": "मोबाइल (अपने नाम पर)",
  "ar": "الجوال (بالاسم الشخصي)",
  "ur": "موبائل (اپنے نام پر)",
  "ms": "Mudah alih (nama sendiri)"
 },
 "Model": {
  "hi": "Model",
  "ar": "النموذج",
  "ur": "Model",
  "ms": "Model"
 },
 "Tshastho own team (future)": {
  "hi": "Tshastho अपनी team (भविष्य)",
  "ar": "فريق Tshastho الخاص (مستقبلاً)",
  "ur": "Tshastho اپنی team (مستقبل)",
  "ms": "Pasukan sendiri Tshastho (masa depan)"
 },
 "Registration no. (nurse/BMDC/physio)": {
  "hi": "Registration नं. (nurse/BMDC/physio)",
  "ar": "رقم التسجيل (nurse/BMDC/physio)",
  "ur": "Registration نمبر (nurse/BMDC/physio)",
  "ms": "No. pendaftaran (nurse/BMDC/physio)"
 },
 "Gender": {
  "hi": "लिंग",
  "ar": "الجنس",
  "ur": "جنس",
  "ms": "Jantina"
 },
 "Skills": {
  "hi": "कौशल",
  "ar": "المهارات",
  "ur": "مہارتیں",
  "ms": "Kemahiran"
 },
 "Registration expiry (nurse/doctor/physio)": {
  "hi": "Registration expiry (nurse/doctor/physio)",
  "ar": "انتهاء التسجيل (nurse/doctor/physio)",
  "ur": "Registration expiry (nurse/doctor/physio)",
  "ms": "Tarikh luput pendaftaran (nurse/doctor/physio)"
 },
 "Submit registration — approval after verification": {
  "hi": "Registration भेजें — सत्यापन के बाद approval",
  "ar": "إرسال التسجيل — الموافقة بعد التحقق",
  "ur": "Registration بھیجیں — تصدیق کے بعد approval",
  "ms": "Hantar pendaftaran — kelulusan selepas pengesahan"
 },
 "Provider ID / mobile": {
  "hi": "Provider ID / मोबाइल",
  "ar": "Provider ID / الجوال",
  "ur": "Provider ID / موبائل",
  "ms": "ID Penyedia / mudah alih"
 },
 "Scope of practice": {
  "hi": "कार्य-क्षेत्र",
  "ar": "نطاق الممارسة",
  "ur": "دائرہ کار",
  "ms": "Skop amalan"
 },
 "Supervisor review for first 5 visits; low ratings mean retraining or suspension.": {
  "hi": "पहली 5 visit पर supervisor review; कम rating पर retraining या suspension।",
  "ar": "مراجعة المشرف لأول 5 زيارات؛ التقييمات المنخفضة تعني إعادة تدريب أو إيقافاً.",
  "ur": "پہلی 5 visit پر supervisor review؛ کم rating پر retraining یا suspension۔",
  "ms": "Semakan penyelia untuk 5 lawatan pertama; penilaian rendah bermakna latihan semula atau penggantungan."
 },
 "📍 Live location sent — patient can see it in tracking": {
  "hi": "📍 Live location भेजी गई — मरीज़ tracking में देख सकता है",
  "ar": "📍 تم إرسال الموقع المباشر — يمكن للمريض رؤيته في التتبع",
  "ur": "📍 Live location بھیجی گئی — مریض tracking میں دیکھ سکتا ہے",
  "ms": "📍 Lokasi langsung dihantar — pesakit boleh lihat dalam penjejakan"
 },
 "Ambulance Provider / Hospital Fleet": {
  "hi": "Ambulance Provider / Hospital Fleet",
  "ar": "مقدم سيارة إسعاف / أسطول مستشفى",
  "ur": "Ambulance Provider / Hospital Fleet",
  "ms": "Penyedia Ambulans / Armada Hospital"
 },
 "← Patient booking": {
  "hi": "← मरीज़ बुकिंग",
  "ar": "← حجز المريض",
  "ur": "← مریض بکنگ",
  "ms": "← Tempahan pesakit"
 },
 "(save it — needed to add ambulances and go online)": {
  "hi": "(सुरक्षित रखें — ambulance जोड़ने और online होने के लिए चाहिए)",
  "ar": "(احفظه — لازم لإضافة سيارات الإسعاف والاتصال)",
  "ur": "(محفوظ رکھیں — ambulance شامل کرنے اور online ہونے کے لیے چاہیے)",
  "ms": "(simpan — perlu untuk tambah ambulans dan dalam talian)"
 },
 "Company / Hospital name *": {
  "hi": "Company / Hospital का नाम *",
  "ar": "اسم الشركة / المستشفى *",
  "ur": "Company / Hospital کا نام *",
  "ms": "Nama syarikat / hospital *"
 },
 "District *": {
  "hi": "ज़िला *",
  "ar": "المنطقة *",
  "ur": "ضلع *",
  "ms": "Daerah *"
 },
 "Address": {
  "hi": "पता",
  "ar": "العنوان",
  "ur": "پتہ",
  "ms": "Alamat"
 },
 "After admin verifies your licence, your ambulances appear online to patients. False information will close the account.": {
  "hi": "Admin आपके licence का सत्यापन करे तो आपकी ambulance मरीज़ों को online दिखेंगी। गलत जानकारी से account बंद होगा।",
  "ar": "بعد تحقق المسؤول من ترخيصك، ستظهر سيارات الإسعاف للمرضى عبر الإنترنت. المعلومات الخاطئة ستغلق الحساب.",
  "ur": "Admin آپ کے licence کی تصدیق کرے تو آپ کی ambulance مریضوں کو online دکھیں گی۔ غلط معلومات سے account بند ہوگا۔",
  "ms": "Selepas admin sahkan lesen anda, ambulans anda muncul dalam talian kepada pesakit. Maklumat palsu akan tutup akaun."
 },
 "Registration number *": {
  "hi": "Registration नंबर *",
  "ar": "رقم التسجيل *",
  "ur": "Registration نمبر *",
  "ms": "Nombor pendaftaran *"
 },
 "Driver name *": {
  "hi": "Driver का नाम *",
  "ar": "اسم السائق *",
  "ur": "Driver کا نام *",
  "ms": "Nama pemandu *"
 },
 "Add ambulance": {
  "hi": "Ambulance जोड़ें",
  "ar": "إضافة سيارة إسعاف",
  "ur": "Ambulance شامل کریں",
  "ms": "Tambah ambulans"
 },
 "Register first or enter your Provider ID.": {
  "hi": "पहले register करें या अपना Provider ID डालें।",
  "ar": "سجّل أولاً أو أدخل Provider ID الخاص بك.",
  "ur": "پہلے register کریں یا اپنا Provider ID درج کریں۔",
  "ms": "Daftar dahulu atau masukkan ID Penyedia anda."
 },
 "⚠️ Fitness/insurance expired — renew to go online/get bookings": {
  "hi": "⚠️ Fitness/insurance expire हो गया — online होने/बुकिंग पाने के लिए renew करें",
  "ar": "⚠️ انتهت صلاحية الفحص/التأمين — جدّد للاتصال/الحصول على حجوزات",
  "ur": "⚠️ Fitness/insurance expire ہو گیا — online ہونے/بکنگ پانے کے لیے renew کریں",
  "ms": "⚠️ Kecergasan/insurans tamat tempoh — perbaharui untuk dalam talian/dapat tempahan"
 },
 "Renew expiry": {
  "hi": "Expiry renew करें",
  "ar": "تجديد الانتهاء",
  "ur": "Expiry renew کریں",
  "ms": "Perbaharui tarikh luput"
 },
 "When auto-assigned, the patient can call the driver directly. On COMPLETED, fare − commission = your net in the admin panel.": {
  "hi": "Auto-assign होने पर मरीज़ driver को सीधे कॉल कर सकता है। COMPLETED पर, किराया − commission = admin panel में आपका net।",
  "ar": "عند التعيين التلقائي، يمكن للمريض الاتصال بالسائق مباشرة. عند COMPLETED، الأجرة − العمولة = صافيك في لوحة المسؤول.",
  "ur": "Auto-assign ہونے پر مریض driver کو براہ راست کال کر سکتا ہے۔ COMPLETED پر، کرایہ − commission = admin panel میں آپ کا net۔",
  "ms": "Apabila ditetapkan automatik, pesakit boleh hubungi pemandu terus. Pada COMPLETED, tambang − komisen = bersih anda dalam panel admin."
 },
 "All Bangladesh • 64 districts": {
  "hi": "पूरे बांग्लादेश • 64 ज़िले",
  "ar": "كل بنغلاديش • 64 منطقة",
  "ur": "پورا بنگلہ دیش • 64 اضلاع",
  "ms": "Seluruh Bangladesh • 64 daerah"
 },
 "Hospital-quality care in the peace of home — every provider verified, every taka accounted, every visit visible to family.": {
  "hi": "घर की शांति में अस्पताल जैसी देखभाल — हर प्रदाता सत्यापित, हर टके का हिसाब, हर विज़िट परिवार को दिखाई दे।",
  "ar": "رعاية بجودة المستشفى في هدوء المنزل — كل مقدم خدمة موثّق، وكل تاكا محسوب، وكل زيارة ظاهرة للعائلة.",
  "ur": "گھر کے سکون میں اسپتال جیسی دیکھ بھال — ہر فراہم کنندہ تصدیق شدہ، ہر ٹکے کا حساب، ہر وزٹ خاندان کو نظر آئے۔",
  "ms": "Penjagaan berkualiti hospital dalam ketenangan rumah — setiap penyedia disahkan, setiap taka diambil kira, setiap lawatan boleh dilihat keluarga."
 },
 "✓ Written care plan": {
  "hi": "✓ लिखित देखभाल योजना",
  "ar": "✓ خطة رعاية مكتوبة",
  "ur": "✓ تحریری نگہداشت کا منصوبہ",
  "ms": "✓ Pelan penjagaan bertulis"
 },
 "✓ Live family report": {
  "hi": "✓ परिवार के लिए लाइव रिपोर्ट",
  "ar": "✓ تقرير عائلي مباشر",
  "ur": "✓ خاندان کے لیے لائیو رپورٹ",
  "ms": "✓ Laporan keluarga secara langsung"
 },
 "Life at risk? Call 999 first": {
  "hi": "जान को ख़तरा? पहले 999 पर कॉल करें",
  "ar": "حياة في خطر؟ اتصل بـ 999 أولاً",
  "ur": "جان کو خطرہ؟ پہلے 999 پر کال کریں",
  "ms": "Nyawa berisiko? Hubungi 999 dahulu"
 },
 "1. Book": {
  "hi": "1. बुक करें",
  "ar": "1. احجز",
  "ur": "1. بک کریں",
  "ms": "1. Tempah"
 },
 "2. Verified provider": {
  "hi": "2. सत्यापित प्रदाता",
  "ar": "2. مقدم خدمة موثّق",
  "ur": "2. تصدیق شدہ فراہم کنندہ",
  "ms": "2. Penyedia disahkan"
 },
 "3. Live report": {
  "hi": "3. लाइव रिपोर्ट",
  "ar": "3. تقرير مباشر",
  "ur": "3. لائیو رپورٹ",
  "ms": "3. Laporan langsung"
 },
 "Your booking": {
  "hi": "आपकी बुकिंग",
  "ar": "حجزك",
  "ur": "آپ کی بکنگ",
  "ms": "Tempahan anda"
 },
 "Total": {
  "hi": "कुल",
  "ar": "المجموع",
  "ur": "کل",
  "ms": "Jumlah"
 },
 "Control room is finding a verified provider — we never show fake availability. Emergency: 999.": {
  "hi": "कंट्रोल रूम सत्यापित प्रदाता खोज रहा है — हम कभी नकली उपलब्धता नहीं दिखाते। आपातकाल: 999।",
  "ar": "غرفة التحكم تبحث عن مقدم خدمة موثّق — لا نعرض توفرًا وهميًا أبدًا. الطوارئ: 999.",
  "ur": "کنٹرول روم تصدیق شدہ فراہم کنندہ تلاش کر رہا ہے — ہم کبھی جعلی دستیابی نہیں دکھاتے۔ ایمرجنسی: 999۔",
  "ms": "Bilik kawalan sedang mencari penyedia disahkan — kami tidak pernah menunjukkan ketersediaan palsu. Kecemasan: 999."
 },
 "Family report": {
  "hi": "परिवार रिपोर्ट",
  "ar": "تقرير العائلة",
  "ur": "خاندانی رپورٹ",
  "ms": "Laporan keluarga"
 },
 "Cancel": {
  "hi": "रद्द करें",
  "ar": "إلغاء",
  "ur": "منسوخ کریں",
  "ms": "Batal"
 },
 "Complaint / Incident": {
  "hi": "शिकायत / घटना",
  "ar": "شكوى / حادثة",
  "ur": "شکایت / واقعہ",
  "ms": "Aduan / Insiden"
 },
 "Family share link": {
  "hi": "परिवार शेयर लिंक",
  "ar": "رابط مشاركة العائلة",
  "ur": "خاندان کے لیے شیئر لنک",
  "ms": "Pautan kongsi keluarga"
 },
 "Service": {
  "hi": "सेवा",
  "ar": "الخدمة",
  "ur": "خدمت",
  "ms": "Perkhidmatan"
 },
 "Mobile": {
  "hi": "मोबाइल",
  "ar": "الجوال",
  "ur": "موبائل",
  "ms": "Telefon bimbit"
 },
 "Myself": {
  "hi": "मैं स्वयं",
  "ar": "أنا نفسي",
  "ur": "میں خود",
  "ms": "Diri saya"
 },
 "Child": {
  "hi": "बच्चा",
  "ar": "طفل",
  "ur": "بچہ",
  "ms": "Anak"
 },
 "District": {
  "hi": "ज़िला",
  "ar": "المنطقة",
  "ur": "ضلع",
  "ms": "Daerah"
 },
 "Upazila / Area": {
  "hi": "उपज़िला / क्षेत्र",
  "ar": "أوبازيلا / المنطقة",
  "ur": "اپازیلا / علاقہ",
  "ms": "Upazila / Kawasan"
 },
 "Time": {
  "hi": "समय",
  "ar": "الوقت",
  "ur": "وقت",
  "ms": "Masa"
 },
 "Day shift": {
  "hi": "दिन की शिफ्ट",
  "ar": "وردية النهار",
  "ur": "دن کی شفٹ",
  "ms": "Syif siang"
 },
 "Any": {
  "hi": "कोई भी",
  "ar": "أي",
  "ur": "کوئی بھی",
  "ms": "Mana-mana"
 },
 "Male": {
  "hi": "पुरुष",
  "ar": "ذكر",
  "ur": "مرد",
  "ms": "Lelaki"
 },
 "Condition / special needs": {
  "hi": "स्थिति / विशेष ज़रूरतें",
  "ar": "الحالة / الاحتياجات الخاصة",
  "ur": "حالت / خاص ضروریات",
  "ms": "Keadaan / keperluan khas"
 },
 "(auto from time)": {
  "hi": "(समय से स्वतः)",
  "ar": "(تلقائي من الوقت)",
  "ur": "(وقت سے خودکار)",
  "ms": "(automatik daripada masa)"
 },
 "I called 999 / took emergency action": {
  "hi": "मैंने 999 पर कॉल किया / आपात कार्रवाई की",
  "ar": "اتصلت بـ 999 / اتخذت إجراءً طارئًا",
  "ur": "میں نے 999 پر کال کی / ہنگامی اقدام کیا",
  "ms": "Saya telah hubungi 999 / ambil tindakan kecemasan"
 },
 "Sending…": {
  "hi": "भेजा जा रहा है…",
  "ar": "جارٍ الإرسال…",
  "ur": "بھیجا جا رہا ہے…",
  "ms": "Menghantar…"
 },
 "Who comes": {
  "hi": "कौन आएगा",
  "ar": "من سيأتي",
  "ur": "کون آئے گا",
  "ms": "Siapa yang datang"
 },
 "Will not do": {
  "hi": "क्या नहीं करेंगे",
  "ar": "ما لن يفعله",
  "ur": "کیا نہیں کریں گے",
  "ms": "Perkara yang tidak dilakukan"
 },
 "Travel": {
  "hi": "यात्रा",
  "ar": "التنقل",
  "ur": "سفر",
  "ms": "Perjalanan"
 },
 "Verified providers": {
  "hi": "सत्यापित प्रदाता",
  "ar": "مقدمو خدمة موثّقون",
  "ur": "تصدیق شدہ فراہم کنندگان",
  "ms": "Penyedia disahkan"
 },
 "yrs": {
  "hi": "वर्ष",
  "ar": "سنوات",
  "ur": "سال",
  "ms": "tahun"
 },
 "My bookings": {
  "hi": "मेरी बुकिंग",
  "ar": "حجوزاتي",
  "ur": "میری بکنگز",
  "ms": "Tempahan saya"
 },
 "Find": {
  "hi": "खोजें",
  "ar": "ابحث",
  "ur": "تلاش کریں",
  "ms": "Cari"
 },
 "visit": {
  "hi": "विज़िट",
  "ar": "زيارة",
  "ur": "وزٹ",
  "ms": "lawatan"
 },
 "12 hrs": {
  "hi": "12 घंटे",
  "ar": "12 ساعة",
  "ur": "12 گھنٹے",
  "ms": "12 jam"
 },
 "Safety promise": {
  "hi": "सुरक्षा का वादा",
  "ar": "وعد السلامة",
  "ur": "حفاظت کا وعدہ",
  "ms": "Janji keselamatan"
 },
 "Doctors": {
  "hi": "डॉक्टर",
  "ar": "الأطباء",
  "ur": "ڈاکٹرز",
  "ms": "Doktor"
 },
 "Pharmacy": {
  "hi": "फ़ार्मेसी",
  "ar": "الصيدلية",
  "ur": "فارمیسی",
  "ms": "Farmasi"
 },
 "Blood Bank": {
  "hi": "ब्लड बैंक",
  "ar": "بنك الدم",
  "ur": "بلڈ بینک",
  "ms": "Bank Darah"
 },
 "Showing your existing active booking — no duplicate created.": {
  "hi": "आपकी मौजूदा सक्रिय बुकिंग दिखाई जा रही है — कोई डुप्लिकेट नहीं बनाया गया।",
  "ar": "نعرض حجزك النشط الحالي — لم يتم إنشاء حجز مكرر.",
  "ur": "آپ کی موجودہ فعال بکنگ دکھائی جا رہی ہے — کوئی نقل نہیں بنائی گئی۔",
  "ms": "Menunjukkan tempahan aktif sedia ada anda — tiada pendua dibuat."
 },
 "Cancel this booking?": {
  "hi": "यह बुकिंग रद्द करें?",
  "ar": "إلغاء هذا الحجز؟",
  "ur": "یہ بکنگ منسوخ کریں؟",
  "ms": "Batalkan tempahan ini?"
 },
 "Location permission denied — just type the address.": {
  "hi": "लोकेशन अनुमति नहीं मिली — बस पता लिख दें।",
  "ar": "تم رفض إذن الموقع — اكتب العنوان فقط.",
  "ur": "مقام کی اجازت نہیں ملی — بس پتہ لکھ دیں۔",
  "ms": "Kebenaran lokasi ditolak — taip alamat sahaja."
 },
 "No previous booking found for this number": {
  "hi": "इस नंबर के लिए पिछली बुकिंग नहीं मिली",
  "ar": "لم يتم العثور على حجز سابق لهذا الرقم",
  "ur": "اس نمبر کے لیے پچھلی بکنگ نہیں ملی",
  "ms": "Tiada tempahan terdahulu ditemui untuk nombor ini"
 },
 "Ambulance Booking": {
  "hi": "एम्बुलेंस बुकिंग",
  "ar": "حجز سيارة إسعاف",
  "ur": "ایمبولینس بکنگ",
  "ms": "Tempahan Ambulans"
 },
 "Provider / Hospital Fleet": {
  "hi": "प्रदाता / अस्पताल फ्लीट",
  "ar": "مقدم الخدمة / أسطول المستشفى",
  "ur": "فراہم کنندہ / اسپتال فلیٹ",
  "ms": "Penyedia / Armada Hospital"
 },
 "District, address & type — fare shown upfront": {
  "hi": "ज़िला, पता और प्रकार — किराया पहले ही दिखेगा",
  "ar": "المنطقة والعنوان والنوع — الأجرة معروضة مسبقًا",
  "ur": "ضلع، پتہ اور قسم — کرایہ پہلے ہی دکھایا جائے گا",
  "ms": "Daerah, alamat & jenis — tambang ditunjukkan awal"
 },
 "A licence-verified provider or hospital fleet is assigned": {
  "hi": "लाइसेंस-सत्यापित प्रदाता या अस्पताल फ्लीट नियुक्त किया जाता है",
  "ar": "يتم تعيين مقدم خدمة موثّق الترخيص أو أسطول مستشفى",
  "ur": "لائسنس تصدیق شدہ فراہم کنندہ یا اسپتال فلیٹ مقرر کیا جاتا ہے",
  "ms": "Penyedia berlesen disahkan atau armada hospital ditugaskan"
 },
 "Driver name, number & location — anytime with booking ID": {
  "hi": "ड्राइवर का नाम, नंबर और लोकेशन — बुकिंग ID से कभी भी",
  "ar": "اسم السائق ورقمه وموقعه — في أي وقت برقم الحجز",
  "ur": "ڈرائیور کا نام، نمبر اور مقام — بکنگ ID سے کسی بھی وقت",
  "ms": "Nama, nombor & lokasi pemandu — bila-bila masa dengan ID tempahan"
 },
 "7 ambulance types": {
  "hi": "7 प्रकार की एम्बुलेंस",
  "ar": "7 أنواع سيارات إسعاف",
  "ur": "ایمبولینس کی 7 اقسام",
  "ms": "7 jenis ambulans"
 },
 "No charge on booking": {
  "hi": "बुकिंग पर कोई शुल्क नहीं",
  "ar": "لا رسوم عند الحجز",
  "ur": "بکنگ پر کوئی چارج نہیں",
  "ms": "Tiada caj semasa tempahan"
 },
 "Estimated fare": {
  "hi": "अनुमानित किराया",
  "ar": "الأجرة التقديرية",
  "ur": "تخمینی کرایہ",
  "ms": "Tambang anggaran"
 },
 "Taking long — call 999 now": {
  "hi": "देर हो रही है — अभी 999 पर कॉल करें",
  "ar": "يستغرق وقتًا طويلاً — اتصل بـ 999 الآن",
  "ur": "دیر ہو رہی ہے — ابھی 999 پر کال کریں",
  "ms": "Mengambil masa lama — hubungi 999 sekarang"
 },
 "Call now": {
  "hi": "अभी कॉल करें",
  "ar": "اتصل الآن",
  "ur": "ابھی کال کریں",
  "ms": "Hubungi sekarang"
 },
 "See ambulance live location": {
  "hi": "एम्बुलेंस की लाइव लोकेशन देखें",
  "ar": "شاهد موقع سيارة الإسعاف المباشر",
  "ur": "ایمبولینس کا لائیو مقام دیکھیں",
  "ms": "Lihat lokasi langsung ambulans"
 },
 "min": {
  "hi": "मिनट",
  "ar": "دقيقة",
  "ur": "منٹ",
  "ms": "min"
 },
 "Cancel booking": {
  "hi": "बुकिंग रद्द करें",
  "ar": "إلغاء الحجز",
  "ur": "بکنگ منسوخ کریں",
  "ms": "Batalkan tempahan"
 },
 "Share tracking link": {
  "hi": "ट्रैकिंग लिंक शेयर करें",
  "ar": "مشاركة رابط التتبع",
  "ur": "ٹریکنگ لنک شیئر کریں",
  "ms": "Kongsi pautan penjejakan"
 },
 "How was the service?": {
  "hi": "सेवा कैसी थी?",
  "ar": "كيف كانت الخدمة؟",
  "ur": "خدمت کیسی تھی؟",
  "ms": "Bagaimana perkhidmatannya?"
 },
 "Patient": {
  "hi": "मरीज़",
  "ar": "المريض",
  "ur": "مریض",
  "ms": "Pesakit"
 },
 "Type": {
  "hi": "प्रकार",
  "ar": "النوع",
  "ur": "قسم",
  "ms": "Jenis"
 },
 "Now": {
  "hi": "अभी",
  "ar": "الآن",
  "ur": "ابھی",
  "ms": "Sekarang"
 },
 "included": {
  "hi": "शामिल",
  "ar": "مشمول",
  "ur": "شامل",
  "ms": "termasuk"
 },
 "Total estimated fare": {
  "hi": "कुल अनुमानित किराया",
  "ar": "إجمالي الأجرة التقديرية",
  "ur": "کل تخمینی کرایہ",
  "ms": "Jumlah tambang anggaran"
 },
 "← Edit": {
  "hi": "← बदलें",
  "ar": "← تعديل",
  "ur": "← ترمیم کریں",
  "ms": "← Edit"
 },
 "Patient name *": {
  "hi": "मरीज़ का नाम *",
  "ar": "اسم المريض *",
  "ur": "مریض کا نام *",
  "ms": "Nama pesakit *"
 },
 "Mobile number *": {
  "hi": "मोबाइल नंबर *",
  "ar": "رقم الجوال *",
  "ur": "موبائل نمبر *",
  "ms": "Nombor telefon bimbit *"
 },
 "Destination district": {
  "hi": "गंतव्य ज़िला",
  "ar": "منطقة الوجهة",
  "ur": "منزل کا ضلع",
  "ms": "Daerah destinasi"
 },
 "Pickup address *": {
  "hi": "पिकअप पता *",
  "ar": "عنوان الاستلام *",
  "ur": "پک اپ پتہ *",
  "ms": "Alamat pengambilan *"
 },
 "Finding location…": {
  "hi": "लोकेशन खोजी जा रही है…",
  "ar": "جارٍ تحديد الموقع…",
  "ur": "مقام تلاش کیا جا رہا ہے…",
  "ms": "Mencari lokasi…"
 },
 "View pickup on map": {
  "hi": "मानचित्र पर पिकअप देखें",
  "ar": "عرض الاستلام على الخريطة",
  "ur": "نقشے پر پک اپ دیکھیں",
  "ms": "Lihat pengambilan pada peta"
 },
 "Destination hospital *": {
  "hi": "गंतव्य अस्पताल *",
  "ar": "مستشفى الوجهة *",
  "ur": "منزل کا اسپتال *",
  "ms": "Hospital destinasi *"
 },
 "Ambulance type *": {
  "hi": "एम्बुलेंस का प्रकार *",
  "ar": "نوع سيارة الإسعاف *",
  "ur": "ایمبولینس کی قسم *",
  "ms": "Jenis ambulans *"
 },
 "Auto-estimated from districts — edit if you know the real distance": {
  "hi": "ज़िलों से स्वतः अनुमान — असली दूरी पता हो तो बदलें",
  "ar": "تقدير تلقائي من المناطق — عدّل إذا كنت تعرف المسافة الحقيقية",
  "ur": "اضلاع سے خودکار تخمینہ — اصل فاصلہ معلوم ہو تو تبدیل کریں",
  "ms": "Anggaran automatik daripada daerah — edit jika anda tahu jarak sebenar"
 },
 "Oxygen / stretcher / attendant needed?": {
  "hi": "ऑक्सीजन / स्ट्रेचर / सहायक चाहिए?",
  "ar": "هل تحتاج أكسجين / نقالة / مرافق؟",
  "ur": "آکسیجن / اسٹریچر / معاون چاہیے؟",
  "ms": "Perlu oksigen / pengusung / pengiring?"
 },
 "For advance bookings, an ambulance is assigned from 1 hour before pickup.": {
  "hi": "अग्रिम बुकिंग के लिए, पिकअप से 1 घंटे पहले एम्बुलेंस नियुक्त की जाती है।",
  "ar": "للحجوزات المسبقة، يتم تعيين سيارة إسعاف قبل ساعة من الاستلام.",
  "ur": "پیشگی بکنگ کے لیے، پک اپ سے 1 گھنٹہ پہلے ایمبولینس مقرر کی جاتی ہے۔",
  "ms": "Untuk tempahan awal, ambulans ditugaskan 1 jam sebelum pengambilan."
 },
 "No charge on booking — pay the driver after confirmation.": {
  "hi": "बुकिंग पर कोई शुल्क नहीं — पुष्टि के बाद ड्राइवर को भुगतान करें।",
  "ar": "لا رسوم عند الحجز — ادفع للسائق بعد التأكيد.",
  "ur": "بکنگ پر کوئی چارج نہیں — تصدیق کے بعد ڈرائیور کو ادائیگی کریں۔",
  "ms": "Tiada caj semasa tempahan — bayar pemandu selepas pengesahan."
 },
 "Select a district to see available ambulances": {
  "hi": "उपलब्ध एम्बुलेंस देखने के लिए ज़िला चुनें",
  "ar": "اختر منطقة لعرض سيارات الإسعاف المتاحة",
  "ur": "دستیاب ایمبولینس دیکھنے کے لیے ضلع منتخب کریں",
  "ms": "Pilih daerah untuk melihat ambulans yang tersedia"
 },
 "Hospital fleet": {
  "hi": "अस्पताल फ्लीट",
  "ar": "أسطول المستشفى",
  "ur": "اسپتال فلیٹ",
  "ms": "Armada hospital"
 },
 "Fare chart": {
  "hi": "किराया चार्ट",
  "ar": "جدول الأجرة",
  "ur": "کرایہ چارٹ",
  "ms": "Carta tambang"
 },
 "My bookings / Previous bookings": {
  "hi": "मेरी बुकिंग / पिछली बुकिंग",
  "ar": "حجوزاتي / الحجوزات السابقة",
  "ur": "میری بکنگز / پچھلی بکنگز",
  "ms": "Tempahan saya / Tempahan terdahulu"
 },
 "Search": {
  "hi": "खोजें",
  "ar": "بحث",
  "ur": "تلاش کریں",
  "ms": "Cari"
 },
 "Home Care Provider": {
  "hi": "होम केयर प्रदाता",
  "ar": "مقدم الرعاية المنزلية",
  "ur": "ہوم کیئر فراہم کنندہ",
  "ms": "Penyedia Penjagaan Rumah"
 },
 "Patient page": {
  "hi": "मरीज़ पेज",
  "ar": "صفحة المريض",
  "ur": "مریض کا صفحہ",
  "ms": "Halaman pesakit"
 },
 "⚠️ Documents expire within 30 days — renew early.": {
  "hi": "⚠️ दस्तावेज़ 30 दिनों में समाप्त होंगे — जल्द नवीनीकरण करें।",
  "ar": "⚠️ تنتهي المستندات خلال 30 يومًا — جدّد مبكرًا.",
  "ur": "⚠️ دستاویزات 30 دنوں میں ختم ہوں گے — جلد تجدید کریں۔",
  "ms": "⚠️ Dokumen tamat tempoh dalam 30 hari — perbaharui awal."
 },
 "Go offline": {
  "hi": "ऑफ़लाइन जाएं",
  "ar": "الانتقال إلى وضع عدم الاتصال",
  "ur": "آف لائن جائیں",
  "ms": "Pergi luar talian"
 },
 "Renewed document expiry": {
  "hi": "नवीनीकृत दस्तावेज़ समाप्ति",
  "ar": "انتهاء المستند المجدّد",
  "ur": "تجدید شدہ دستاویز کی میعاد ختم",
  "ms": "Tamat tempoh dokumen diperbaharui"
 },
 "Save renewed expiry": {
  "hi": "नवीनीकृत समाप्ति सहेजें",
  "ar": "حفظ الانتهاء المجدّد",
  "ur": "تجدید شدہ میعاد محفوظ کریں",
  "ms": "Simpan tamat tempoh diperbaharui"
 },
 "Forget me on this device": {
  "hi": "इस डिवाइस पर मुझे भूल जाएं",
  "ar": "انسني على هذا الجهاز",
  "ur": "اس ڈیوائس پر مجھے بھول جائیں",
  "ms": "Lupakan saya pada peranti ini"
 },
 "Paid": {
  "hi": "भुगतान हो गया",
  "ar": "مدفوع",
  "ur": "ادا شدہ",
  "ms": "Dibayar"
 },
 "Availability (e.g. 8am–8pm)": {
  "hi": "उपलब्धता (जैसे 8am–8pm)",
  "ar": "التوفر (مثال: 8am–8pm)",
  "ur": "دستیابی (مثلاً 8am–8pm)",
  "ms": "Ketersediaan (cth. 8am–8pm)"
 },
 "Save roster": {
  "hi": "रोस्टर सहेजें",
  "ar": "حفظ الجدول",
  "ur": "روسٹر محفوظ کریں",
  "ms": "Simpan jadual tugas"
 },
 "your payable": {
  "hi": "आपको देय राशि",
  "ar": "مستحقاتك",
  "ur": "آپ کے واجب الوصول",
  "ms": "jumlah perlu dibayar kepada anda"
 },
 "Arrived": {
  "hi": "पहुँच गया",
  "ar": "وصلت",
  "ur": "پہنچ گیا",
  "ms": "Telah tiba"
 },
 "Start care with OTP": {
  "hi": "OTP से देखभाल शुरू करें",
  "ar": "ابدأ الرعاية بـ OTP",
  "ur": "OTP سے دیکھ بھال شروع کریں",
  "ms": "Mulakan penjagaan dengan OTP"
 },
 "Family report (today's condition)": {
  "hi": "परिवार रिपोर्ट (आज की स्थिति)",
  "ar": "تقرير العائلة (حالة اليوم)",
  "ur": "خاندانی رپورٹ (آج کی حالت)",
  "ms": "Laporan keluarga (keadaan hari ini)"
 },
 "Incident/safety report": {
  "hi": "घटना/सुरक्षा रिपोर्ट",
  "ar": "تقرير الحادثة/السلامة",
  "ur": "واقعہ/حفاظتی رپورٹ",
  "ms": "Laporan insiden/keselamatan"
 },
 "Provider registration": {
  "hi": "प्रदाता पंजीकरण",
  "ar": "تسجيل مقدم الخدمة",
  "ur": "فراہم کنندہ رجسٹریشن",
  "ms": "Pendaftaran penyedia"
 },
 "Name": {
  "hi": "नाम",
  "ar": "الاسم",
  "ur": "نام",
  "ms": "Nama"
 },
 "Role": {
  "hi": "भूमिका",
  "ar": "الدور",
  "ur": "کردار",
  "ms": "Peranan"
 },
 "Independent provider": {
  "hi": "स्वतंत्र प्रदाता",
  "ar": "مقدم خدمة مستقل",
  "ur": "آزاد فراہم کنندہ",
  "ms": "Penyedia bebas"
 },
 "Upazila / service area": {
  "hi": "उपज़िला / सेवा क्षेत्र",
  "ar": "أوبازيلا / منطقة الخدمة",
  "ur": "اپازیلا / خدمتی علاقہ",
  "ms": "Upazila / kawasan perkhidmatan"
 },
 "Experience (years)": {
  "hi": "अनुभव (वर्ष)",
  "ar": "الخبرة (سنوات)",
  "ur": "تجربہ (سال)",
  "ms": "Pengalaman (tahun)"
 },
 "Select": {
  "hi": "चुनें",
  "ar": "اختر",
  "ur": "منتخب کریں",
  "ms": "Pilih"
 },
 "Document expiry": {
  "hi": "दस्तावेज़ समाप्ति",
  "ar": "انتهاء المستند",
  "ur": "دستاویز کی میعاد ختم",
  "ms": "Tamat tempoh dokumen"
 },
 "I accept the code of conduct, privacy & safeguarding; I will never ask for patient photos/videos, money or OTP.": {
  "hi": "मैं आचार संहिता, गोपनीयता और सुरक्षा स्वीकार करता हूँ; मैं कभी मरीज़ की फ़ोटो/वीडियो, पैसे या OTP नहीं मांगूँगा।",
  "ar": "أوافق على مدونة السلوك والخصوصية والحماية؛ ولن أطلب أبدًا صور/فيديوهات المريض أو المال أو OTP.",
  "ur": "میں ضابطہ اخلاق، رازداری اور تحفظ قبول کرتا ہوں؛ میں کبھی مریض کی تصاویر/ویڈیوز، رقم یا OTP نہیں مانگوں گا۔",
  "ms": "Saya menerima kod tingkah laku, privasi & perlindungan; saya tidak akan meminta foto/video pesakit, wang atau OTP."
 },
 "Already registered?": {
  "hi": "पहले से पंजीकृत हैं?",
  "ar": "مسجل بالفعل؟",
  "ur": "پہلے سے رجسٹرڈ ہیں؟",
  "ms": "Sudah berdaftar?"
 },
 "Open": {
  "hi": "खोलें",
  "ar": "افتح",
  "ur": "کھولیں",
  "ms": "Buka"
 },
 "Caregiver: daily care & reminders — no injection/IV. Nurse: prescribed nursing procedures. Doctor: diagnosis & prescription with BMDC verification. 24-hour care means a 2-shift roster — never one person continuously.": {
  "hi": "देखभालकर्ता: रोज़ की देखभाल और याद दिलाना — इंजेक्शन/IV नहीं। नर्स: निर्धारित नर्सिंग प्रक्रियाएँ। डॉक्टर: BMDC सत्यापन के साथ निदान और पर्चा। 24 घंटे देखभाल का मतलब 2-शिफ्ट रोस्टर — कभी एक व्यक्ति लगातार नहीं।",
  "ar": "مقدم الرعاية: رعاية يومية وتذكيرات — لا حقن/IV. الممرضة: إجراءات تمريض موصوفة. الطبيب: تشخيص ووصفة مع تحقق BMDC. رعاية 24 ساعة تعني جدول ورديتين — أبدًا شخص واحد باستمرار.",
  "ur": "نگہداشت کنندہ: روزمرہ دیکھ بھال اور یاد دہانیاں — انجکشن/IV نہیں۔ نرس: تجویز کردہ نرسنگ طریقہ کار۔ ڈاکٹر: BMDC تصدیق کے ساتھ تشخیص اور نسخہ۔ 24 گھنٹے دیکھ بھال کا مطلب 2 شفٹ روسٹر — کبھی ایک شخص مسلسل نہیں۔",
  "ms": "Penjaga: penjagaan harian & peringatan — tiada suntikan/IV. Jururawat: prosedur kejururawatan yang dipreskripsikan. Doktor: diagnosis & preskripsi dengan pengesahan BMDC. Penjagaan 24 jam bermakna jadual 2 syif — tidak pernah seorang berterusan."
 },
 "No GPS on this device": {
  "hi": "इस डिवाइस पर GPS नहीं है",
  "ar": "لا يوجد GPS على هذا الجهاز",
  "ur": "اس ڈیوائس پر GPS نہیں ہے",
  "ms": "Tiada GPS pada peranti ini"
 },
 "Location permission denied": {
  "hi": "लोकेशन अनुमति अस्वीकृत",
  "ar": "تم رفض إذن الموقع",
  "ur": "مقام کی اجازت مسترد",
  "ms": "Kebenaran lokasi ditolak"
 },
 "Marketplace providers and hospital fleets in one system — Tshastho own fleet in future. Once your licence is verified you get online bookings; fare minus commission is yours.": {
  "hi": "मार्केटप्लेस प्रदाता और अस्पताल फ्लीट एक ही सिस्टम में — भविष्य में Tshastho की अपनी फ्लीट। लाइसेंस सत्यापित होते ही आपको ऑनलाइन बुकिंग मिलेगी; किराया घटा कमीशन आपका है।",
  "ar": "مقدمو السوق وأساطيل المستشفيات في نظام واحد — أسطول Tshastho الخاص في المستقبل. بمجرد التحقق من ترخيصك تحصل على حجوزات عبر الإنترنت؛ الأجرة ناقص العمولة لك.",
  "ur": "مارکیٹ پلیس فراہم کنندگان اور اسپتال فلیٹ ایک ہی نظام میں — مستقبل میں Tshastho کی اپنی فلیٹ۔ لائسنس تصدیق ہوتے ہی آپ کو آن لائن بکنگ ملے گی؛ کرایہ منہا کمیشن آپ کا ہے۔",
  "ms": "Penyedia pasaran dan armada hospital dalam satu sistem — armada sendiri Tshastho pada masa hadapan. Setelah lesen anda disahkan anda mendapat tempahan dalam talian; tambang tolak komisen adalah milik anda."
 },
 "Your Provider ID:": {
  "hi": "आपकी प्रदाता ID:",
  "ar": "معرف مقدم الخدمة الخاص بك:",
  "ur": "آپ کی فراہم کنندہ ID:",
  "ms": "ID Penyedia anda:"
 },
 "1. Provider registration": {
  "hi": "1. प्रदाता पंजीकरण",
  "ar": "1. تسجيل مقدم الخدمة",
  "ur": "1. فراہم کنندہ رجسٹریشن",
  "ms": "1. Pendaftaran penyedia"
 },
 "Mobile *": {
  "hi": "मोबाइल *",
  "ar": "الجوال *",
  "ur": "موبائل *",
  "ms": "Telefon bimbit *"
 },
 "Trade licence number *": {
  "hi": "ट्रेड लाइसेंस नंबर *",
  "ar": "رقم الرخصة التجارية *",
  "ur": "ٹریڈ لائسنس نمبر *",
  "ms": "Nombor lesen perdagangan *"
 },
 "Submit for verification": {
  "hi": "सत्यापन के लिए भेजें",
  "ar": "إرسال للتحقق",
  "ur": "تصدیق کے لیے جمع کرائیں",
  "ms": "Hantar untuk pengesahan"
 },
 "2. Add ambulance": {
  "hi": "2. एम्बुलेंस जोड़ें",
  "ar": "2. إضافة سيارة إسعاف",
  "ur": "2. ایمبولینس شامل کریں",
  "ms": "2. Tambah ambulans"
 },
 "Type *": {
  "hi": "प्रकार *",
  "ar": "النوع *",
  "ur": "قسم *",
  "ms": "Jenis *"
 },
 "Driver mobile *": {
  "hi": "ड्राइवर मोबाइल *",
  "ar": "جوال السائق *",
  "ur": "ڈرائیور موبائل *",
  "ms": "Telefon bimbit pemandu *"
 },
 "3. My ambulances & online status": {
  "hi": "3. मेरी एम्बुलेंस और ऑनलाइन स्थिति",
  "ar": "3. سيارات الإسعاف الخاصة بي وحالة الاتصال",
  "ur": "3. میری ایمبولینسز اور آن لائن حیثیت",
  "ms": "3. Ambulans saya & status dalam talian"
 },
 "No ambulance added yet. Add one above, then go online — online ambulances get auto-assigned bookings.": {
  "hi": "अभी तक कोई एम्बुलेंस नहीं जोड़ी गई। ऊपर एक जोड़ें, फिर ऑनलाइन जाएं — ऑनलाइन एम्बुलेंस को स्वतः बुकिंग मिलती है।",
  "ar": "لم تتم إضافة سيارة إسعاف بعد. أضف واحدة أعلاه، ثم انتقل إلى الاتصال — تحصل سيارات الإسعاف المتصلة على حجوزات تلقائيًا.",
  "ur": "ابھی تک کوئی ایمبولینس شامل نہیں کی گئی۔ اوپر ایک شامل کریں، پھر آن لائن جائیں — آن لائن ایمبولینس کو خودکار بکنگ ملتی ہے۔",
  "ms": "Belum ada ambulans ditambah. Tambah satu di atas, kemudian pergi dalam talian — ambulans dalam talian mendapat tempahan automatik."
 },
 "⚠️ Fitness/insurance expires within 30 days": {
  "hi": "⚠️ फिटनेस/बीमा 30 दिनों में समाप्त होता है",
  "ar": "⚠️ تنتهي الصلاحية/التأمين خلال 30 يومًا",
  "ur": "⚠️ فٹنس/انشورنس 30 دنوں میں ختم ہوتی ہے",
  "ms": "⚠️ Kecergasan/insurans tamat tempoh dalam 30 hari"
 },
 "Live location": {
  "hi": "लाइव लोकेशन",
  "ar": "الموقع المباشر",
  "ur": "لائیو مقام",
  "ms": "Lokasi langsung"
 },
 "Emergency: 999": {
  "hi": "आपातकाल: 999",
  "ar": "طوارئ: 999",
  "ur": "ایمرجنسی: 999",
  "ms": "Kecemasan: 999"
 },
 "Bangladesh": {
  "hi": "बांग्लादेश",
  "ar": "بنغلاديش",
  "ur": "بنگلہ دیش",
  "ms": "Bangladesh"
 },
 "A Healthier Bangladesh Together": {
  "hi": "एक साथ स्वस्थ बांग्लादेश",
  "ar": "بنغلاديش أكثر صحة معًا",
  "ur": "مل کر صحت مند بنگلہ دیش",
  "ms": "Bangladesh Lebih Sihat Bersama"
 },
 "Designed with ❤ for a Healthier Bangladesh": {
  "hi": "स्वस्थ बांग्लादेश के लिए ❤ से बनाया गया",
  "ar": "صُمم بـ ❤ من أجل بنغلاديش أكثر صحة",
  "ur": "صحت مند بنگلہ دیش کے لیے ❤ سے بنایا گیا",
  "ms": "Direka dengan ❤ untuk Bangladesh Lebih Sihat"
 },
 "Integrated HealthTech Platform for a Healthier Bangladesh.": {
  "hi": "स्वस्थ बांग्लादेश के लिए एकीकृत हेल्थटेक प्लेटफ़ॉर्म।",
  "ar": "منصة تقنية صحية متكاملة من أجل بنغلاديش أكثر صحة.",
  "ur": "صحت مند بنگلہ دیش کے لیے مربوط ہیلتھ ٹیک پلیٹ فارم۔",
  "ms": "Platform HealthTech Bersepadu untuk Bangladesh yang Lebih Sihat."
 },
 "Book Appointment": {
  "hi": "अपॉइंटमेंट बुक करें",
  "ar": "احجز موعدًا",
  "ur": "اپائنٹمنٹ بک کریں",
  "ms": "Tempah Janji Temu"
 },
 "Find & Book": {
  "hi": "खोजें और बुक करें",
  "ar": "ابحث واحجز",
  "ur": "تلاش کریں اور بک کریں",
  "ms": "Cari & Tempah"
 },
 "Buy Medicine": {
  "hi": "दवा खरीदें",
  "ar": "اشترِ الدواء",
  "ur": "دوائی خریدیں",
  "ms": "Beli Ubat"
 },
 "Book Tests": {
  "hi": "टेस्ट बुक करें",
  "ar": "احجز الفحوصات",
  "ur": "ٹیسٹ بک کریں",
  "ms": "Tempah Ujian"
 },
 "Emergency Ride": {
  "hi": "आपातकालीन सेवा",
  "ar": "خدمة طوارئ",
  "ur": "ایمرجنسی سروس",
  "ms": "Perkhidmatan Kecemasan"
 },
 "Find Donors": {
  "hi": "दाता खोजें",
  "ar": "ابحث عن متبرعين",
  "ur": "عطیہ دہندگان تلاش کریں",
  "ms": "Cari Penderma"
 },
 "Nursing & Care": {
  "hi": "नर्सिंग और देखभाल",
  "ar": "تمريض ورعاية",
  "ur": "نرسنگ اور دیکھ بھال",
  "ms": "Kejururawatan & Penjagaan"
 },
 "Global Hospitals": {
  "hi": "विश्व के अस्पताल",
  "ar": "مستشفيات العالم",
  "ur": "دنیا کے ہسپتال",
  "ms": "Hospital Global"
 },
 "Checkup Offers": {
  "hi": "चेकअप ऑफ़र",
  "ar": "عروض الفحص",
  "ur": "چیک اپ آفرز",
  "ms": "Tawaran Pemeriksaan"
 },
 "Rent or Buy": {
  "hi": "किराया या खरीदें",
  "ar": "استأجر أو اشترِ",
  "ur": "کرایہ یا خریدیں",
  "ms": "Sewa atau Beli"
 },
 "Coverage Plans": {
  "hi": "कवरेज प्लान",
  "ar": "خطط التغطية",
  "ur": "کوریج پلان",
  "ms": "Pelan Perlindungan"
 },
 "Video Consult": {
  "hi": "वीडियो परामर्श",
  "ar": "استشارة بالفيديو",
  "ur": "ویڈیو مشورہ",
  "ms": "Konsultasi Video"
 },
 "Book Vaccine": {
  "hi": "टीका बुक करें",
  "ar": "احجز اللقاح",
  "ur": "ویکسین بک کریں",
  "ms": "Tempah Vaksin"
 },
 "Caregiver / Attendant": {
  "hi": "केयरगिवर / अटेंडेंट",
  "ar": "مقدم رعاية / مرافق",
  "ur": "کیئر گیور / اٹینڈنٹ",
  "ms": "Penjaga / Pembantu"
 },
 "Nursing Care": {
  "hi": "नर्सिंग देखभाल",
  "ar": "رعاية تمريضية",
  "ur": "نرسنگ کیئر",
  "ms": "Penjagaan Kejururawatan"
 },
 "Physiotherapy": {
  "hi": "फिज़ियोथेरेपी",
  "ar": "العلاج الطبيعي",
  "ur": "فزیوتھراپی",
  "ms": "Fisioterapi"
 },
 "Doctor Home Visit": {
  "hi": "डॉक्टर की होम विज़िट",
  "ar": "زيارة طبيب منزلية",
  "ur": "ڈاکٹر کی ہوم وزٹ",
  "ms": "Lawatan Doktor ke Rumah"
 },
 "Mother & Newborn Care": {
  "hi": "माँ और नवजात देखभाल",
  "ar": "رعاية الأم والمولود",
  "ur": "ماں اور نوزائیدہ کی دیکھ بھال",
  "ms": "Penjagaan Ibu & Bayi Baru Lahir"
 },
 "Elderly Care": {
  "hi": "बुज़ुर्ग देखभाल",
  "ar": "رعاية المسنين",
  "ur": "بزرگوں کی دیکھ بھال",
  "ms": "Penjagaan Warga Emas"
 },
 "Stroke Recovery": {
  "hi": "स्ट्रोक रिकवरी",
  "ar": "التعافي من السكتة",
  "ur": "اسٹروک ریکوری",
  "ms": "Pemulihan Strok"
 },
 "Palliative Comfort Care": {
  "hi": "पैलियेटिव / आरामदायक देखभाल",
  "ar": "رعاية تلطيفية مريحة",
  "ur": "پیلی ایٹو / آرام دہ دیکھ بھال",
  "ms": "Penjagaan Paliatif Selesa"
 },
 "Home Sample Collection": {
  "hi": "घर से सैंपल संग्रह",
  "ar": "جمع العينات من المنزل",
  "ur": "گھر سے نمونہ جمع کرنا",
  "ms": "Pengambilan Sampel di Rumah"
 },
 "Equipment & Oxygen": {
  "hi": "उपकरण और ऑक्सीजन",
  "ar": "المعدات والأكسجين",
  "ur": "آلات اور آکسیجن",
  "ms": "Peralatan & Oksigen"
 },
 "Single visit": {
  "hi": "एक विज़िट",
  "ar": "زيارة واحدة",
  "ur": "ایک وزٹ",
  "ms": "Satu lawatan"
 },
 "8 hours": {
  "hi": "8 घंटे",
  "ar": "8 ساعات",
  "ur": "8 گھنٹے",
  "ms": "8 jam"
 },
 "12 hours": {
  "hi": "12 घंटे",
  "ar": "12 ساعة",
  "ur": "12 گھنٹے",
  "ms": "12 jam"
 },
 "24 hours (2-shift roster)": {
  "hi": "24 घंटे (2-शिफ्ट रोस्टर)",
  "ar": "24 ساعة (جدول نوبتين)",
  "ur": "24 گھنٹے (2 شفٹ روسٹر)",
  "ms": "24 jam (roster 2 syif)"
 },
 "Monthly package (26 days)": {
  "hi": "मासिक पैकेज (26 दिन)",
  "ar": "باقة شهرية (26 يومًا)",
  "ur": "ماہانہ پیکج (26 دن)",
  "ms": "Pakej bulanan (26 hari)"
 },
 "Essential": {
  "hi": "Essential",
  "ar": "Essential",
  "ur": "Essential",
  "ms": "Essential"
 },
 "Clinical": {
  "hi": "Clinical",
  "ar": "Clinical",
  "ur": "Clinical",
  "ms": "Clinical"
 },
 "Recovery": {
  "hi": "Recovery",
  "ar": "Recovery",
  "ur": "Recovery",
  "ms": "Recovery"
 },
 "Elderly Monthly": {
  "hi": "Elderly Monthly",
  "ar": "Elderly Monthly",
  "ur": "Elderly Monthly",
  "ms": "Elderly Monthly"
 },
 "Palliative Comfort": {
  "hi": "Palliative Comfort",
  "ar": "Palliative Comfort",
  "ur": "Palliative Comfort",
  "ms": "Palliative Comfort"
 },
 "Probashi Parents": {
  "hi": "Probashi Parents",
  "ar": "Probashi Parents",
  "ur": "Probashi Parents",
  "ms": "Probashi Parents"
 },
 "Breathing difficulty": {
  "hi": "सांस लेने में कठिनाई",
  "ar": "صعوبة في التنفس",
  "ur": "سانس لینے میں دشواری",
  "ms": "Kesukaran bernafas"
 },
 "Chest pain": {
  "hi": "सीने में दर्द",
  "ar": "ألم في الصدر",
  "ur": "سینے میں درد",
  "ms": "Sakit dada"
 },
 "Unconscious / unresponsive": {
  "hi": "बेहोश / कोई प्रतिक्रिया नहीं",
  "ar": "فاقد للوعي / لا يستجيب",
  "ur": "بے ہوش / کوئی ردعمل نہیں",
  "ms": "Tidak sedarkan diri / tidak bertindak balas"
 },
 "Face droop, limb weakness, slurred speech": {
  "hi": "चेहरा झुकना, हाथ-पैर कमज़ोरी, बोलने में लड़खड़ाहट",
  "ar": "تدلي الوجه، ضعف الأطراف، كلام غير واضح",
  "ur": "چہرہ لٹکنا، ہاتھ پاؤں کمزوری، بولنے میں لڑکھڑاہٹ",
  "ms": "Muka herot, anggota lemah, pertuturan tidak jelas"
 },
 "Heavy bleeding": {
  "hi": "भारी रक्तस्राव",
  "ar": "نزيف شديد",
  "ur": "شدید خون بہنا",
  "ms": "Pendarahan teruk"
 },
 "Baby fever & not feeding": {
  "hi": "बच्चे को बुखार और दूध नहीं पी रहा",
  "ar": "حمى الرضيع وعدم الرضاعة",
  "ur": "بچے کو بخار اور دودھ نہیں پی رہا",
  "ms": "Bayi demam & tidak menyusu"
 },
 "Trained caregiver": {
  "hi": "प्रशिक्षित केयरगिवर",
  "ar": "مقدم رعاية مدرب",
  "ur": "تربیت یافتہ کیئر گیور",
  "ms": "Penjaga terlatih"
 },
 "Bathing, dressing, feeding, mobility, medicine reminder, companionship": {
  "hi": "नहलाना, कपड़े, खाना, चलना-फिरना, दवा reminder, साथ",
  "ar": "الاستحمام، الملابس، الطعام، الحركة، تذكير الدواء، الرفقة",
  "ur": "نہلانا، کپڑے، کھانا، چلنا پھرنا، دوا reminder، ساتھ",
  "ms": "Mandi, pakaian, makanan, pergerakan, peringatan ubat, teman"
 },
 "No injection, IV, diagnosis or prescription": {
  "hi": "इंजेक्शन, IV, निदान या प्रिस्क्रिप्शन नहीं",
  "ar": "لا حقن ولا IV ولا تشخيص ولا وصفة",
  "ur": "انجکشن، IV، تشخیص یا نسخہ نہیں",
  "ms": "Tiada suntikan, IV, diagnosis atau preskripsi"
 },
 "Verified diploma/BSc nurse": {
  "hi": "सत्यापित डिप्लोमा/BSc नर्स",
  "ar": "ممرضة دبلوم/BSc موثقة",
  "ur": "تصدیق شدہ ڈپلومہ/BSc نرس",
  "ms": "Jururawat diploma/BSc disahkan"
 },
 "Dressing, vitals, prescribed injection/IV, catheter & tube care": {
  "hi": "ड्रेसिंग, vitals, प्रिस्क्राइब्ड इंजेक्शन/IV, कैथेटर और ट्यूब देखभाल",
  "ar": "الضماد، العلامات الحيوية، الحقن/IV الموصوف، رعاية القسطرة والأنبوب",
  "ur": "ڈریسنگ، vitals، تجویز کردہ انجکشن/IV، کیتھیٹر اور ٹیوب کی دیکھ بھال",
  "ms": "Pembalut, tanda vital, suntikan/IV yang ditetapkan, penjagaan kateter & tiub"
 },
 "No diagnosis or prescription change": {
  "hi": "खुद निदान या प्रिस्क्रिप्शन बदलाव नहीं",
  "ar": "لا تشخيص أو تغيير وصفة بنفسه",
  "ur": "خود تشخیص یا نسخہ تبدیلی نہیں",
  "ms": "Tiada diagnosis atau perubahan preskripsi sendiri"
 },
 "Verified physiotherapist": {
  "hi": "सत्यापित फिज़ियोथेरेपिस्ट",
  "ar": "أخصائي علاج طبيعي موثق",
  "ur": "تصدیق شدہ فزیوتھراپسٹ",
  "ms": "Ahli fisioterapi disahkan"
 },
 "Stroke, pain & post-op therapy, exercise plan, progress measurement": {
  "hi": "स्ट्रोक, दर्द और ऑपरेशन बाद थेरेपी, व्यायाम योजना, प्रगति माप",
  "ar": "علاج السكتة والألم وبعد الجراحة، خطة تمارين، قياس التقدم",
  "ur": "اسٹروک، درد اور آپریشن کے بعد تھراپی، ورزش کا منصوبہ، پیش رفت کی پیمائش",
  "ms": "Terapi strok, sakit & selepas pembedahan, pelan senaman, ukuran kemajuan"
 },
 "No medicine prescription": {
  "hi": "दवा प्रिस्क्रिप्शन नहीं",
  "ar": "لا وصفة دواء",
  "ur": "دوا کا نسخہ نہیں",
  "ms": "Tiada preskripsi ubat"
 },
 "BMDC-verified doctor": {
  "hi": "BMDC सत्यापित डॉक्टर",
  "ar": "طبيب موثق من BMDC",
  "ur": "BMDC تصدیق شدہ ڈاکٹر",
  "ms": "Doktor disahkan BMDC"
 },
 "Examination, diagnosis, prescription, referral & discharge review": {
  "hi": "जाँच, निदान, प्रिस्क्रिप्शन, referral और discharge review",
  "ar": "الفحص، التشخيص، الوصفة، الإحالة ومراجعة الخروج",
  "ur": "معائنہ، تشخیص، نسخہ، referral اور discharge review",
  "ms": "Pemeriksaan, diagnosis, preskripsi, rujukan & semakan discaj"
 },
 "No service without BMDC verification": {
  "hi": "BMDC सत्यापन बिना सेवा नहीं",
  "ar": "لا خدمة بدون تحقق BMDC",
  "ur": "BMDC تصدیق کے بغیر خدمت نہیں",
  "ms": "Tiada perkhidmatan tanpa pengesahan BMDC"
 },
 "Verified nurse/midwife support": {
  "hi": "सत्यापित नर्स/दाई सहायता",
  "ar": "دعم ممرضة/قابلة موثقة",
  "ur": "تصدیق شدہ نرس/دائی مدد",
  "ms": "Sokongan jururawat/bidan disahkan"
 },
 "Newborn care, postpartum mother care, breastfeeding support": {
  "hi": "नवजात देखभाल, प्रसव बाद माँ देखभाल, स्तनपान सहायता",
  "ar": "رعاية المولود، رعاية الأم بعد الولادة، دعم الرضاعة",
  "ur": "نوزائیدہ دیکھ بھال، زچگی کے بعد ماں کی دیکھ بھال، دودھ پلانے میں مدد",
  "ms": "Penjagaan bayi baru lahir, ibu selepas bersalin, sokongan penyusuan"
 },
 "Fever/breathing trouble referred to doctor fast": {
  "hi": "बुखार/सांस तकलीफ़ में तेज़ी से डॉक्टर referral",
  "ar": "الحمى/صعوبة التنفس تُحال بسرعة إلى الطبيب",
  "ur": "بخار/سانس کی تکلیف میں فوری ڈاکٹر referral",
  "ms": "Demam/masalah pernafasan dirujuk cepat kepada doktor"
 },
 "Daily care, fall prevention, dementia-friendly companionship, vitals record": {
  "hi": "दैनिक देखभाल, गिरने से बचाव, डिमेंशिया-अनुकूल साथ, vitals रिकॉर्ड",
  "ar": "الرعاية اليومية، منع السقوط، رفقة مناسبة للخرف، سجل العلامات الحيوية",
  "ur": "روزانہ دیکھ بھال، گرنے سے بچاؤ، ڈیمنشیا دوست ساتھ، vitals ریکارڈ",
  "ms": "Penjagaan harian, pencegahan jatuh, teman mesra demensia, rekod tanda vital"
 },
 "No clinical procedures": {
  "hi": "क्लिनिकल प्रक्रिया नहीं",
  "ar": "لا إجراءات سريرية",
  "ur": "کلینیکل طریقہ کار نہیں",
  "ms": "Tiada prosedur klinikal"
 },
 "Nurse + physiotherapy coordination": {
  "hi": "नर्स + फिज़ियोथेरेपी समन्वय",
  "ar": "تنسيق التمريض + العلاج الطبيعي",
  "ur": "نرس + فزیوتھراپی ہم آہنگی",
  "ms": "Penyelarasan jururawat + fisioterapi"
 },
 "Mobility, bedsore prevention, feeding & medicine supervision, therapy follow-up": {
  "hi": "चलना-फिरना, बेडसोर बचाव, खाना और दवा निगरानी, थेरेपी follow-up",
  "ar": "الحركة، منع قرح الفراش، الإشراف على الطعام والدواء، متابعة العلاج",
  "ur": "چلنا پھرنا، بیڈسور بچاؤ، کھانا اور دوا نگرانی، تھراپی follow-up",
  "ms": "Pergerakan, pencegahan kudis katil, penyeliaan makanan & ubat, susulan terapi"
 },
 "New stroke signs: call 999 first": {
  "hi": "नए स्ट्रोक लक्षण: पहले 999 कॉल करें",
  "ar": "علامات سكتة جديدة: اتصل بـ999 أولاً",
  "ur": "نئے اسٹروک علامات: پہلے 999 کال کریں",
  "ms": "Tanda strok baharu: hubungi 999 dahulu"
 },
 "Nurse & family support": {
  "hi": "नर्स और परिवार सहायता",
  "ar": "دعم التمريض والأسرة",
  "ur": "نرس اور خاندان کی مدد",
  "ms": "Sokongan jururawat & keluarga"
 },
 "Pain & comfort care, hygiene, family emotional support": {
  "hi": "दर्द और आराम देखभाल, स्वच्छता, परिवार भावनात्मक सहायता",
  "ar": "رعاية الألم والراحة، النظافة، الدعم العاطفي للأسرة",
  "ur": "درد اور آرام کی دیکھ بھال، صفائی، خاندان کی جذباتی مدد",
  "ms": "Penjagaan sakit & keselesaan, kebersihan, sokongan emosi keluarga"
 },
 "No medicine change without doctor's plan": {
  "hi": "डॉक्टर योजना बिना दवा बदलाव नहीं",
  "ar": "لا تغيير دواء بدون خطة الطبيب",
  "ur": "ڈاکٹر کے منصوبے کے بغیر دوا تبدیلی نہیں",
  "ms": "Tiada perubahan ubat tanpa pelan doktor"
 },
 "Trained sample collector": {
  "hi": "प्रशिक्षित सैंपल कलेक्टर",
  "ar": "جامع عينات مدرب",
  "ur": "تربیت یافتہ نمونہ جمع کنندہ",
  "ms": "Pengumpul sampel terlatih"
 },
 "Blood/urine sample with correct labelling & transport to lab": {
  "hi": "रक्त/मूत्र सैंपल सही label और transport से लैब तक",
  "ar": "عينة دم/بول مع وضع ملصق صحيح ونقل إلى المختبر",
  "ur": "خون/پیشاب نمونہ درست label اور transport کے ساتھ لیب تک",
  "ms": "Sampel darah/air kencing dengan label betul & pengangkutan ke makmal"
 },
 "No treatment advice from reports": {
  "hi": "रिपोर्ट से उपचार सलाह नहीं",
  "ar": "لا نصيحة علاج من التقارير",
  "ur": "رپورٹ سے علاج کا مشورہ نہیں",
  "ms": "Tiada nasihat rawatan daripada laporan"
 },
 "Verified equipment provider": {
  "hi": "सत्यापित उपकरण प्रदाता",
  "ar": "مقدم معدات موثق",
  "ur": "تصدیق شدہ آلات فراہم کنندہ",
  "ms": "Penyedia peralatan disahkan"
 },
 "Hospital bed, wheelchair, oxygen, nebulizer delivery, setup & return tracking": {
  "hi": "हॉस्पिटल बेड, व्हीलचेयर, ऑक्सीजन, नेब्युलाइज़र डिलीवरी, setup और return tracking",
  "ar": "سرير مستشفى، كرسي متحرك، أكسجين، جهاز استنشاق: توصيل وإعداد وتتبع الإرجاع",
  "ur": "ہسپتال بیڈ، وہیل چیئر، آکسیجن، نیبولائزر ڈیلیوری، setup اور return tracking",
  "ms": "Katil hospital, kerusi roda, oksigen, nebulizer: penghantaran, pemasangan & penjejakan pemulangan"
 },
 "No CPAP/BiPAP setup without doctor's instruction": {
  "hi": "डॉक्टर निर्देश बिना CPAP/BiPAP setup नहीं",
  "ar": "لا إعداد CPAP/BiPAP بدون تعليمات الطبيب",
  "ur": "ڈاکٹر کی ہدایت کے بغیر CPAP/BiPAP setup نہیں",
  "ms": "Tiada pemasangan CPAP/BiPAP tanpa arahan doktor"
 },
 "Caregiver, daily care & reminders": {
  "hi": "केयरगिवर, दैनिक देखभाल और reminders",
  "ar": "مقدم رعاية، رعاية يومية وتذكيرات",
  "ur": "کیئر گیور، روزانہ دیکھ بھال اور reminders",
  "ms": "Penjaga, penjagaan harian & peringatan"
 },
 "Nurse, vitals, dressing & prescribed procedures": {
  "hi": "नर्स, vitals, ड्रेसिंग और प्रिस्क्राइब्ड प्रक्रिया",
  "ar": "تمريض، علامات حيوية، ضماد وإجراءات موصوفة",
  "ur": "نرس، vitals، ڈریسنگ اور تجویز کردہ طریقے",
  "ms": "Jururawat, tanda vital, pembalut & prosedur yang ditetapkan"
 },
 "Nurse + physiotherapy + doctor review": {
  "hi": "नर्स + फिज़ियोथेरेपी + डॉक्टर review",
  "ar": "تمريض + علاج طبيعي + مراجعة طبيب",
  "ur": "نرس + فزیوتھراپی + ڈاکٹر review",
  "ms": "Jururawat + fisioterapi + semakan doktor"
 },
 "Fixed shifts, weekly supervisor report": {
  "hi": "निश्चित शिफ्ट, साप्ताहिक supervisor report",
  "ar": "نوبات ثابتة، تقرير مشرف أسبوعي",
  "ur": "مقررہ شفٹ، ہفتہ وار supervisor report",
  "ms": "Syif tetap, laporan penyelia mingguan"
 },
 "Nurse/caregiver + doctor review + family support": {
  "hi": "नर्स/केयरगिवर + डॉक्टर review + परिवार सहायता",
  "ar": "تمريض/مقدم رعاية + مراجعة طبيب + دعم الأسرة",
  "ur": "نرس/کیئر گیور + ڈاکٹر review + خاندان کی مدد",
  "ms": "Jururawat/penjaga + semakan doktor + sokongan keluarga"
 },
 "Parents' care reports, medicine & sample coordination from abroad": {
  "hi": "विदेश से माता-पिता care report, दवा और सैंपल समन्वय",
  "ar": "تقارير رعاية الوالدين وتنسيق الدواء والعينات من الخارج",
  "ur": "بیرون ملک سے والدین کی care report، دوا اور نمونہ ہم آہنگی",
  "ms": "Laporan penjagaan ibu bapa, penyelarasan ubat & sampel dari luar negara"
 },
 "Basic / Non-AC": {
  "hi": "बेसिक / नॉन-AC",
  "ar": "أساسي / بدون تكييف",
  "ur": "بیسک / نان AC",
  "ms": "Asas / Bukan AC"
 },
 "AC Ambulance": {
  "hi": "AC एम्बुलेंस",
  "ar": "سيارة إسعاف مكيفة",
  "ur": "AC ایمبولینس",
  "ms": "Ambulans AC"
 },
 "Oxygen Support": {
  "hi": "ऑक्सीजन सहायता",
  "ar": "دعم الأكسجين",
  "ur": "آکسیجن سپورٹ",
  "ms": "Sokongan Oksigen"
 },
 "ALS": {
  "hi": "ALS",
  "ar": "ALS",
  "ur": "ALS",
  "ms": "ALS"
 },
 "ICU/CCU": {
  "hi": "ICU/CCU",
  "ar": "ICU/CCU",
  "ur": "ICU/CCU",
  "ms": "ICU/CCU"
 },
 "NICU/PICU": {
  "hi": "NICU/PICU",
  "ar": "NICU/PICU",
  "ur": "NICU/PICU",
  "ms": "NICU/PICU"
 },
 "Freezer Van": {
  "hi": "फ्रीज़र वैन",
  "ar": "شاحنة مجمدة",
  "ur": "فریزر وین",
  "ms": "Van Penyejuk Beku"
 },
 "Searching for ambulance": {
  "hi": "एम्बुलेंस खोजी जा रही है",
  "ar": "جارٍ البحث عن سيارة إسعاف",
  "ur": "ایمبولینس تلاش کی جا رہی ہے",
  "ms": "Mencari ambulans"
 },
 "Ambulance confirmed": {
  "hi": "एम्बुलेंस निश्चित हुई",
  "ar": "تم تأكيد سيارة الإسعاف",
  "ur": "ایمبولینس کنفرم ہو گئی",
  "ms": "Ambulans disahkan"
 },
 "Ambulance on the way": {
  "hi": "एम्बुलेंस आ रही है",
  "ar": "سيارة الإسعاف في الطريق",
  "ur": "ایمبولینس آ رہی ہے",
  "ms": "Ambulans dalam perjalanan"
 },
 "Ambulance arrived": {
  "hi": "एम्बुलेंस पहुँच गई",
  "ar": "وصلت سيارة الإسعاف",
  "ur": "ایمبولینس پہنچ گئی",
  "ms": "Ambulans telah tiba"
 },
 "Patient onboard": {
  "hi": "रोगी चढ़ाया गया",
  "ar": "المريض على متنها",
  "ur": "مریض سوار کر لیا گیا",
  "ms": "Pesakit telah dinaikkan"
 },
 "Reached destination": {
  "hi": "गंतव्य पहुँच गया",
  "ar": "وصل إلى الوجهة",
  "ur": "منزل پر پہنچ گیا",
  "ms": "Tiba di destinasi"
 },
 "Handover in progress": {
  "hi": "हैंडओवर चल रहा है",
  "ar": "التسليم جارٍ",
  "ur": "ہینڈ اوور جاری ہے",
  "ms": "Serah terima sedang berjalan"
 },
 "Cancelled": {
  "hi": "रद्द",
  "ar": "ملغي",
  "ur": "منسوخ",
  "ms": "Dibatalkan"
 },
 "No ambulance found yet": {
  "hi": "अभी एम्बुलेंस नहीं मिली",
  "ar": "لم يتم العثور على سيارة إسعاف بعد",
  "ur": "ابھی ایمبولینس نہیں ملی",
  "ms": "Ambulans belum ditemui"
 },
 "Stable patient, short trip": {
  "hi": "स्थिर रोगी, छोटी यात्रा",
  "ar": "مريض مستقر، رحلة قصيرة",
  "ur": "مستحکم مریض، مختصر سفر",
  "ms": "Pesakit stabil, perjalanan dekat"
 },
 "Stable patient, long/hot trip": {
  "hi": "स्थिर रोगी, लंबी/गर्म यात्रा",
  "ar": "مريض مستقر، رحلة طويلة/حارة",
  "ur": "مستحکم مریض، لمبا/گرم سفر",
  "ms": "Pesakit stabil, perjalanan jauh/panas"
 },
 "Breathing difficulty, needs oxygen": {
  "hi": "सांस कठिनाई, ऑक्सीजन चाहिए",
  "ar": "صعوبة تنفس، يحتاج أكسجين",
  "ur": "سانس کی دشواری، آکسیجن چاہیے",
  "ms": "Kesukaran bernafas, perlukan oksigen"
 },
 "Serious patient, monitoring needed": {
  "hi": "गंभीर रोगी, मॉनिटरिंग चाहिए",
  "ar": "مريض خطير، يحتاج مراقبة",
  "ur": "سنگین مریض، مانیٹرنگ چاہیے",
  "ms": "Pesakit serius, perlukan pemantauan"
 },
 "Critical / cardiac patient": {
  "hi": "क्रिटिकल / हृदय रोगी",
  "ar": "مريض حرج / قلب",
  "ur": "کریٹیکل / دل کا مریض",
  "ms": "Pesakit kritikal / jantung"
 },
 "Newborn / critical child": {
  "hi": "नवजात / क्रिटिकल बच्चा",
  "ar": "مولود / طفل حرج",
  "ur": "نوزائیدہ / کریٹیکل بچہ",
  "ms": "Bayi baru lahir / kanak-kanak kritikal"
 },
 "Deceased transport": {
  "hi": "मृतदेह परिवहन",
  "ar": "نقل المتوفى",
  "ur": "میت کی منتقلی",
  "ms": "Pengangkutan jenazah"
 }
};

export function tr6(locale: string, bn: string, en: string): string {
  if (locale === "bn") return bn;
  if (locale === "en") return en;
  return (EXTRA6[en] as any)?.[locale] || en;
}

// Dictionary keys absent from hi/ar/ur/ms lang files (checked 2026-12-19).
const KEY6_BASE: Record<string, Record<string, string>> = {
  hi: {
    "bb.statEligible": "पात्र दाता", "bb.units": "यूनिट", "bb.updated": "अपडेट", "bb.selGroup": "रक्त समूह चुनें",
    "bb.banksN": "बैंक", "bb.bankN": "बैंक", "bb.low": "कम", "bb.none": "कोई नहीं", "bb.inStock": "स्टॉक में",
    "bb.noStock": "स्टॉक अपडेट नहीं", "bb.brand": "Tshastho ब्लड बैंक", "bb.h1a": "रक्तदाता तेज़ी से खोजें।",
    "bb.h1b": "आज एक जीवन बचाएं।", "bb.sub": "पूरे बांग्लादेश में सत्यापित दाता। हमेशा मुफ़्त।",
    "bb.profile": "मेरी रक्त प्रोफ़ाइल", "bb.banks": "ब्लड बैंक", "bb.need": "रक्त चाहिए", "bb.donor": "दाता बनें",
    "bb.tabReq": "रक्त अनुरोध", "bb.tabDon": "दाता", "bb.noReq": "कोई खुला अनुरोध नहीं",
    "bb.noReqSub": "अभी कोई रक्त नहीं मांग रहा।", "bb.noDon": "कोई दाता नहीं मिला",
    "bb.noDonSub": "यहां अभी कोई दाता पंजीकृत नहीं।", "bb.reqBtn": "रक्त का अनुरोध करें",
    "bb.firstDon": "पहले दाता बनें", "bb.allDist": "सभी ज़िले", "bb.canDonate": "मैं दान कर सकता हूं",
    "bb.share": "WhatsApp / Facebook पर साझा करें", "bb.responded": "दाता ने जवाब दिया", "bb.donations": "दान",
    "bb.statDonors": "सत्यापित दाता", "bb.statBanks": "ब्लड बैंक", "bb.statOpen": "खुले अनुरोध",
    "bb.nearBanks": "ब्लड बैंक", "bb.viewAll": "सभी देखें",
    "w.Quick Links": "त्वरित लिंक", "w.Our Services": "हमारी सेवाएं", "w.Resources": "संसाधन", "w.FAQ": "सामान्य प्रश्न",
    "w.Sitemap": "साइटमैप", "w.Contact Us": "संपर्क करें", "w.Book Appointment": "अपॉइंटमेंट बुक करें",
    "w.Emergency 999": "आपातकाल 999", "w.Help Center": "सहायता केंद्र", "w.About Us": "हमारे बारे में",
    "w.Ambulance Provider": "एम्बुलेंस प्रदाता", "w.Home Care Provider": "होम केयर प्रदाता",
  },
  ar: {
    "bb.statEligible": "متبرعون مؤهلون", "bb.units": "وحدات", "bb.updated": "تم التحديث", "bb.selGroup": "اختر فصيلة الدم",
    "bb.banksN": "بنوك", "bb.bankN": "بنك", "bb.low": "منخفض", "bb.none": "لا شيء", "bb.inStock": "متوفر",
    "bb.noStock": "المخزون غير محدّث", "bb.brand": "بنك دم Tshastho", "bb.h1a": "ابحث عن متبرعين بالدم بسرعة.",
    "bb.h1b": "أنقذ حياة اليوم.", "bb.sub": "متبرعون موثّقون في كل بنغلاديش. مجانًا دائمًا.",
    "bb.profile": "ملف دمي", "bb.banks": "بنوك الدم", "bb.need": "أحتاج دمًا", "bb.donor": "كن متبرعًا",
    "bb.tabReq": "طلبات الدم", "bb.tabDon": "المتبرعون", "bb.noReq": "لا طلبات مفتوحة",
    "bb.noReqSub": "لا أحد يطلب الدم الآن.", "bb.noDon": "لا متبرعين",
    "bb.noDonSub": "لا متبرعين مسجلين هنا بعد.", "bb.reqBtn": "اطلب الدم",
    "bb.firstDon": "كن أول متبرع", "bb.allDist": "كل المناطق", "bb.canDonate": "يمكنني التبرع",
    "bb.share": "شارك على WhatsApp / Facebook", "bb.responded": "متبرع ردّ", "bb.donations": "تبرعات",
    "bb.statDonors": "متبرعون موثّقون", "bb.statBanks": "بنوك الدم", "bb.statOpen": "طلبات مفتوحة",
    "bb.nearBanks": "بنوك الدم", "bb.viewAll": "عرض الكل",
    "w.Quick Links": "روابط سريعة", "w.Our Services": "خدماتنا", "w.Resources": "الموارد", "w.FAQ": "الأسئلة الشائعة",
    "w.Sitemap": "خريطة الموقع", "w.Contact Us": "اتصل بنا", "w.Book Appointment": "احجز موعدًا",
    "w.Emergency 999": "طوارئ 999", "w.Help Center": "مركز المساعدة", "w.About Us": "من نحن",
    "w.Ambulance Provider": "مقدم الإسعاف", "w.Home Care Provider": "مقدم الرعاية المنزلية",
  },
  ur: {
    "bb.statEligible": "اہل عطیہ دہندگان", "bb.units": "یونٹ", "bb.updated": "اپ ڈیٹ", "bb.selGroup": "خون کا گروپ منتخب کریں",
    "bb.banksN": "بینک", "bb.bankN": "بینک", "bb.low": "کم", "bb.none": "کوئی نہیں", "bb.inStock": "اسٹاک میں",
    "bb.noStock": "اسٹاک اپ ڈیٹ نہیں", "bb.brand": "Tshastho بلڈ بینک", "bb.h1a": "خون کے عطیہ دہندگان تیزی سے تلاش کریں۔",
    "bb.h1b": "آج ایک زندگی بچائیں۔", "bb.sub": "پورے بنگلہ دیش میں تصدیق شدہ عطیہ دہندگان۔ ہمیشہ مفت۔",
    "bb.profile": "میری خون پروفائل", "bb.banks": "بلڈ بینک", "bb.need": "خون چاہیے", "bb.donor": "عطیہ دہندہ بنیں",
    "bb.tabReq": "خون کی درخواستیں", "bb.tabDon": "عطیہ دہندگان", "bb.noReq": "کوئی کھلی درخواست نہیں",
    "bb.noReqSub": "ابھی کوئی خون نہیں مانگ رہا۔", "bb.noDon": "کوئی عطیہ دہندہ نہیں ملا",
    "bb.noDonSub": "یہاں ابھی کوئی عطیہ دہندہ رجسٹرڈ نہیں۔", "bb.reqBtn": "خون کی درخواست کریں",
    "bb.firstDon": "پہلے عطیہ دہندہ بنیں", "bb.allDist": "تمام اضلاع", "bb.canDonate": "میں عطیہ کر سکتا ہوں",
    "bb.share": "WhatsApp / Facebook پر شیئر کریں", "bb.responded": "عطیہ دہندہ نے جواب دیا", "bb.donations": "عطیات",
    "bb.statDonors": "تصدیق شدہ عطیہ دہندگان", "bb.statBanks": "بلڈ بینک", "bb.statOpen": "کھلی درخواستیں",
    "bb.nearBanks": "بلڈ بینک", "bb.viewAll": "سب دیکھیں",
    "w.Quick Links": "فوری لنکس", "w.Our Services": "ہماری خدمات", "w.Resources": "وسائل", "w.FAQ": "عام سوالات",
    "w.Sitemap": "سائٹ میپ", "w.Contact Us": "رابطہ کریں", "w.Book Appointment": "اپائنٹمنٹ بک کریں",
    "w.Emergency 999": "ایمرجنسی 999", "w.Help Center": "مدد مرکز", "w.About Us": "ہمارے بارے میں",
    "w.Ambulance Provider": "ایمبولینس فراہم کنندہ", "w.Home Care Provider": "ہوم کیئر فراہم کنندہ",
  },
  ms: {
    "bb.statEligible": "Penderma layak", "bb.units": "unit", "bb.updated": "Dikemas kini", "bb.selGroup": "Pilih kumpulan darah",
    "bb.banksN": "bank", "bb.bankN": "bank", "bb.low": "Rendah", "bb.none": "Tiada", "bb.inStock": "Ada stok",
    "bb.noStock": "Stok belum dikemas kini", "bb.brand": "Bank Darah Tshastho", "bb.h1a": "Cari penderma darah dengan pantas.",
    "bb.h1b": "Selamatkan nyawa hari ini.", "bb.sub": "Penderma disahkan di seluruh Bangladesh. Percuma, sentiasa.",
    "bb.profile": "Profil darah saya", "bb.banks": "Bank darah", "bb.need": "Perlu Darah", "bb.donor": "Jadi Penderma",
    "bb.tabReq": "Permintaan Darah", "bb.tabDon": "Penderma", "bb.noReq": "Tiada permintaan terbuka",
    "bb.noReqSub": "Tiada siapa meminta darah sekarang.", "bb.noDon": "Tiada penderma ditemui",
    "bb.noDonSub": "Belum ada penderma berdaftar di sini.", "bb.reqBtn": "Minta darah",
    "bb.firstDon": "Jadi penderma pertama", "bb.allDist": "Semua daerah", "bb.canDonate": "Saya boleh menderma",
    "bb.share": "Kongsi di WhatsApp / Facebook", "bb.responded": "penderma membalas", "bb.donations": "derma",
    "bb.statDonors": "Penderma disahkan", "bb.statBanks": "Bank darah", "bb.statOpen": "Permintaan terbuka",
    "bb.nearBanks": "Bank darah", "bb.viewAll": "Lihat semua",
    "w.Quick Links": "Pautan Pantas", "w.Our Services": "Perkhidmatan Kami", "w.Resources": "Sumber", "w.FAQ": "Soalan Lazim",
    "w.Sitemap": "Peta Laman", "w.Contact Us": "Hubungi Kami", "w.Book Appointment": "Tempah Janji Temu",
    "w.Emergency 999": "Kecemasan 999", "w.Help Center": "Pusat Bantuan", "w.About Us": "Tentang Kami",
    "w.Ambulance Provider": "Penyedia Ambulans", "w.Home Care Provider": "Penyedia Penjagaan Rumah",
  },
};

// Complete-fix additions: doctors/hospitals/diagnostics/blood/telemedicine/about/sitemap bodies.
const EXTRA6_MORE: Record<string, L4> = {
 "Dr.": {
  "hi": "डॉ.",
  "ar": "د.",
  "ur": "ڈاکٹر",
  "ms": "Dr."
 },
 "Verified": {
  "hi": "सत्यापित",
  "ar": "موثّق",
  "ur": "تصدیق شدہ",
  "ms": "Disahkan"
 },
 "Directory listing": {
  "hi": "डायरेक्टरी लिस्टिंग",
  "ar": "إدراج في الدليل",
  "ur": "ڈائریکٹری لسٹنگ",
  "ms": "Penyenaraian direktori"
 },
 "review": {
  "hi": "समीक्षा",
  "ar": "تقييم",
  "ur": "جائزہ",
  "ms": "ulasan"
 },
 "reviews": {
  "hi": "समीक्षाएं",
  "ar": "تقييمات",
  "ur": "جائزے",
  "ms": "ulasan"
 },
 "Years Experience": {
  "hi": "वर्षों का अनुभव",
  "ar": "سنوات الخبرة",
  "ur": "سال کا تجربہ",
  "ms": "Tahun Pengalaman"
 },
 "Consultation Fee": {
  "hi": "परामर्श शुल्क",
  "ar": "رسوم الاستشارة",
  "ur": "مشاورت فیس",
  "ms": "Yuran Konsultasi"
 },
 "View Profile": {
  "hi": "प्रोफ़ाइल देखें",
  "ar": "عرض الملف الشخصي",
  "ur": "پروفائل دیکھیں",
  "ms": "Lihat Profil"
 },
 "Video consultation": {
  "hi": "वीडियो परामर्श",
  "ar": "استشارة بالفيديو",
  "ur": "ویڈیو مشاورت",
  "ms": "Konsultasi video"
 },
 "Find the Right Doctor": {
  "hi": "सही डॉक्टर खोजें",
  "ar": "اعثر على الطبيب المناسب",
  "ur": "صحیح ڈاکٹر تلاش کریں",
  "ms": "Cari Doktor yang Tepat"
 },
 "for": {
  "hi": "बेहतर स्वास्थ्य",
  "ar": "من أجل",
  "ur": "بہتر صحت",
  "ms": "untuk"
 },
 "Better Health": {
  "hi": "के लिए",
  "ar": "صحة أفضل",
  "ur": "کے لیے",
  "ms": "Kesihatan Lebih Baik"
 },
 "Search doctors, book appointments, and consult online.": {
  "hi": "डॉक्टर खोजें, अपॉइंटमेंट बुक करें और ऑनलाइन परामर्श लें।",
  "ar": "ابحث عن الأطباء، واحجز المواعيد، واستشر عبر الإنترنت.",
  "ur": "ڈاکٹر تلاش کریں، اپائنٹمنٹ بک کریں اور آن لائن مشاورت کریں۔",
  "ms": "Cari doktor, tempah janji temu dan berunding dalam talian."
 },
 "Your Health": {
  "hi": "आपका स्वास्थ्य",
  "ar": "صحتك",
  "ur": "آپ کی صحت",
  "ms": "Kesihatan Anda"
 },
 "Our Priority": {
  "hi": "हमारी प्राथमिकता",
  "ar": "أولويتنا",
  "ur": "ہماری ترجیح",
  "ms": "Keutamaan Kami"
 },
 "Specialty": {
  "hi": "विशेषज्ञता",
  "ar": "التخصص",
  "ur": "مہارت",
  "ms": "Kepakaran"
 },
 "Any Specialty": {
  "hi": "कोई भी विशेषज्ञता",
  "ar": "أي تخصص",
  "ur": "کوئی بھی مہارت",
  "ms": "Sebarang Kepakaran"
 },
 "Location": {
  "hi": "स्थान",
  "ar": "الموقع",
  "ur": "مقام",
  "ms": "Lokasi"
 },
 "All Bangladesh": {
  "hi": "पूरा बांग्लादेश",
  "ar": "كل بنغلاديش",
  "ur": "پورا بنگلہ دیش",
  "ms": "Seluruh Bangladesh"
 },
 "Doctor Name": {
  "hi": "डॉक्टर का नाम",
  "ar": "اسم الطبيب",
  "ur": "ڈاکٹر کا نام",
  "ms": "Nama Doktor"
 },
 "Search Doctor...": {
  "hi": "डॉक्टर खोजें...",
  "ar": "ابحث عن طبيب...",
  "ur": "ڈاکٹر تلاش کریں...",
  "ms": "Cari Doktor..."
 },
 "Consultation": {
  "hi": "परामर्श",
  "ar": "الاستشارة",
  "ur": "مشاورت",
  "ms": "Konsultasi"
 },
 "Online (Video)": {
  "hi": "ऑनलाइन (वीडियो)",
  "ar": "عبر الإنترنت (فيديو)",
  "ur": "آن لائن (ویڈیو)",
  "ms": "Dalam Talian (Video)"
 },
 "Search Doctors": {
  "hi": "डॉक्टर खोजें",
  "ar": "ابحث عن الأطباء",
  "ur": "ڈاکٹر تلاش کریں",
  "ms": "Cari Doktor"
 },
 "Advanced Filters": {
  "hi": "उन्नत फ़िल्टर",
  "ar": "عوامل تصفية متقدمة",
  "ur": "جدید فلٹرز",
  "ms": "Penapis Lanjutan"
 },
 "Reset All": {
  "hi": "सभी रीसेट करें",
  "ar": "إعادة تعيين الكل",
  "ur": "سب ری سیٹ کریں",
  "ms": "Set Semula Semua"
 },
 "All Specialties": {
  "hi": "सभी विशेषज्ञताएं",
  "ar": "كل التخصصات",
  "ur": "تمام مہارتیں",
  "ms": "Semua Kepakaran"
 },
 "All Locations": {
  "hi": "सभी स्थान",
  "ar": "كل المواقع",
  "ur": "تمام مقامات",
  "ms": "Semua Lokasi"
 },
 "Hospital": {
  "hi": "अस्पताल",
  "ar": "المستشفى",
  "ur": "ہسپتال",
  "ms": "Hospital"
 },
 "Any hospital or clinic": {
  "hi": "कोई भी अस्पताल या क्लिनिक",
  "ar": "أي مستشفى أو عيادة",
  "ur": "کوئی بھی ہسپتال یا کلینک",
  "ms": "Mana-mana hospital atau klinik"
 },
 "Any Experience": {
  "hi": "कोई भी अनुभव",
  "ar": "أي خبرة",
  "ur": "کوئی بھی تجربہ",
  "ms": "Sebarang Pengalaman"
 },
 "years": {
  "hi": "वर्ष",
  "ar": "سنوات",
  "ur": "سال",
  "ms": "tahun"
 },
 "Min": {
  "hi": "न्यूनतम",
  "ar": "الحد الأدنى",
  "ur": "کم از کم",
  "ms": "Min"
 },
 "Max": {
  "hi": "अधिकतम",
  "ar": "الحد الأقصى",
  "ur": "زیادہ سے زیادہ",
  "ms": "Maks"
 },
 "Consultation Type": {
  "hi": "परामर्श का प्रकार",
  "ar": "نوع الاستشارة",
  "ur": "مشاورت کی قسم",
  "ms": "Jenis Konsultasi"
 },
 "Listing": {
  "hi": "लिस्टिंग",
  "ar": "الإدراج",
  "ur": "لسٹنگ",
  "ms": "Penyenaraian"
 },
 "Apply Filters": {
  "hi": "फ़िल्टर लागू करें",
  "ar": "تطبيق عوامل التصفية",
  "ur": "فلٹرز لگائیں",
  "ms": "Guna Penapis"
 },
 "Showing": {
  "hi": "दिखा रहे हैं",
  "ar": "عرض",
  "ur": "دکھا رہے ہیں",
  "ms": "Menunjukkan"
 },
 "Doctor": {
  "hi": "डॉक्टर",
  "ar": "طبيب",
  "ur": "ڈاکٹر",
  "ms": "Doktor"
 },
 "Grid View": {
  "hi": "ग्रिड दृश्य",
  "ar": "عرض الشبكة",
  "ur": "گرڈ ویو",
  "ms": "Paparan Grid"
 },
 "List View": {
  "hi": "सूची दृश्य",
  "ar": "عرض القائمة",
  "ur": "فہرست ویو",
  "ms": "Paparan Senarai"
 },
 "Sort By:": {
  "hi": "क्रमबद्ध करें:",
  "ar": "الترتيب حسب:",
  "ur": "ترتیب دیں:",
  "ms": "Susun Mengikut:"
 },
 "Best Match": {
  "hi": "सर्वश्रेष्ठ मिलान",
  "ar": "الأفضل مطابقة",
  "ur": "بہترین مماثلت",
  "ms": "Padanan Terbaik"
 },
 "Fee: Low to High": {
  "hi": "शुल्क: कम से अधिक",
  "ar": "الرسوم: من الأقل إلى الأعلى",
  "ur": "فیس: کم سے زیادہ",
  "ms": "Yuran: Rendah ke Tinggi"
 },
 "Fee: High to Low": {
  "hi": "शुल्क: अधिक से कम",
  "ar": "الرسوم: من الأعلى إلى الأقل",
  "ur": "فیس: زیادہ سے کم",
  "ms": "Yuran: Tinggi ke Rendah"
 },
 "No doctors found. Try a different name or specialty.": {
  "hi": "कोई डॉक्टर नहीं मिला। दूसरा नाम या विशेषज्ञता आज़माएं।",
  "ar": "لم يتم العثور على أطباء. جرّب اسمًا أو تخصصًا آخر.",
  "ur": "کوئی ڈاکٹر نہیں ملا۔ دوسرا نام یا مہارت آزمائیں۔",
  "ms": "Tiada doktor ditemui. Cuba nama atau kepakaran lain."
 },
 "of": {
  "hi": "में से",
  "ar": "من",
  "ur": "میں سے",
  "ms": "daripada"
 },
 "Loading...": {
  "hi": "लोड हो रहा है...",
  "ar": "جارٍ التحميل...",
  "ur": "لوڈ ہو رہا ہے...",
  "ms": "Memuatkan..."
 },
 "Load more doctors": {
  "hi": "और डॉक्टर दिखाएं",
  "ar": "تحميل المزيد من الأطباء",
  "ur": "مزید ڈاکٹر دکھائیں",
  "ms": "Muatkan lagi doktor"
 },
 "Can't find the right doctor?": {
  "hi": "सही डॉक्टर नहीं मिल रहा?",
  "ar": "لا تجد الطبيب المناسب؟",
  "ur": "صحیح ڈاکٹر نہیں مل رہا؟",
  "ms": "Tidak jumpa doktor yang tepat?"
 },
 "Call our hotline and we will help you choose.": {
  "hi": "हमारी हॉटलाइन पर कॉल करें, हम चुनने में मदद करेंगे।",
  "ar": "اتصل بالخط الساخن وسنساعدك على الاختيار.",
  "ur": "ہماری ہاٹ لائن پر کال کریں، ہم انتخاب میں مدد کریں گے۔",
  "ms": "Hubungi talian hotline kami dan kami akan bantu anda memilih."
 },
 "Remove from saved doctors": {
  "hi": "सहेजे गए डॉक्टरों से हटाएं",
  "ar": "إزالة من الأطباء المحفوظين",
  "ur": "محفوظ ڈاکٹروں سے ہٹائیں",
  "ms": "Buang daripada doktor tersimpan"
 },
 "Save doctor": {
  "hi": "डॉक्टर सहेजें",
  "ar": "حفظ الطبيب",
  "ur": "ڈاکٹر محفوظ کریں",
  "ms": "Simpan doktor"
 },
 "Top Rated": {
  "hi": "सर्वोच्च रेटिंग",
  "ar": "الأعلى تقييمًا",
  "ur": "اعلیٰ درجہ بندی",
  "ms": "Penilaian Tertinggi"
 },
 "Verified Doctor": {
  "hi": "सत्यापित डॉक्टर",
  "ar": "طبيب موثّق",
  "ur": "تصدیق شدہ ڈاکٹر",
  "ms": "Doktor Disahkan"
 },
 "Video Consultation": {
  "hi": "वीडियो परामर्श",
  "ar": "استشارة بالفيديو",
  "ur": "ویڈیو مشاورت",
  "ms": "Konsultasi Video"
 },
 "Quick Booking": {
  "hi": "त्वरित बुकिंग",
  "ar": "حجز سريع",
  "ur": "فوری بکنگ",
  "ms": "Tempahan Pantas"
 },
 "Video Call": {
  "hi": "वीडियो कॉल",
  "ar": "مكالمة فيديو",
  "ur": "ویڈیو کال",
  "ms": "Panggilan Video"
 },
 "Search doctors, specialities...": {
  "hi": "डॉक्टर, विशेषज्ञता खोजें...",
  "ar": "ابحث عن الأطباء والتخصصات...",
  "ur": "ڈاکٹر، مہارتیں تلاش کریں...",
  "ms": "Cari doktor, kepakaran..."
 },
 "All": {
  "hi": "सभी",
  "ar": "الكل",
  "ur": "تمام",
  "ms": "Semua"
 },
 "Visit": {
  "hi": "विज़िट",
  "ar": "الزيارة",
  "ur": "وزٹ",
  "ms": "Lawatan"
 },
 "Fee": {
  "hi": "शुल्क",
  "ar": "الرسوم",
  "ur": "فیس",
  "ms": "Yuran"
 },
 "Clear": {
  "hi": "साफ़ करें",
  "ar": "مسح",
  "ur": "صاف کریں",
  "ms": "Kosongkan"
 },
 "found": {
  "hi": "मिले",
  "ar": "تم العثور عليها",
  "ur": "ملے",
  "ms": "ditemui"
 },
 "Saved doctors": {
  "hi": "सहेजे गए डॉक्टर",
  "ar": "الأطباء المحفوظون",
  "ur": "محفوظ ڈاکٹر",
  "ms": "Doktor tersimpan"
 },
 "Sort": {
  "hi": "क्रमबद्ध करें",
  "ar": "ترتيب",
  "ur": "ترتیب",
  "ms": "Susun"
 },
 "Fee ↑": {
  "hi": "शुल्क ↑",
  "ar": "الرسوم ↑",
  "ur": "فیس ↑",
  "ms": "Yuran ↑"
 },
 "Fee ↓": {
  "hi": "शुल्क ↓",
  "ar": "الرسوم ↓",
  "ur": "فیس ↓",
  "ms": "Yuran ↓"
 },
 "No saved doctors in this list. Tap the heart on a doctor to save.": {
  "hi": "इस सूची में कोई सहेजा गया डॉक्टर नहीं है। सहेजने के लिए डॉक्टर पर दिल के निशान पर टैप करें।",
  "ar": "لا يوجد أطباء محفوظون في هذه القائمة. اضغط على القلب عند الطبيب لحفظه.",
  "ur": "اس فہرست میں کوئی محفوظ ڈاکٹر نہیں ہے۔ محفوظ کرنے کے لیے ڈاکٹر پر دل کے نشان پر ٹیپ کریں۔",
  "ms": "Tiada doktor tersimpan dalam senarai ini. Ketik ikon hati pada doktor untuk menyimpan."
 },
 "doctors shown": {
  "hi": "डॉक्टर दिखाए गए",
  "ar": "أطباء معروضون",
  "ur": "ڈاکٹر دکھائے گئے",
  "ms": "doktor ditunjukkan"
 },
 "Your data is secure and confidential": {
  "hi": "आपका डेटा सुरक्षित और गोपनीय है",
  "ar": "بياناتك آمنة وسرية",
  "ur": "آپ کا ڈیٹا محفوظ اور خفیہ ہے",
  "ms": "Data anda selamat dan sulit"
 },
 "Choose a doctor": {
  "hi": "डॉक्टर चुनें",
  "ar": "اختر طبيبًا",
  "ur": "ڈاکٹر منتخب کریں",
  "ms": "Pilih doktor"
 },
 "Pick a video-consultation doctor by specialty and fee.": {
  "hi": "विशेषज्ञता और फीस देखकर वीडियो परामर्श डॉक्टर चुनें।",
  "ar": "اختر طبيب استشارة بالفيديو حسب التخصص والرسوم.",
  "ur": "مہارت اور فیس دیکھ کر ویڈیو مشاورت کے ڈاکٹر کا انتخاب کریں۔",
  "ms": "Pilih doktor konsultasi video mengikut kepakaran dan bayaran."
 },
 "Book a time": {
  "hi": "समय बुक करें",
  "ar": "احجز وقتًا",
  "ur": "وقت بک کریں",
  "ms": "Tempah masa"
 },
 "Choose a convenient date and time and confirm your appointment.": {
  "hi": "सुविधाजनक तारीख़ और समय चुनकर अपॉइंटमेंट पक्का करें।",
  "ar": "اختر تاريخًا ووقتًا مناسبين وأكّد موعدك.",
  "ur": "مناسب تاریخ اور وقت منتخب کر کے اپائنٹمنٹ پکی کریں۔",
  "ms": "Pilih tarikh dan masa yang sesuai dan sahkan janji temu anda."
 },
 "Consult by video": {
  "hi": "वीडियो से परामर्श लें",
  "ar": "استشر بالفيديو",
  "ur": "ویڈیو سے مشورہ لیں",
  "ms": "Konsultasi melalui video"
 },
 "Talk to the doctor on a secure video call from home.": {
  "hi": "घर से सुरक्षित वीडियो कॉल पर डॉक्टर से बात करें।",
  "ar": "تحدث مع الطبيب عبر مكالمة فيديو آمنة من المنزل.",
  "ur": "گھر سے محفوظ ویڈیو کال پر ڈاکٹر سے بات کریں۔",
  "ms": "Bercakap dengan doktor melalui panggilan video selamat dari rumah."
 },
 "Get your prescription": {
  "hi": "प्रिस्क्रिप्शन पाएँ",
  "ar": "احصل على وصفتك",
  "ur": "نسخہ حاصل کریں",
  "ms": "Dapatkan preskripsi anda"
 },
 "Receive a digital prescription and follow-up guidance after the visit.": {
  "hi": "परामर्श के बाद डिजिटल प्रिस्क्रिप्शन और आगे की सलाह पाएँ।",
  "ar": "احصل على وصفة رقمية وإرشادات متابعة بعد الزيارة.",
  "ur": "ملاقات کے بعد ڈیجیٹل نسخہ اور آگے کی رہنمائی حاصل کریں۔",
  "ms": "Terima preskripsi digital dan panduan susulan selepas lawatan."
 },
 "Telemedicine": {
  "hi": "टेलीमेडिसिन",
  "ar": "الطب عن بُعد",
  "ur": "ٹیلی میڈیسن",
  "ms": "Telemedicine"
 },
 "Consult verified doctors by video call from home — across Bangladesh.": {
  "hi": "घर से वीडियो कॉल पर सत्यापित डॉक्टरों से परामर्श लें — पूरे बांग्लादेश में।",
  "ar": "استشر أطباء موثّقين بمكالمة فيديو من المنزل — في كل بنغلاديش.",
  "ur": "گھر سے ویڈیو کال پر تصدیق شدہ ڈاکٹروں سے مشورہ لیں — پورے بنگلہ دیش میں۔",
  "ms": "Konsultasi doktor disahkan melalui panggilan video dari rumah — di seluruh Bangladesh."
 },
 "Find a video-consultation doctor": {
  "hi": "वीडियो परामर्श डॉक्टर खोजें",
  "ar": "ابحث عن طبيب استشارة بالفيديو",
  "ur": "ویڈیو مشاورت کے ڈاکٹر تلاش کریں",
  "ms": "Cari doktor konsultasi video"
 },
 "Do not wait in an emergency": {
  "hi": "आपातकाल में इंतज़ार न करें",
  "ar": "لا تنتظر في حالة طارئة",
  "ur": "ایمرجنسی میں انتظار نہ کریں",
  "ms": "Jangan tunggu dalam kecemasan"
 },
 "If life is at risk, call 999 first. Telemedicine is not a substitute for emergency care.": {
  "hi": "जान को ख़तरा हो तो पहले 999 पर कॉल करें। टेलीमेडिसिन आपातकालीन देखभाल का विकल्प नहीं है।",
  "ar": "إذا كانت الحياة في خطر، اتصل بـ 999 أولًا. الطب عن بُعد ليس بديلًا عن رعاية الطوارئ.",
  "ur": "جان کو خطرہ ہو تو پہلے 999 پر کال کریں۔ ٹیلی میڈیسن ایمرجنسی دیکھ بھال کا متبادل نہیں۔",
  "ms": "Jika nyawa terancam, hubungi 999 dahulu. Telemedicine bukan pengganti rawatan kecemasan."
 },
 "Emergency: 999": {
  "hi": "आपातकाल: 999",
  "ar": "طوارئ: 999",
  "ur": "ایمرجنسی: 999",
  "ms": "Kecemasan: 999"
 },
 "Doctors": {
  "hi": "डॉक्टर",
  "ar": "الأطباء",
  "ur": "ڈاکٹر",
  "ms": "Doktor"
 },
 "Appointments and video consultations with verified specialists.": {
  "hi": "सत्यापित विशेषज्ञों से अपॉइंटमेंट और वीडियो परामर्श।",
  "ar": "مواعيد واستشارات فيديو مع أخصائيين موثّقين.",
  "ur": "تصدیق شدہ ماہرین سے اپائنٹمنٹ اور ویڈیو مشاورت۔",
  "ms": "Janji temu dan konsultasi video dengan pakar disahkan."
 },
 "Hospitals": {
  "hi": "अस्पताल",
  "ar": "المستشفيات",
  "ur": "ہسپتال",
  "ms": "Hospital"
 },
 "Find hospitals, departments and services across Bangladesh.": {
  "hi": "पूरे बांग्लादेश में अस्पताल, विभाग और सेवाएँ खोजें।",
  "ar": "ابحث عن المستشفيات والأقسام والخدمات في كل بنغلاديش.",
  "ur": "پورے بنگلہ دیش میں ہسپتال، شعبے اور خدمات تلاش کریں۔",
  "ms": "Cari hospital, jabatan dan perkhidmatan di seluruh Bangladesh."
 },
 "Diagnostics": {
  "hi": "डायग्नोस्टिक्स",
  "ar": "التشخيص",
  "ur": "ڈائیگنوسٹکس",
  "ms": "Diagnostik"
 },
 "Compare test prices and book online.": {
  "hi": "टेस्ट की कीमतों की तुलना करें और ऑनलाइन बुक करें।",
  "ar": "قارن أسعار الفحوصات واحجز عبر الإنترنت.",
  "ur": "ٹیسٹ کی قیمتوں کا موازنہ کریں اور آن لائن بک کریں۔",
  "ms": "Bandingkan harga ujian dan tempah dalam talian."
 },
 "Medicines": {
  "hi": "दवाएँ",
  "ar": "الأدوية",
  "ur": "ادویات",
  "ms": "Ubat"
 },
 "Order medicines safely, with prescription checks.": {
  "hi": "प्रिस्क्रिप्शन जाँच के साथ सुरक्षित रूप से दवाएँ ऑर्डर करें।",
  "ar": "اطلب الأدوية بأمان مع التحقق من الوصفة.",
  "ur": "نسخے کی جانچ کے ساتھ محفوظ طریقے سے ادویات آرڈر کریں۔",
  "ms": "Pesan ubat dengan selamat, dengan semakan preskripsi."
 },
 "Ambulance": {
  "hi": "एम्बुलेंस",
  "ar": "الإسعاف",
  "ur": "ایمبولینس",
  "ms": "Ambulans"
 },
 "Request a verified ambulance in all 64 districts.": {
  "hi": "सभी 64 ज़िलों में सत्यापित एम्बुलेंस का अनुरोध करें।",
  "ar": "اطلب سيارة إسعاف موثّقة في كل المناطق الـ64.",
  "ur": "تمام 64 اضلاع میں تصدیق شدہ ایمبولینس کی درخواست کریں۔",
  "ms": "Minta ambulans disahkan di semua 64 daerah."
 },
 "Blood Bank": {
  "hi": "ब्लड बैंक",
  "ar": "بنك الدم",
  "ur": "بلڈ بینک",
  "ms": "Bank Darah"
 },
 "Find blood donors and blood banks, always free.": {
  "hi": "रक्तदाता और ब्लड बैंक खोजें, हमेशा मुफ़्त।",
  "ar": "ابحث عن متبرعين بالدم وبنوك دم، مجانًا دائمًا.",
  "ur": "خون کے عطیہ دہندگان اور بلڈ بینک تلاش کریں، ہمیشہ مفت۔",
  "ms": "Cari penderma darah dan bank darah, sentiasa percuma."
 },
 "Home Care": {
  "hi": "होम केयर",
  "ar": "الرعاية المنزلية",
  "ur": "ہوم کیئر",
  "ms": "Penjagaan Rumah"
 },
 "Nurse, caregiver and physiotherapy care at home.": {
  "hi": "घर पर नर्स, केयरगिवर और फिज़ियोथेरेपी देखभाल।",
  "ar": "رعاية تمريض ومقدم رعاية وعلاج طبيعي في المنزل.",
  "ur": "گھر پر نرس، کیئرگیور اور فزیوتھراپی دیکھ بھال۔",
  "ms": "Penjagaan jururawat, penjaga dan fisioterapi di rumah."
 },
 "Doctor consultation by video call from home.": {
  "hi": "घर से वीडियो कॉल पर डॉक्टर परामर्श।",
  "ar": "استشارة طبيب بمكالمة فيديو من المنزل.",
  "ur": "گھر سے ویڈیو کال پر ڈاکٹر کا مشورہ۔",
  "ms": "Konsultasi doktor melalui panggilan video dari rumah."
 },
 "About Us": {
  "hi": "हमारे बारे में",
  "ar": "من نحن",
  "ur": "ہمارے بارے میں",
  "ms": "Tentang Kami"
 },
 "Tshastho is Bangladesh's connected healthcare platform — doctors, hospitals, diagnostics, pharmacy, ambulance, blood bank and home care in one place.": {
  "hi": "Tshastho बांग्लादेश का जुड़ा स्वास्थ्य प्लेटफ़ॉर्म है — डॉक्टर, अस्पताल, डायग्नोस्टिक्स, फ़ार्मेसी, एम्बुलेंस, ब्लड बैंक और होम केयर एक ही जगह।",
  "ar": "Tshastho هي منصة الرعاية الصحية المتصلة في بنغلاديش — أطباء ومستشفيات وتشخيص وصيدلية وإسعاف وبنك دم ورعاية منزلية في مكان واحد.",
  "ur": "Tshastho بنگلہ دیش کا منسلک صحت پلیٹ فارم ہے — ڈاکٹر، ہسپتال، ڈائیگنوسٹکس، فارمیسی، ایمبولینس، بلڈ بینک اور ہوم کیئر ایک ہی جگہ۔",
  "ms": "Tshastho ialah platform penjagaan kesihatan bersambung Bangladesh — doktor, hospital, diagnostik, farmasi, ambulans, bank darah dan penjagaan rumah di satu tempat."
 },
 "Connected Healthcare. Trusted Care.": {
  "hi": "जुड़ी स्वास्थ्य सेवा। विश्वसनीय देखभाल।",
  "ar": "رعاية صحية متصلة. رعاية موثوقة.",
  "ur": "منسلک صحت کی دیکھ بھال۔ قابلِ اعتماد نگہداشت۔",
  "ms": "Penjagaan Kesihatan Bersambung. Penjagaan Dipercayai."
 },
 "Our promise": {
  "hi": "हमारा वादा",
  "ar": "وعدنا",
  "ur": "ہمارا وعدہ",
  "ms": "Janji kami"
 },
 "Verified providers, transparent prices, and 999 first in an emergency — that is the foundation of Tshastho. Blood is never bought or sold; donation is fully voluntary.": {
  "hi": "सत्यापित प्रदाता, पारदर्शी दाम, और आपातकाल में पहले 999 — यही Tshastho की नींव है। रक्त कभी खरीदा या बेचा नहीं जाता; दान पूरी तरह स्वैच्छिक है।",
  "ar": "مقدمون موثّقون وأسعار شفافة و999 أولًا في الطوارئ — هذا أساس Tshastho. الدم لا يُشترى ولا يُباع أبدًا؛ التبرع طوعي بالكامل.",
  "ur": "تصدیق شدہ فراہم کنندگان، شفاف قیمتیں، اور ایمرجنسی میں پہلے 999 — یہی Tshastho کی بنیاد ہے۔ خون کبھی خریدا یا بیچا نہیں جاتا؛ عطیہ مکمل طور پر رضاکارانہ ہے۔",
  "ms": "Penyedia disahkan, harga telus, dan 999 dahulu dalam kecemasan — itulah asas Tshastho. Darah tidak pernah dibeli atau dijual; derma sepenuhnya sukarela."
 },
 "Main services": {
  "hi": "मुख्य सेवाएँ",
  "ar": "الخدمات الرئيسية",
  "ur": "اہم خدمات",
  "ms": "Perkhidmatan utama"
 },
 "Providers": {
  "hi": "प्रदाता",
  "ar": "المقدمون",
  "ur": "فراہم کنندگان",
  "ms": "Penyedia"
 },
 "Ambulance Provider": {
  "hi": "एम्बुलेंस प्रदाता",
  "ar": "مقدم الإسعاف",
  "ur": "ایمبولینس فراہم کنندہ",
  "ms": "Penyedia Ambulans"
 },
 "Home Care Provider": {
  "hi": "होम केयर प्रदाता",
  "ar": "مقدم الرعاية المنزلية",
  "ur": "ہوم کیئر فراہم کنندہ",
  "ms": "Penyedia Penjagaan Rumah"
 },
 "Become a Donor": {
  "hi": "दाता बनें",
  "ar": "كن متبرعًا",
  "ur": "عطیہ دہندہ بنیں",
  "ms": "Jadi Penderma"
 },
 "Support": {
  "hi": "सहायता",
  "ar": "الدعم",
  "ur": "معاونت",
  "ms": "Sokongan"
 },
 "Help Center": {
  "hi": "सहायता केंद्र",
  "ar": "مركز المساعدة",
  "ur": "مدد مرکز",
  "ms": "Pusat Bantuan"
 },
 "FAQ": {
  "hi": "सामान्य प्रश्न",
  "ar": "الأسئلة الشائعة",
  "ur": "عام سوالات",
  "ms": "Soalan Lazim"
 },
 "Contact": {
  "hi": "संपर्क",
  "ar": "اتصل بنا",
  "ur": "رابطہ",
  "ms": "Hubungi"
 },
 "Privacy Policy": {
  "hi": "गोपनीयता नीति",
  "ar": "سياسة الخصوصية",
  "ur": "پرائیویسی پالیسی",
  "ms": "Dasar Privasi"
 },
 "Terms of Service": {
  "hi": "सेवा की शर्तें",
  "ar": "شروط الخدمة",
  "ur": "خدمت کی شرائط",
  "ms": "Terma Perkhidmatan"
 },
 "Sitemap": {
  "hi": "साइटमैप",
  "ar": "خريطة الموقع",
  "ur": "سائٹ میپ",
  "ms": "Peta Laman"
 },
 "All main Tshastho pages in one place.": {
  "hi": "Tshastho के सभी मुख्य पेज एक ही जगह।",
  "ar": "كل صفحات Tshastho الرئيسية في مكان واحد.",
  "ur": "Tshastho کے تمام اہم صفحات ایک ہی جگہ۔",
  "ms": "Semua halaman utama Tshastho di satu tempat."
 },
 "More Services": {
  "hi": "और सेवाएँ",
  "ar": "خدمات أخرى",
  "ur": "مزید خدمات",
  "ms": "Perkhidmatan Lain"
 },
 "Everything You Need": {
  "hi": "आपको जो कुछ चाहिए",
  "ar": "كل ما تحتاجه",
  "ur": "آپ کو جو کچھ چاہیے",
  "ms": "Semua yang Anda Perlukan"
 },
 "Learn More": {
  "hi": "और जानें",
  "ar": "اعرف المزيد",
  "ur": "مزید جانیں",
  "ms": "Ketahui Lebih Lanjut"
 },
 "Your Complete": {
  "hi": "आपका संपूर्ण",
  "ar": "منصتك الكاملة",
  "ur": "آپ کا مکمل",
  "ms": "Platform Lengkap Anda"
 },
 "Healthcare": {
  "hi": "स्वास्थ्य सेवा",
  "ar": "للرعاية الصحية",
  "ur": "صحت کی دیکھ بھال",
  "ms": "Penjagaan Kesihatan"
 },
 "Platform": {
  "hi": "प्लेटफ़ॉर्म",
  "ar": "المتكاملة",
  "ur": "پلیٹ فارم",
  "ms": "Bersepadu"
 },
 "Explore Services": {
  "hi": "सेवाएँ देखें",
  "ar": "استكشف الخدمات",
  "ur": "خدمات دیکھیں",
  "ms": "Terokai Perkhidmatan"
 },
 "Book appointments": {
  "hi": "अपॉइंटमेंट बुक करें",
  "ar": "احجز المواعيد",
  "ur": "اپائنٹمنٹ بک کریں",
  "ms": "Tempah janji temu"
 },
 "Find and book": {
  "hi": "खोजें और बुक करें",
  "ar": "ابحث واحجز",
  "ur": "تلاش کریں اور بک کریں",
  "ms": "Cari dan tempah"
 },
 "Order medicine": {
  "hi": "दवा ऑर्डर करें",
  "ar": "اطلب الدواء",
  "ur": "دوا آرڈر کریں",
  "ms": "Pesan ubat"
 },
 "Find donors": {
  "hi": "दाता खोजें",
  "ar": "ابحث عن متبرعين",
  "ur": "عطیہ دہندگان تلاش کریں",
  "ms": "Cari penderma"
 }
};

const EXTRA6_PERFECT: Record<string, { hi: string; ar: string; ur: string; ms: string }> = {
  "Register as a Blood Donor": { hi: "रक्तदाता के रूप में पंजीकरण करें", ar: "سجّل كمتبرع بالدم", ur: "خون عطیہ کرنے والے کے طور پر رجسٹر کریں", ms: "Daftar sebagai Penderma Darah" },
  "Blood Group": { hi: "रक्त समूह", ar: "فصيلة الدم", ur: "خون کا گروپ", ms: "Kumpulan Darah" },
  "Last Donation Date": { hi: "अंतिम रक्तदान की तिथि", ar: "تاريخ آخر تبرع", ur: "آخری عطیے کی تاریخ", ms: "Tarikh Derma Terakhir" },
  "Are you eligible to donate?": { hi: "क्या आप रक्तदान के लिए योग्य हैं?", ar: "هل أنت مؤهل للتبرع؟", ur: "کیا آپ عطیہ دینے کے اہل ہیں؟", ms: "Adakah anda layak menderma?" },
  "Donate Blood, Save a Life": { hi: "रक्तदान करें, जीवन बचाएं", ar: "تبرع بالدم، أنقذ حياة", ur: "خون عطیہ کریں، زندگی بچائیں", ms: "Derma Darah, Selamatkan Nyawa" },
  "Find a Blood Donor": { hi: "रक्तदाता खोजें", ar: "ابحث عن متبرع بالدم", ur: "خون عطیہ کرنے والا تلاش کریں", ms: "Cari Penderma Darah" },
  "Blood Request": { hi: "रक्त का अनुरोध", ar: "طلب دم", ur: "خون کی درخواست", ms: "Permintaan Darah" },
  "Urgent Blood Needed": { hi: "तत्काल रक्त की आवश्यकता है", ar: "مطلوب دم بشكل عاجل", ur: "فوری خون درکار ہے", ms: "Darah Diperlukan Segera" },
  "Donor Registration Successful": { hi: "दाता पंजीकरण सफल रहा", ar: "تم تسجيل المتبرع بنجاح", ur: "عطیہ دہندہ کی رجسٹریشن کامیاب ہو گئی", ms: "Pendaftaran Penderma Berjaya" },
  "Thank you for registering as a donor": { hi: "दाता के रूप में पंजीकरण करने के लिए धन्यवाद", ar: "شكراً لتسجيلك كمتبرع", ur: "عطیہ دہندہ کے طور پر رجسٹر کرنے کا شکریہ", ms: "Terima kasih kerana mendaftar sebagai penderma" },
  "Your blood group is required": { hi: "आपका रक्त समूह आवश्यक है", ar: "فصيلة دمك مطلوبة", ur: "آپ کے خون کا گروپ درکار ہے", ms: "Kumpulan darah anda diperlukan" },
  "Please enter a valid mobile number": { hi: "कृपया एक वैध मोबाइल नंबर दर्ज करें", ar: "يرجى إدخال رقم جوال صحيح", ur: "براہ کرم درست موبائل نمبر درج کریں", ms: "Sila masukkan nombor telefon bimbit yang sah" },
  "My Wallet": { hi: "मेरा वॉलेट", ar: "محفظتي", ur: "میرا والیٹ", ms: "Dompet Saya" },
  "Wallet Balance": { hi: "वॉलेट शेष राशि", ar: "رصيد المحفظة", ur: "والیٹ بیلنس", ms: "Baki Dompet" },
  "Add Money": { hi: "पैसे जोड़ें", ar: "أضف مالاً", ur: "رقم شامل کریں", ms: "Tambah Wang" },
  "Transaction History": { hi: "लेनदेन इतिहास", ar: "سجل المعاملات", ur: "لین دین کی تاریخ", ms: "Sejarah Transaksi" },
  "Payment Successful": { hi: "भुगतान सफल रहा", ar: "تم الدفع بنجاح", ur: "ادائیگی کامیاب ہو گئی", ms: "Pembayaran Berjaya" },
  "Payment Failed": { hi: "भुगतान असफल रहा", ar: "فشل الدفع", ur: "ادائیگی ناکام ہو گئی", ms: "Pembayaran Gagal" },
  "Refund": { hi: "धनवापसी", ar: "استرداد", ur: "رقم کی واپسی", ms: "Bayaran Balik" },
  "Withdraw Money": { hi: "पैसे निकालें", ar: "اسحب المال", ur: "رقم نکالیں", ms: "Keluarkan Wang" },
  "Available Balance": { hi: "उपलब्ध शेष राशि", ar: "الرصيد المتاح", ur: "دستیاب بیلنس", ms: "Baki Tersedia" },
  "No transactions yet": { hi: "अभी तक कोई लेनदेन नहीं", ar: "لا توجد معاملات بعد", ur: "ابھی تک کوئی لین دین نہیں", ms: "Tiada transaksi lagi" },
  "Help Center": { hi: "सहायता केंद्र", ar: "مركز المساعدة", ur: "مدد کا مرکز", ms: "Pusat Bantuan" },
  "Frequently Asked Questions": { hi: "अक्सर पूछे जाने वाले प्रश्न", ar: "الأسئلة الشائعة", ur: "اکثر پوچھے جانے والے سوالات", ms: "Soalan Lazim" },
  "How do I book an appointment?": { hi: "मैं अपॉइंटमेंट कैसे बुक करूँ?", ar: "كيف أحجز موعداً؟", ur: "میں اپائنٹمنٹ کیسے بک کروں؟", ms: "Bagaimana saya menempah janji temu?" },
  "How can I cancel my booking?": { hi: "मैं अपनी बुकिंग कैसे रद्द कर सकता हूँ?", ar: "كيف يمكنني إلغاء حجزي؟", ur: "میں اپنی بکنگ کیسے منسوخ کر سکتا ہوں؟", ms: "Bagaimana saya boleh membatalkan tempahan saya?" },
  "How do I order medicine?": { hi: "मैं दवा कैसे ऑर्डर करूँ?", ar: "كيف أطلب الدواء؟", ur: "میں دوا کیسے آرڈر کروں؟", ms: "Bagaimana saya memesan ubat?" },
  "How does home care work?": { hi: "होम केयर कैसे काम करती है?", ar: "كيف تعمل الرعاية المنزلية؟", ur: "گھریلو نگہداشت کیسے کام کرتی ہے؟", ms: "Bagaimana penjagaan di rumah berfungsi?" },
  "How do I call an ambulance?": { hi: "मैं एम्बुलेंस कैसे बुलाऊँ?", ar: "كيف أطلب سيارة إسعاف؟", ur: "میں ایمبولینس کیسے بلاؤں؟", ms: "Bagaimana saya memanggil ambulans?" },
  "Contact Support": { hi: "सहायता से संपर्क करें", ar: "اتصل بالدعم", ur: "سپورٹ سے رابطہ کریں", ms: "Hubungi Sokongan" },
  "Still need help?": { hi: "क्या अभी भी सहायता चाहिए?", ar: "هل ما زلت بحاجة إلى مساعدة؟", ur: "کیا اب بھی مدد درکار ہے؟", ms: "Masih memerlukan bantuan?" },
  "Search for help": { hi: "सहायता खोजें", ar: "ابحث عن المساعدة", ur: "مدد تلاش کریں", ms: "Cari bantuan" },
  "Privacy Policy": { hi: "गोपनीयता नीति", ar: "سياسة الخصوصية", ur: "رازداری کی پالیسی", ms: "Dasar Privasi" },
  "Terms and Conditions": { hi: "नियम और शर्तें", ar: "الشروط والأحكام", ur: "شرائط و ضوابط", ms: "Terma dan Syarat" },
  "Terms of Service": { hi: "सेवा की शर्तें", ar: "شروط الخدمة", ur: "سروس کی شرائط", ms: "Terma Perkhidmatan" },
  "Contact Us": { hi: "हमसे संपर्क करें", ar: "اتصل بنا", ur: "ہم سے رابطہ کریں", ms: "Hubungi Kami" },
  "Send us a message": { hi: "हमें संदेश भेजें", ar: "أرسل لنا رسالة", ur: "ہمیں پیغام بھیجیں", ms: "Hantar mesej kepada kami" },
  "Your Name": { hi: "आपका नाम", ar: "اسمك", ur: "آپ کا نام", ms: "Nama Anda" },
  "Email Address": { hi: "ईमेल पता", ar: "عنوان البريد الإلكتروني", ur: "ای میل ایڈریس", ms: "Alamat E-mel" },
  "Subject": { hi: "विषय", ar: "الموضوع", ur: "موضوع", ms: "Subjek" },
  "Message": { hi: "संदेश", ar: "الرسالة", ur: "پیغام", ms: "Mesej" },
  "Send Message": { hi: "संदेश भेजें", ar: "إرسال الرسالة", ur: "پیغام بھیجیں", ms: "Hantar Mesej" },
  "We respect your privacy": { hi: "हम आपकी गोपनीयता का सम्मान करते हैं", ar: "نحن نحترم خصوصيتك", ur: "ہم آپ کی رازداری کا احترام کرتے ہیں", ms: "Kami menghormati privasi anda" },
  "By using this service, you agree to our terms": { hi: "इस सेवा का उपयोग करके, आप हमारी शर्तों से सहमत होते हैं", ar: "باستخدامك هذه الخدمة، فأنت توافق على شروطنا", ur: "اس سروس کو استعمال کر کے آپ ہماری شرائط سے اتفاق کرتے ہیں", ms: "Dengan menggunakan perkhidmatan ini, anda bersetuju dengan terma kami" },
  "My Profile": { hi: "मेरी प्रोफ़ाइल", ar: "ملفي الشخصي", ur: "میری پروفائل", ms: "Profil Saya" },
  "Edit Profile": { hi: "प्रोफ़ाइल संपादित करें", ar: "تعديل الملف الشخصي", ur: "پروفائل میں ترمیم کریں", ms: "Edit Profil" },
  "Dashboard": { hi: "डैशबोर्ड", ar: "لوحة التحكم", ur: "ڈیش بورڈ", ms: "Papan Pemuka" },
  "My Appointments": { hi: "मेरे अपॉइंटमेंट", ar: "مواعيدي", ur: "میری اپائنٹمنٹس", ms: "Janji Temu Saya" },
  "My Orders": { hi: "मेरे ऑर्डर", ar: "طلباتي", ur: "میرے آرڈرز", ms: "Pesanan Saya" },
  "My Bookings": { hi: "मेरी बुकिंग", ar: "حجوزاتي", ur: "میری بکنگز", ms: "Tempahan Saya" },
  "Settings": { hi: "सेटिंग्स", ar: "الإعدادات", ur: "ترتیبات", ms: "Tetapan" },
  "Change Password": { hi: "पासवर्ड बदलें", ar: "تغيير كلمة المرور", ur: "پاس ورڈ تبدیل کریں", ms: "Tukar Kata Laluan" },
  "Logout": { hi: "लॉगआउट करें", ar: "تسجيل الخروج", ur: "لاگ آؤٹ کریں", ms: "Log Keluar" },
  "Notifications": { hi: "सूचनाएं", ar: "الإشعارات", ur: "اطلاعات", ms: "Pemberitahuan" },
  "Save Changes": { hi: "परिवर्तन सहेजें", ar: "حفظ التغييرات", ur: "تبدیلیاں محفوظ کریں", ms: "Simpan Perubahan" },
  "Welcome back": { hi: "पुनः स्वागत है", ar: "مرحباً بعودتك", ur: "خوش آمدید واپسی پر", ms: "Selamat kembali" },
  "Assalamu Alaikum! I am Tee": { hi: "अस्सलामु अलैकुम! मैं Tee हूँ", ar: "السلام عليكم! أنا Tee", ur: "السلام علیکم! میں Tee ہوں", ms: "Assalamu Alaikum! Saya Tee" },
  "Hello! How can I help you today?": { hi: "नमस्ते! आज मैं आपकी कैसे सहायता कर सकता हूँ?", ar: "مرحباً! كيف يمكنني مساعدتك اليوم؟", ur: "ہیلو! آج میں آپ کی کیسے مدد کر سکتا ہوں؟", ms: "Helo! Bagaimana saya boleh membantu anda hari ini?" },
  "Find a Doctor": { hi: "डॉक्टर खोजें", ar: "ابحث عن طبيب", ur: "ڈاکٹر تلاش کریں", ms: "Cari Doktor" },
  "Book an Appointment": { hi: "अपॉइंटमेंट बुक करें", ar: "احجز موعداً", ur: "اپائنٹمنٹ بک کریں", ms: "Tempah Janji Temu" },
  "Order Medicine": { hi: "दवा ऑर्डर करें", ar: "اطلب الدواء", ur: "دوا آرڈر کریں", ms: "Pesan Ubat" },
  "Call an Ambulance": { hi: "एम्बुलेंस बुलाएं", ar: "اطلب سيارة إسعاف", ur: "ایمبولینس بلائیں", ms: "Panggil Ambulans" },
  "Find Blood": { hi: "रक्त खोजें", ar: "ابحث عن دم", ur: "خون تلاش کریں", ms: "Cari Darah" },
  "Book Home Care": { hi: "होम केयर बुक करें", ar: "احجز الرعاية المنزلية", ur: "گھریلو نگہداشت بک کریں", ms: "Tempah Penjagaan di Rumah" },
  "Talk to Tee": { hi: "Tee से बात करें", ar: "تحدث مع Tee", ur: "Tee سے بات کریں", ms: "Berbual dengan Tee" },
  "Hey Tee": { hi: "हे Tee", ar: "مرحباً Tee", ur: "ہیلو Tee", ms: "Hai Tee" },
  "In an emergency, call 999 first": { hi: "आपात स्थिति में पहले 999 पर कॉल करें", ar: "في حالة الطوارئ، اتصل بـ 999 أولاً", ur: "ہنگامی صورتحال میں پہلے 999 پر کال کریں", ms: "Dalam kecemasan, hubungi 999 terlebih dahulu" },
  "Tee is a helper, not a doctor": { hi: "Tee एक सहायक है, डॉक्टर नहीं", ar: "Tee مساعد وليس طبيباً", ur: "Tee ایک مددگار ہے، ڈاکٹر نہیں", ms: "Tee ialah pembantu, bukan doktor" },
  "Hospitals Near You": { hi: "आपके पास के अस्पताल", ar: "المستشفيات القريبة منك", ur: "آپ کے قریب ہسپتال", ms: "Hospital Berdekatan Anda" },
  "Find a Hospital": { hi: "अस्पताल खोजें", ar: "ابحث عن مستشفى", ur: "ہسپتال تلاش کریں", ms: "Cari Hospital" },
  "Hospital Details": { hi: "अस्पताल का विवरण", ar: "تفاصيل المستشفى", ur: "ہسپتال کی تفصیلات", ms: "Butiran Hospital" },
  "Emergency Department": { hi: "आपातकालीन विभाग", ar: "قسم الطوارئ", ur: "ہنگامی شعبہ", ms: "Jabatan Kecemasan" },
  "ICU Available": { hi: "आईसीयू उपलब्ध है", ar: "العناية المركزة متاحة", ur: "آئی سی یو دستیاب ہے", ms: "ICU Tersedia" },
  "Available Beds": { hi: "उपलब्ध बिस्तर", ar: "الأسرة المتاحة", ur: "دستیاب بستر", ms: "Katil Tersedia" },
  "Diagnostic Centers": { hi: "डायग्नोस्टिक सेंटर", ar: "مراكز التشخيص", ur: "تشخیصی مراکز", ms: "Pusat Diagnostik" },
  "Book a Lab Test": { hi: "लैब टेस्ट बुक करें", ar: "احجز فحصاً مخبرياً", ur: "لیب ٹیسٹ بک کریں", ms: "Tempah Ujian Makmal" },
  "Test Reports": { hi: "टेस्ट रिपोर्ट", ar: "تقارير الفحص", ur: "ٹیسٹ رپورٹس", ms: "Laporan Ujian" },
  "Home Sample Collection": { hi: "घर से नमूना संग्रह", ar: "جمع العينات من المنزل", ur: "گھر سے نمونہ جمع کرنا", ms: "Pengambilan Sampel di Rumah" },
  "Report Ready": { hi: "रिपोर्ट तैयार है", ar: "التقرير جاهز", ur: "رپورٹ تیار ہے", ms: "Laporan Siap" },
  "Blood Bank": { hi: "ब्लड बैंक", ar: "بنك الدم", ur: "بلڈ بینک", ms: "Bank Darah" },
  "Available Blood Units": { hi: "उपलब्ध रक्त इकाइयाँ", ar: "وحدات الدم المتاحة", ur: "دستیاب خون کی اکائیاں", ms: "Unit Darah Tersedia" },
  "Blood Stock": { hi: "रक्त स्टॉक", ar: "مخزون الدم", ur: "خون کا اسٹاک", ms: "Stok Darah" },
  "Request Blood": { hi: "रक्त का अनुरोध करें", ar: "اطلب الدم", ur: "خون کی درخواست کریں", ms: "Minta Darah" },
  "Donor List": { hi: "दाता सूची", ar: "قائمة المتبرعين", ur: "عطیہ دہندگان کی فہرست", ms: "Senarai Penderma" },
  "Blood Camp": { hi: "रक्तदान शिविर", ar: "مخيم التبرع بالدم", ur: "بلڈ کیمپ", ms: "Kem Derma Darah" },
  "Search by District": { hi: "जिले के अनुसार खोजें", ar: "ابحث حسب المنطقة", ur: "ضلع کے مطابق تلاش کریں", ms: "Cari mengikut Daerah" },
  "Open Now": { hi: "अभी खुला है", ar: "مفتوح الآن", ur: "ابھی کھلا ہے", ms: "Buka Sekarang" },
  "View Details": { hi: "विवरण देखें", ar: "عرض التفاصيل", ur: "تفصیلات دیکھیں", ms: "Lihat Butiran" },
  "Call Now": { hi: "अभी कॉल करें", ar: "اتصل الآن", ur: "ابھی کال کریں", ms: "Hubungi Sekarang" },
  "Get Directions": { hi: "दिशा-निर्देश प्राप्त करें", ar: "احصل على الاتجاهات", ur: "راستہ حاصل کریں", ms: "Dapatkan Arah" },
};

const EXTRA6_PERFECT2: Record<string, L4> = {
 "Help": {
  "hi": "सहायता",
  "ar": "مساعدة",
  "ur": "مدد",
  "ms": "Bantuan"
 },
 "Privacy": {
  "hi": "गोपनीयता",
  "ar": "الخصوصية",
  "ur": "رازداری",
  "ms": "Privasi"
 },
 "Terms": {
  "hi": "शर्तें",
  "ar": "الشروط",
  "ur": "شرائط",
  "ms": "Syarat"
 },
 "Wallet": {
  "hi": "वॉलेट",
  "ar": "المحفظة",
  "ur": "والٹ",
  "ms": "Dompet"
 },
 "In an emergency call": {
  "hi": "आपात स्थिति में कॉल करें",
  "ar": "في حالة الطوارئ اتصل بـ",
  "ur": "ایمرجنسی میں کال کریں",
  "ms": "Dalam kecemasan hubungi"
 },
 "Help Centre": {
  "hi": "सहायता केंद्र",
  "ar": "مركز المساعدة",
  "ur": "مدد مرکز",
  "ms": "Pusat Bantuan"
 },
 "Help with bookings, payments, reports and your account.": {
  "hi": "बुकिंग, भुगतान, रिपोर्ट और खाते में सहायता।",
  "ar": "مساعدة في الحجوزات والمدفوعات والتقارير وحسابك.",
  "ur": "بکنگ، ادائیگی، رپورٹس اور اکاؤنٹ میں مدد۔",
  "ms": "Bantuan tempahan, bayaran, laporan dan akaun anda."
 },
 "How do I book?": {
  "hi": "बुकिंग कैसे करूँ?",
  "ar": "كيف أحجز؟",
  "ur": "بکنگ کیسے کروں؟",
  "ms": "Bagaimana cara menempah?"
 },
 "Choose a service from Doctors, Diagnostics, Ambulance or Home Care and complete the steps.": {
  "hi": "Doctors, Diagnostics, Ambulance या Home Care से सेवा चुनकर चरण पूरे करें।",
  "ar": "اختر خدمة من الأطباء أو التشخيص أو الإسعاف أو الرعاية المنزلية وأكمل الخطوات.",
  "ur": "ڈاکٹرز، ڈائیگناسٹکس، ایمبولینس یا ہوم کیئر سے سروس منتخب کر کے مراحل مکمل کریں۔",
  "ms": "Pilih perkhidmatan daripada Doktor, Diagnostik, Ambulans atau Penjagaan Rumah dan lengkapkan langkah."
 },
 "Where is my report?": {
  "hi": "मेरी रिपोर्ट कहाँ है?",
  "ar": "أين تقريري؟",
  "ur": "میری رپورٹ کہاں ہے؟",
  "ms": "Di mana laporan saya?"
 },
 "Log in and open the reports section of your dashboard.": {
  "hi": "लॉग इन करके dashboard के रिपोर्ट भाग को खोलें।",
  "ar": "سجّل الدخول وافتح قسم التقارير في لوحة التحكم.",
  "ur": "لاگ ان کر کے ڈیش بورڈ کا رپورٹس حصہ کھولیں۔",
  "ms": "Log masuk dan buka bahagian laporan papan pemuka."
 },
 "Refunds": {
  "hi": "रिफंड",
  "ar": "المبالغ المستردة",
  "ur": "ریفنڈ",
  "ms": "Bayaran balik"
 },
 "Refunds follow the cancellation rules to your wallet or original payment method.": {
  "hi": "रिफंड रद्दीकरण नियमों के अनुसार वॉलेट या मूल भुगतान विधि में जाएगा।",
  "ar": "تتبع المبالغ المستردة قواعد الإلغاء إلى محفظتك أو وسيلة الدفع الأصلية.",
  "ur": "ریفنڈ منسوخی کے قواعد کے مطابق والٹ یا اصل ادائیگی کے طریقے میں جائے گا۔",
  "ms": "Bayaran balik mengikut peraturan pembatalan ke dompet atau kaedah bayaran asal."
 },
 "Answers to the most common questions.": {
  "hi": "सबसे आम प्रश्नों के उत्तर।",
  "ar": "إجابات عن الأسئلة الأكثر شيوعاً.",
  "ur": "عام سوالات کے جوابات۔",
  "ms": "Jawapan kepada soalan paling lazim."
 },
 "Can blood be bought?": {
  "hi": "क्या रक्त खरीदा जा सकता है?",
  "ar": "هل يمكن شراء الدم؟",
  "ur": "کیا خون خریدا جا سکتا ہے؟",
  "ms": "Bolehkah darah dibeli?"
 },
 "No. Blood donation is fully voluntary; blood is never bought or sold.": {
  "hi": "नहीं। रक्तदान पूरी तरह स्वैच्छिक है; रक्त कभी खरीदा या बेचा नहीं जाता।",
  "ar": "لا. التبرع بالدم تطوعي بالكامل؛ لا يُشترى الدم أو يُباع أبداً.",
  "ur": "نہیں۔ خون کا عطیہ مکمل رضاکارانہ ہے؛ خون کبھی خریدا یا بیچا نہیں جاتا۔",
  "ms": "Tidak. Derma darah sepenuhnya sukarela; darah tidak pernah dibeli atau dijual."
 },
 "Does Tee diagnose?": {
  "hi": "क्या Tee निदान करता है?",
  "ar": "هل يشخّص Tee؟",
  "ur": "کیا Tee تشخیص کرتا ہے؟",
  "ms": "Adakah Tee membuat diagnosis?"
 },
 "No, Tee is a helper; diagnosis and prescription are the doctor's job.": {
  "hi": "नहीं, Tee सहायक है; निदान और prescription डॉक्टर का काम है।",
  "ar": "لا، Tee مساعد؛ التشخيص والوصفة من عمل الطبيب.",
  "ur": "نہیں، Tee مددگار ہے؛ تشخیص اور نسخہ ڈاکٹر کا کام ہے۔",
  "ms": "Tidak, Tee ialah pembantu; diagnosis dan preskripsi tugas doktor."
 },
 "What in an emergency?": {
  "hi": "आपात स्थिति में क्या करें?",
  "ar": "ماذا في حالة الطوارئ؟",
  "ur": "ایمرجنسی میں کیا کریں؟",
  "ms": "Apa dalam kecemasan?"
 },
 "Call 999 first, then request an ambulance.": {
  "hi": "पहले 999 पर कॉल करें, फिर ambulance का अनुरोध करें।",
  "ar": "اتصل بـ 999 أولاً، ثم اطلب سيارة إسعاف.",
  "ur": "پہلے 999 پر کال کریں، پھر ایمبولینس کی درخواست کریں۔",
  "ms": "Hubungi 999 dahulu, kemudian minta ambulans."
 },
 "How your information is protected.": {
  "hi": "आपकी जानकारी कैसे सुरक्षित रहती है।",
  "ar": "كيف تُحمى معلوماتك.",
  "ur": "آپ کی معلومات کیسے محفوظ رہتی ہیں۔",
  "ms": "Bagaimana maklumat anda dilindungi."
 },
 "What we collect": {
  "hi": "हम क्या एकत्र करते हैं",
  "ar": "ما نجمعه",
  "ur": "ہم کیا جمع کرتے ہیں",
  "ms": "Apa yang kami kumpul"
 },
 "Information needed for your account, bookings and services.": {
  "hi": "आपके खाते, बुकिंग और सेवाओं के लिए आवश्यक जानकारी।",
  "ar": "المعلومات اللازمة لحسابك وحجوزاتك وخدماتك.",
  "ur": "آپ کے اکاؤنٹ، بکنگ اور خدمات کے لیے ضروری معلومات۔",
  "ms": "Maklumat yang diperlukan untuk akaun, tempahan dan perkhidmatan anda."
 },
 "Sharing": {
  "hi": "साझा करना",
  "ar": "المشاركة",
  "ur": "اشتراک",
  "ms": "Perkongsian"
 },
 "Personal data is never sold; it is shared only with your care provider.": {
  "hi": "व्यक्तिगत डेटा कभी बेचा नहीं जाता; केवल आपके care provider के साथ साझा होता है।",
  "ar": "لا تُباع البيانات الشخصية أبداً؛ تُشارك فقط مع مقدم الرعاية الخاص بك.",
  "ur": "ذاتی ڈیٹا کبھی نہیں بیچا جاتا؛ صرف آپ کے کیئر فراہم کنندہ کے ساتھ شیئر ہوتا ہے۔",
  "ms": "Data peribadi tidak pernah dijual; hanya dikongsi dengan penyedia penjagaan anda."
 },
 "Your rights": {
  "hi": "आपके अधिकार",
  "ar": "حقوقك",
  "ur": "آپ کے حقوق",
  "ms": "Hak anda"
 },
 "You can view and correct your information from your profile.": {
  "hi": "आप profile से अपनी जानकारी देख और सुधार सकते हैं।",
  "ar": "يمكنك عرض معلوماتك وتصحيحها من ملفك الشخصي.",
  "ur": "آپ پروفائل سے اپنی معلومات دیکھ اور درست کر سکتے ہیں۔",
  "ms": "Anda boleh melihat dan membetulkan maklumat dari profil anda."
 },
 "Rules for using Tshastho.": {
  "hi": "Tshastho उपयोग के नियम।",
  "ar": "قواعد استخدام Tshastho.",
  "ur": "Tshastho استعمال کے قواعد۔",
  "ms": "Peraturan menggunakan Tshastho."
 },
 "Services": {
  "hi": "सेवाएँ",
  "ar": "الخدمات",
  "ur": "خدمات",
  "ms": "Perkhidmatan"
 },
 "Doctors, hospitals, diagnostics, pharmacy, ambulance, blood bank and home care through verified providers.": {
  "hi": "सत्यापित प्रदाताओं के माध्यम से डॉक्टर, अस्पताल, डायग्नोस्टिक, फार्मेसी, ambulance, blood bank और home care।",
  "ar": "أطباء ومستشفيات وتشخيص وصيدلية وإسعاف وبنك دم ورعاية منزلية عبر مقدمين موثقين.",
  "ur": "تصدیق شدہ فراہم کنندگان کے ذریعے ڈاکٹرز، ہسپتال، ڈائیگناسٹکس، فارمیسی، ایمبولینس، بلڈ بینک اور ہوم کیئر۔",
  "ms": "Doktor, hospital, diagnostik, farmasi, ambulans, bank darah dan penjagaan rumah melalui penyedia disahkan."
 },
 "Prescriptions": {
  "hi": "Prescription",
  "ar": "الوصفات الطبية",
  "ur": "نسخے",
  "ms": "Preskripsi"
 },
 "Prescription medicines require a valid prescription upload.": {
  "hi": "Prescription दवाओं के लिए वैध prescription upload आवश्यक है।",
  "ar": "تتطلب أدوية الوصفة رفع وصفة صالحة.",
  "ur": "نسخے کی ادویات کے لیے درست نسخہ اپ لوڈ ضروری ہے۔",
  "ms": "Ubat preskripsi memerlukan muat naik preskripsi yang sah."
 },
 "Not an emergency service": {
  "hi": "आपातकालीन सेवा नहीं",
  "ar": "ليست خدمة طوارئ",
  "ur": "ایمرجنسی سروس نہیں",
  "ms": "Bukan perkhidmatan kecemasan"
 },
 "Tshastho is not an emergency service; call 999 if life is at risk.": {
  "hi": "Tshastho आपातकालीन सेवा नहीं है; जीवन खतरे में हो तो 999 पर कॉल करें।",
  "ar": "Tshastho ليست خدمة طوارئ؛ اتصل بـ 999 إذا كانت الحياة في خطر.",
  "ur": "Tshastho ایمرجنسی سروس نہیں ہے؛ جان خطرے میں ہو تو 999 پر کال کریں۔",
  "ms": "Tshastho bukan perkhidmatan kecemasan; hubungi 999 jika nyawa terancam."
 },
 "Get in touch with us.": {
  "hi": "हमसे संपर्क करें।",
  "ar": "تواصل معنا.",
  "ur": "ہم سے رابطہ کریں۔",
  "ms": "Hubungi kami."
 },
 "Send a message through the Help page or Tee.": {
  "hi": "Help पेज या Tee के माध्यम से संदेश भेजें।",
  "ar": "أرسل رسالة عبر صفحة المساعدة أو Tee.",
  "ur": "مدد کے صفحے یا Tee کے ذریعے پیغام بھیجیں۔",
  "ms": "Hantar mesej melalui halaman Bantuan atau Tee."
 },
 "Emergency": {
  "hi": "आपातकाल",
  "ar": "الطوارئ",
  "ur": "ایمرجنسی",
  "ms": "Kecemasan"
 },
 "In an emergency call 999.": {
  "hi": "आपात स्थिति में 999 पर कॉल करें।",
  "ar": "في حالة الطوارئ اتصل بـ 999.",
  "ur": "ایمرجنسی میں 999 پر کال کریں۔",
  "ms": "Dalam kecemasan hubungi 999."
 },
 "Register as a doctor, hospital, lab, pharmacy, ambulance or home-care provider.": {
  "hi": "डॉक्टर, अस्पताल, lab, pharmacy, ambulance या home-care प्रदाता के रूप में पंजीकरण करें।",
  "ar": "سجّل كطبيب أو مستشفى أو مختبر أو صيدلية أو إسعاف أو مقدم رعاية منزلية.",
  "ur": "ڈاکٹر، ہسپتال، لیب، فارمیسی، ایمبولینس یا ہوم کیئر فراہم کنندہ کے طور پر رجسٹر کریں۔",
  "ms": "Daftar sebagai doktor, hospital, makmal, farmasi, ambulans atau penyedia penjagaan rumah."
 },
 "Balance, refunds and transactions in one place.": {
  "hi": "बैलेंस, रिफंड और लेनदेन एक जगह।",
  "ar": "الرصيد والمبالغ المستردة والمعاملات في مكان واحد.",
  "ur": "بیلنس، ریفنڈ اور لین دین ایک جگہ۔",
  "ms": "Baki, bayaran balik dan transaksi di satu tempat."
 },
 "Balance": {
  "hi": "बैलेंस",
  "ar": "الرصيد",
  "ur": "بیلنس",
  "ms": "Baki"
 },
 "Log in to see your real balance in the dashboard.": {
  "hi": "असली बैलेंस देखने के लिए लॉग इन करके dashboard देखें।",
  "ar": "سجّل الدخول لرؤية رصيدك الحقيقي في لوحة التحكم.",
  "ur": "اصل بیلنس دیکھنے کے لیے لاگ ان کر کے ڈیش بورڈ دیکھیں۔",
  "ms": "Log masuk untuk melihat baki sebenar di papan pemuka."
 },
 "Approved refunds are added to your wallet.": {
  "hi": "स्वीकृत रिफंड आपके वॉलेट में जुड़ता है।",
  "ar": "تُضاف المبالغ المستردة المعتمدة إلى محفظتك.",
  "ur": "منظور شدہ ریفنڈ آپ کے والٹ میں شامل ہوتا ہے۔",
  "ms": "Bayaran balik yang diluluskan ditambah ke dompet anda."
 },
 "Transaction history": {
  "hi": "लेनदेन इतिहास",
  "ar": "سجل المعاملات",
  "ur": "لین دین کی تاریخ",
  "ms": "Sejarah transaksi"
 },
 "A receipt is kept for every deposit and payment.": {
  "hi": "हर जमा और भुगतान की रसीद रखी जाती है।",
  "ar": "يُحتفظ بإيصال لكل إيداع ودفعة.",
  "ur": "ہر جمع اور ادائیگی کی رسید محفوظ رہتی ہے۔",
  "ms": "Resit disimpan untuk setiap deposit dan bayaran."
 }
};
const EXTRA6_TEE: Record<string, L4> = {
 "👨‍⚕️ Doctor booking": {
  "hi": "👨‍⚕️ डॉक्टर बुकिंग",
  "ar": "👨‍⚕️ حجز طبيب",
  "ur": "👨‍⚕️ ڈاکٹر بکنگ",
  "ms": "👨‍⚕️ Tempahan doktor"
 },
 "💊 Order medicine": {
  "hi": "💊 दवा ऑर्डर",
  "ar": "💊 طلب الدواء",
  "ur": "💊 دوا آرڈر",
  "ms": "💊 Pesan ubat"
 },
 "🧪 Test booking": {
  "hi": "🧪 टेस्ट बुकिंग",
  "ar": "🧪 حجز فحص",
  "ur": "🧪 ٹیسٹ بکنگ",
  "ms": "🧪 Tempahan ujian"
 },
 "🩸 Blood donor": {
  "hi": "🩸 रक्तदाता",
  "ar": "🩸 متبرع بالدم",
  "ur": "🩸 خون کا عطیہ دہندہ",
  "ms": "🩸 Penderma darah"
 },
 "🚑 Ambulance": {
  "hi": "🚑 एम्बुलेंस",
  "ar": "🚑 سيارة إسعاف",
  "ur": "🚑 ایمبولینس",
  "ms": "🚑 Ambulans"
 },
 "📄 Explain my report": {
  "hi": "📄 मेरी रिपोर्ट समझाएँ",
  "ar": "📄 اشرح تقريري",
  "ur": "📄 میری رپورٹ سمجھائیں",
  "ms": "📄 Terangkan laporan saya"
 },
 "Taking you to the doctor booking page. Tell me which specialist you need and I'll help you find one.": {
  "hi": "डॉक्टर बुकिंग पेज पर ले जा रहा हूँ। बताइए कौन-सा विशेषज्ञ चाहिए, खोजने में मदद करूँगा।",
  "ar": "آخذك إلى صفحة حجز الطبيب. أخبرني بالتخصص الذي تحتاجه وسأساعدك في العثور عليه.",
  "ur": "ڈاکٹر بکنگ صفحے پر لے جا رہا ہوں۔ بتائیں کون سا ماہر چاہیے، تلاش میں مدد کروں گا۔",
  "ms": "Membawa anda ke halaman tempahan doktor. Beritahu pakar yang anda perlukan dan saya bantu cari."
 },
 "Go to the pharmacy page to order medicine. If you have a prescription, you can upload it there.": {
  "hi": "दवा ऑर्डर करने pharmacy पेज पर जाएँ। Prescription हो तो वहाँ upload कर सकते हैं।",
  "ar": "اذهب إلى صفحة الصيدلية لطلب الدواء. إذا كان لديك وصفة يمكنك رفعها هناك.",
  "ur": "دوا آرڈر کرنے فارمیسی صفحے پر جائیں۔ نسخہ ہو تو وہاں اپ لوڈ کر سکتے ہیں۔",
  "ms": "Pergi ke halaman farmasi untuk pesan ubat. Jika ada preskripsi, muat naik di sana."
 },
 "Taking you to the diagnostic test booking page.": {
  "hi": "Diagnostic टेस्ट बुकिंग पेज पर ले जा रहा हूँ।",
  "ar": "آخذك إلى صفحة حجز فحص التشخيص.",
  "ur": "ڈائیگناسٹک ٹیسٹ بکنگ صفحے پر لے جا رہا ہوں۔",
  "ms": "Membawa anda ke halaman tempahan ujian diagnostik."
 },
 "Register as a blood donor. Your blood, someone's new life ❤️": {
  "hi": "रक्तदाता के रूप में पंजीकरण करें। आपका रक्त, किसी का नया जीवन ❤️",
  "ar": "سجّل كمتبرع بالدم. دمك حياة جديدة لشخص ما ❤️",
  "ur": "خون کے عطیہ دہندہ کے طور پر رجسٹر کریں۔ آپ کا خون، کسی کی نئی زندگی ❤️",
  "ms": "Daftar sebagai penderma darah. Darah anda, kehidupan baharu seseorang ❤️"
 },
 "In an emergency, don't wait — call 999 now or go to the nearest hospital.": {
  "hi": "आपात स्थिति में प्रतीक्षा न करें — अभी 999 पर कॉल करें या निकटतम अस्पताल जाएँ।",
  "ar": "في الطوارئ لا تنتظر — اتصل بـ 999 الآن أو اذهب إلى أقرب مستشفى.",
  "ur": "ایمرجنسی میں انتظار نہ کریں — ابھی 999 پر کال کریں یا قریبی ہسپتال جائیں۔",
  "ms": "Dalam kecemasan jangan tunggu — hubungi 999 sekarang atau ke hospital terdekat."
 },
 "Send a photo or the text of your report — I'll explain it in simple words. But I won't diagnose or prescribe; that's the doctor's job.": {
  "hi": "रिपोर्ट की फोटो या लेख भेजें — आसान शब्दों में समझाऊँगा। पर निदान या prescription नहीं दूँगा; वह डॉक्टर का काम है।",
  "ar": "أرسل صورة أو نص تقريرك — سأشرحه بكلمات بسيطة. لكن لن أشخّص أو أصف؛ هذا عمل الطبيب.",
  "ur": "رپورٹ کی تصویر یا متن بھیجیں — آسان الفاظ میں سمجھاؤں گا۔ مگر تشخیص یا نسخہ نہیں دوں گا؛ یہ ڈاکٹر کا کام ہے۔",
  "ms": "Hantar foto atau teks laporan — saya terangkan dengan mudah. Tetapi saya tidak mendiagnosis atau memberi preskripsi; itu tugas doktor."
 },
 "Need help? Just ask me!": {
  "hi": "मदद चाहिए? मुझसे पूछिए!",
  "ar": "تحتاج مساعدة؟ اسألني!",
  "ur": "مدد چاہیے؟ مجھ سے پوچھیں!",
  "ms": "Perlukan bantuan? Tanya saya!"
 },
 "Doctors, medicines, tests — all here!": {
  "hi": "डॉक्टर, दवा, टेस्ट — सब यहाँ!",
  "ar": "أطباء وأدوية وفحوصات — كلها هنا!",
  "ur": "ڈاکٹرز، ادویات، ٹیسٹ — سب یہاں!",
  "ms": "Doktor, ubat, ujian — semuanya di sini!"
 },
 "Stay healthy, I'm with you ❤️": {
  "hi": "स्वस्थ रहिए, मैं साथ हूँ ❤️",
  "ar": "ابقَ بصحة جيدة، أنا معك ❤️",
  "ur": "صحت مند رہیں، میں ساتھ ہوں ❤️",
  "ms": "Kekal sihat, saya bersama anda ❤️"
 },
 "Tap me for a spin 🔄": {
  "hi": "घुमाने के लिए मुझे छुएँ 🔄",
  "ar": "المسني للدوران 🔄",
  "ur": "گھمانے کے لیے مجھے چھوئیں 🔄",
  "ms": "Sentuh saya untuk berpusing 🔄"
 },
 "A short morning walk? 🌞": {
  "hi": "सुबह थोड़ी सैर? 🌞",
  "ar": "نزهة صباحية قصيرة؟ 🌞",
  "ur": "صبح کی مختصر سیر؟ 🌞",
  "ms": "Jalan pagi sebentar? 🌞"
 },
 "Time for a short walk 🌿": {
  "hi": "थोड़ी सैर का समय 🌿",
  "ar": "وقت نزهة قصيرة 🌿",
  "ur": "مختصر سیر کا وقت 🌿",
  "ms": "Masa berjalan sebentar 🌿"
 },
 "Shall we chat a little?": {
  "hi": "थोड़ी बात करें?",
  "ar": "هل نتحدث قليلاً؟",
  "ur": "تھوڑی بات کریں؟",
  "ms": "Berbual sebentar?"
 },
 "Need a doctor appointment?": {
  "hi": "डॉक्टर की appointment चाहिए?",
  "ar": "تحتاج موعد طبيب؟",
  "ur": "ڈاکٹر کی اپائنٹمنٹ چاہیے؟",
  "ms": "Perlukan janji temu doktor?"
 },
 "Want to donate blood? ❤️": {
  "hi": "रक्तदान करना चाहते हैं? ❤️",
  "ar": "تريد التبرع بالدم؟ ❤️",
  "ur": "خون عطیہ کرنا چاہتے ہیں؟ ❤️",
  "ms": "Mahu derma darah? ❤️"
 },
 "Tap here 👆": {
  "hi": "यहाँ छुएँ 👆",
  "ar": "المس هنا 👆",
  "ur": "یہاں چھوئیں 👆",
  "ms": "Sentuh di sini 👆"
 },
 "Close Tee": {
  "hi": "Tee बंद करें",
  "ar": "إغلاق Tee",
  "ur": "Tee بند کریں",
  "ms": "Tutup Tee"
 },
 "Open Tee": {
  "hi": "Tee खोलें",
  "ar": "فتح Tee",
  "ur": "Tee کھولیں",
  "ms": "Buka Tee"
 },
 "Tshastho AI · I'm here to help": {
  "hi": "Tshastho AI · मैं मदद के लिए हूँ",
  "ar": "Tshastho AI · أنا هنا للمساعدة",
  "ur": "Tshastho AI · میں مدد کے لیے ہوں",
  "ms": "Tshastho AI · Saya di sini membantu"
 },
 "Close (Esc)": {
  "hi": "बंद करें (Esc)",
  "ar": "إغلاق (Esc)",
  "ur": "بند کریں (Esc)",
  "ms": "Tutup (Esc)"
 },
 "Open →": {
  "hi": "खोलें →",
  "ar": "افتح →",
  "ur": "کھولیں →",
  "ms": "Buka →"
 },
 "Voice": {
  "hi": "आवाज़",
  "ar": "الصوت",
  "ur": "آواز",
  "ms": "Suara"
 },
 "Listening… speak 🎤": {
  "hi": "सुन रहा हूँ… बोलिए 🎤",
  "ar": "أستمع… تحدث 🎤",
  "ur": "سن رہا ہوں… بولیں 🎤",
  "ms": "Mendengar… bercakap 🎤"
 },
 "Type in English…": {
  "hi": "यहाँ लिखें…",
  "ar": "اكتب هنا…",
  "ur": "یہاں لکھیں…",
  "ms": "Taip di sini…"
 },
 "Send": {
  "hi": "भेजें",
  "ar": "إرسال",
  "ur": "بھیجیں",
  "ms": "Hantar"
 },
 "Tee doesn't diagnose or prescribe — the final decision is the doctor's. In an emergency, call 999.": {
  "hi": "Tee निदान या prescription नहीं देता — अंतिम निर्णय डॉक्टर का है। आपात स्थिति में 999 पर कॉल करें।",
  "ar": "Tee لا يشخّص ولا يصف — القرار النهائي للطبيب. في الطوارئ اتصل بـ 999.",
  "ur": "Tee تشخیص یا نسخہ نہیں دیتا — حتمی فیصلہ ڈاکٹر کا ہے۔ ایمرجنسی میں 999 پر کال کریں۔",
  "ms": "Tee tidak mendiagnosis atau memberi preskripsi — keputusan akhir doktor. Dalam kecemasan hubungi 999."
 },
 "Drag to spin, pinch to zoom 🧸": {
  "hi": "खींचकर घुमाएँ, pinch से zoom करें 🧸",
  "ar": "اسحب للدوران، اقرص للتكبير 🧸",
  "ur": "کھینچ کر گھمائیں، چٹکی سے زوم کریں 🧸",
  "ms": "Seret untuk pusing, cubit untuk zum 🧸"
 },
 "Close": {
  "hi": "बंद करें",
  "ar": "إغلاق",
  "ur": "بند کریں",
  "ms": "Tutup"
 },
 "Good morning": {
  "hi": "सुप्रभात",
  "ar": "صباح الخير",
  "ur": "صبح بخیر",
  "ms": "Selamat pagi"
 },
 "Good afternoon": {
  "hi": "नमस्कार",
  "ar": "طاب يومك",
  "ur": "السلام علیکم",
  "ms": "Selamat tengah hari"
 },
 "Good evening": {
  "hi": "शुभ संध्या",
  "ar": "مساء الخير",
  "ur": "شام بخیر",
  "ms": "Selamat petang"
 },
 "Good night": {
  "hi": "शुभ रात्रि",
  "ar": "تصبح على خير",
  "ur": "شب بخیر",
  "ms": "Selamat malam"
 }
};
const EXTRA6_ROUND2: Record<string, L4> = {
 "Checking your account…": {"hi":"आपका खाता जांचा जा रहा है…","ar":"جارٍ التحقق من حسابك…","ur":"آپ کا اکاؤنٹ چیک کیا جا رہا ہے…","ms":"Menyemak akaun anda…"},
 "Donor leaderboard": {"hi":"दाता लीडरबोर्ड","ar":"لوحة صدارة المتبرعين","ur":"عطیہ دہندگان کا لیڈر بورڈ","ms":"Papan pendahulu penderma"},
 "The teams and districts with the most registered donors.": {"hi":"सबसे अधिक पंजीकृत दाताओं वाली टीमें और ज़िले।","ar":"الفرق والمناطق التي لديها أكبر عدد من المتبرعين المسجلين.","ur":"سب سے زیادہ رجسٹرڈ عطیہ دہندگان والی ٹیمیں اور اضلاع۔","ms":"Pasukan dan daerah dengan penderma berdaftar terbanyak."},
 "Loading...": {"hi":"लोड हो रहा है…","ar":"جارٍ التحميل…","ur":"لوڈ ہو رہا ہے…","ms":"Memuatkan…"},
 "Failed to load. Please try again.": {"hi":"लोड नहीं हो सका। कृपया फिर कोशिश करें।","ar":"تعذر التحميل. يرجى المحاولة مرة أخرى.","ur":"لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔","ms":"Gagal memuatkan. Sila cuba lagi."},
 "Team challenge": {"hi":"टीम चैलेंज","ar":"تحدي الفرق","ur":"ٹیم چیلنج","ms":"Cabaran pasukan"},
 "This month": {"hi":"इस महीने","ar":"هذا الشهر","ur":"اس مہینے","ms":"Bulan ini"},
 "New donors who joined through each team this month.": {"hi":"इस महीने हर टीम के ज़रिए जुड़े नए दाता।","ar":"المتبرعون الجدد الذين انضموا عبر كل فريق هذا الشهر.","ur":"اس مہینے ہر ٹیم کے ذریعے شامل ہونے والے نئے عطیہ دہندگان۔","ms":"Penderma baharu yang menyertai melalui setiap pasukan bulan ini."},
 "No team has 2 or more new donors this month yet. Share your team link to lead the challenge!": {"hi":"इस महीने अभी किसी टीम में 2 या अधिक नए दाता नहीं हैं। चैलेंज में आगे रहने के लिए अपनी टीम का लिंक साझा करें!","ar":"لا يوجد فريق لديه متبرعان جديدان أو أكثر هذا الشهر بعد. شارك رابط فريقك لتصدر التحدي!","ur":"اس مہینے ابھی کسی ٹیم میں 2 یا زیادہ نئے عطیہ دہندگان نہیں ہیں۔ چیلنج میں آگے رہنے کے لیے اپنی ٹیم کا لنک شیئر کریں!","ms":"Belum ada pasukan mempunyai 2 atau lebih penderma baharu bulan ini. Kongsi pautan pasukan anda untuk mendahului cabaran!"},
 "Top teams": {"hi":"शीर्ष टीमें","ar":"أفضل الفرق","ur":"بہترین ٹیمیں","ms":"Pasukan teratas"},
 "No team has {n} donors yet. Be the first: add your club or department name when you register.": {"hi":"अभी किसी टीम में {n} दाता नहीं हैं। पहले बनें: पंजीकरण करते समय अपने क्लब या विभाग का नाम जोड़ें।","ar":"لا يوجد فريق لديه {n} متبرعًا بعد. كن الأول: أضف اسم ناديك أو قسمك عند التسجيل.","ur":"ابھی کسی ٹیم میں {n} عطیہ دہندگان نہیں ہیں۔ پہلے بنیں: رجسٹر کرتے وقت اپنے کلب یا شعبے کا نام شامل کریں۔","ms":"Belum ada pasukan mempunyai {n} penderma. Jadilah yang pertama: tambah nama kelab atau jabatan anda semasa mendaftar."},
 "Top districts": {"hi":"शीर्ष ज़िले","ar":"أفضل المناطق","ur":"بہترین اضلاع","ms":"Daerah teratas"},
 "No donors yet.": {"hi":"अभी कोई दाता नहीं है।","ar":"لا يوجد متبرعون بعد.","ur":"ابھی کوئی عطیہ دہندہ نہیں ہے۔","ms":"Belum ada penderma."},
 "donors": {"hi":"दाता","ar":"متبرع","ur":"عطیہ دہندگان","ms":"penderma"},
 "Make a link for your team": {"hi":"अपनी टीम के लिए लिंक बनाएं","ar":"أنشئ رابطًا لفريقك","ur":"اپنی ٹیم کے لیے لنک بنائیں","ms":"Buat pautan untuk pasukan anda"},
 "Club, department or group admin? Type your team name and share the link. Everyone who joins through it is added to your team.": {"hi":"क्लब, विभाग या ग्रुप एडमिन? अपनी टीम का नाम लिखकर लिंक साझा करें। इस लिंक से जुड़ने वाले सभी आपकी टीम में जुड़ जाएंगे।","ar":"مسؤول نادٍ أو قسم أو مجموعة؟ اكتب اسم فريقك وشارك الرابط. كل من ينضم عبره يُضاف إلى فريقك.","ur":"کلب، شعبے یا گروپ ایڈمن؟ اپنی ٹیم کا نام لکھ کر لنک شیئر کریں۔ اس لنک سے شامل ہونے والے سب آپ کی ٹیم میں شامل ہو جائیں گے۔","ms":"Admin kelab, jabatan atau kumpulan? Taip nama pasukan anda dan kongsi pautan. Semua yang menyertai melaluinya akan ditambah ke pasukan anda."},
 "Team name (max 40 characters)": {"hi":"टीम का नाम (अधिकतम 40 अक्षर)","ar":"اسم الفريق (40 حرفًا كحد أقصى)","ur":"ٹیم کا نام (زیادہ سے زیادہ 40 حروف)","ms":"Nama pasukan (maks 40 aksara)"},
 "Join our team as a blood donor on Tshastho:": {"hi":"Tshastho पर रक्तदाता के रूप में हमारी टीम से जुड़ें:","ar":"انضم إلى فريقنا كمتبرع بالدم على Tshastho:","ur":"Tshastho پر خون کے عطیہ دہندہ کے طور پر ہماری ٹیم میں شامل ہوں:","ms":"Sertai pasukan kami sebagai penderma darah di Tshastho:"},
 "Become a donor": {"hi":"दाता बनें","ar":"كن متبرعًا","ur":"عطیہ دہندہ بنیں","ms":"Jadi penderma"},
 "Failed. Please try again.": {"hi":"असफल रहा। कृपया फिर कोशिश करें।","ar":"فشل. يرجى المحاولة مرة أخرى.","ur":"ناکام رہا۔ دوبارہ کوشش کریں۔","ms":"Gagal. Sila cuba lagi."},
 "Network error. Please try again.": {"hi":"नेटवर्क समस्या। कृपया फिर कोशिश करें।","ar":"مشكلة في الشبكة. يرجى المحاولة مرة أخرى.","ur":"نیٹ ورک مسئلہ۔ دوبارہ کوشش کریں۔","ms":"Masalah rangkaian. Sila cuba lagi."},
 "I just registered as a blood donor on Tshastho. Join me and help save lives:": {"hi":"मैंने Tshastho पर रक्तदाता के रूप में पंजीकरण किया है। आप भी जुड़कर जीवन बचाने में मदद करें:","ar":"لقد سجلت كمتبرع بالدم على Tshastho. انضم إليّ وساعد في إنقاذ الأرواح:","ur":"میں نے Tshastho پر خون کے عطیہ دہندہ کے طور پر رجسٹر کیا ہے۔ آپ بھی شامل ہو کر جانیں بچانے میں مدد کریں:","ms":"Saya baru mendaftar sebagai penderma darah di Tshastho. Sertai saya dan bantu selamatkan nyawa:"},
 "Your profile is pending verification by our team. You will appear in the donor list and receive blood requests once approved.": {"hi":"आपकी प्रोफ़ाइल हमारी टीम के सत्यापन की प्रतीक्षा में है। स्वीकृति के बाद आप दाताओं की सूची में दिखेंगे और रक्त अनुरोध प्राप्त करेंगे।","ar":"ملفك بانتظار التحقق من فريقنا. ستظهر في قائمة المتبرعين وتتلقى طلبات الدم بعد الموافقة.","ur":"آپ کی پروفائل ہماری ٹیم کی تصدیق کی منتظر ہے۔ منظوری کے بعد آپ عطیہ دہندگان کی فہرست میں نظر آئیں گے اور خون کی درخواستیں ملیں گی۔","ms":"Profil anda menunggu pengesahan pasukan kami. Anda akan muncul dalam senarai penderma dan menerima permintaan darah selepas diluluskan."},
 "You are now on the donor list. Invite friends so more patients can find a donor.": {"hi":"आप अब दाताओं की सूची में हैं। दोस्तों को आमंत्रित करें ताकि अधिक मरीज़ों को दाता मिल सके।","ar":"أنت الآن في قائمة المتبرعين. ادعُ الأصدقاء حتى يتمكن المزيد من المرضى من العثور على متبرع.","ur":"آپ اب عطیہ دہندگان کی فہرست میں ہیں۔ دوستوں کو دعوت دیں تاکہ مزید مریضوں کو عطیہ دہندہ مل سکے۔","ms":"Anda kini dalam senarai penderma. Jemput rakan supaya lebih ramai pesakit dapat mencari penderma."},
 "Thank you for registering": {"hi":"पंजीकरण के लिए धन्यवाद","ar":"شكرًا لتسجيلك","ur":"رجسٹر کرنے کا شکریہ","ms":"Terima kasih kerana mendaftar"},
 "Based on your answers you cannot donate blood. Thank you for your willingness to help.": {"hi":"आपके उत्तरों के आधार पर आप रक्तदान नहीं कर सकते। मदद की इच्छा के लिए धन्यवाद।","ar":"بناءً على إجاباتك لا يمكنك التبرع بالدم. شكرًا لرغبتك في المساعدة.","ur":"آپ کے جوابات کی بنیاد پر آپ خون عطیہ نہیں کر سکتے۔ مدد کی خواہش کا شکریہ۔","ms":"Berdasarkan jawapan anda, anda tidak boleh menderma darah. Terima kasih atas kesediaan anda membantu."},
 "Based on your answers you cannot donate right now. You can donate again after {date}. We will keep you off the donor list until then.": {"hi":"आपके उत्तरों के आधार पर अभी रक्तदान नहीं हो सकता। {date} के बाद फिर रक्तदान कर सकेंगे। तब तक आपको दाताओं की सूची से बाहर रखा जाएगा।","ar":"بناءً على إجاباتك لا يمكنك التبرع الآن. يمكنك التبرع مرة أخرى بعد {date}. سنبقيك خارج قائمة المتبرعين حتى ذلك الحين.","ur":"آپ کے جوابات کی بنیاد پر ابھی خون عطیہ نہیں ہو سکتا۔ {date} کے بعد دوبارہ عطیہ کر سکیں گے۔ تب تک آپ کو عطیہ دہندگان کی فہرست سے باہر رکھا جائے گا۔","ms":"Berdasarkan jawapan anda, anda tidak boleh menderma sekarang. Anda boleh menderma semula selepas {date}. Kami akan mengeluarkan anda dari senarai penderma sehingga itu."},
 "Back": {"hi":"वापस जाएं","ar":"رجوع","ur":"واپس جائیں","ms":"Kembali"},
 "You can donate again from {date}.": {"hi":"{date} से फिर रक्तदान कर सकेंगे।","ar":"يمكنك التبرع مرة أخرى اعتبارًا من {date}.","ur":"{date} سے دوبارہ خون عطیہ کر سکیں گے۔","ms":"Anda boleh menderma semula mulai {date}."},
};
export const EXTRA6: Record<string, L4> = { ...EXTRA6_BASE, ...EXTRA6_MORE, ...EXTRA6_PERFECT, ...EXTRA6_PERFECT2, ...EXTRA6_TEE, ...EXTRA6_ROUND2 };
const KEY6_MORE: Record<string, Record<string, string>> = {
 "hi": {
  "bb.allDist": "सभी ज़िले",
  "bb.allGroups": "सभी ग्रुप",
  "bb.askDonor": "इस दाता से पूछें",
  "bb.askLogin": "इस दाता से पूछने के लिए लॉग इन करें",
  "bb.askNeedReq": "दाताओं से पूछने के लिए अनुरोध पोस्ट करें",
  "bb.bankErr": "ब्लड बैंक लोड नहीं हो सके। कृपया पेज रिफ़्रेश करें।",
  "bb.bankN": "बैंक",
  "bb.banks": "ब्लड बैंक",
  "bb.banksN": "बैंक",
  "bb.brand": "Tshastho Blood Bank",
  "bb.call999": "जान को ख़तरा है? 999 पर कॉल करें",
  "bb.camps": "रक्तदान शिविर",
  "bb.canDonate": "मैं रक्त दे सकता हूँ",
  "bb.dirIn": "ब्लड बैंक —",
  "bb.dirSub": "जाने से पहले कॉल करें",
  "bb.dirTitle": "ब्लड बैंक डायरेक्टरी",
  "bb.district": "ज़िला",
  "bb.donateNow": "अभी रक्तदान करें",
  "bb.donations": "बार रक्तदान",
  "bb.donor": "रक्तदाता बनें",
  "bb.emSub": "तुरंत रक्त चाहिए? अभी अपना अनुरोध पोस्ट करें।",
  "bb.emTitle": "आपातकालीन रक्त अनुरोध",
  "bb.findDonor": "रक्तदाता खोजें",
  "bb.findDonorSub": "ग्रुप और ज़िले से खोजें",
  "bb.firstDon": "पहले दाता बनें",
  "bb.hero1": "रक्तदान करें।",
  "bb.hero2": "जान बचाएँ।",
  "bb.heroSub": "पूरे बांग्लादेश में ब्लड बैंक खोजें, दाता खोजें और रक्त का अनुरोध करें।",
  "bb.heroes": "हीरो की सूची",
  "bb.impact": "Tshastho रक्त नेटवर्क",
  "bb.leaderboard": "लीडरबोर्ड",
  "bb.life1": "जीवनरक्षक बनें",
  "bb.life2": "रक्तदान करें!",
  "bb.lifeSub": "आपका छोटा-सा कदम बड़ा बदलाव ला सकता है।",
  "bb.loadErr": "लोड नहीं हो सका। कृपया फिर कोशिश करें।",
  "bb.low": "कम",
  "bb.noBank": "अभी कोई ब्लड बैंक सूचीबद्ध नहीं है",
  "bb.noBankIn": "अभी यहाँ कोई ब्लड बैंक सूचीबद्ध नहीं है —",
  "bb.noBankSub": "दूसरा ज़िला आज़माएँ, या आस-पास के मरीज़ों की मदद के लिए अपना ब्लड बैंक पंजीकृत करें।",
  "bb.noDon": "कोई दाता नहीं मिला",
  "bb.noDonSub": "यहाँ अभी कोई दाता पंजीकृत नहीं है।",
  "bb.noReq": "कोई खुला अनुरोध नहीं",
  "bb.noReqSub": "इस समय कोई रक्त नहीं माँग रहा है।",
  "bb.none": "कोई नहीं",
  "bb.postReq": "अनुरोध पोस्ट करें",
  "bb.profile": "मेरी रक्त प्रोफ़ाइल",
  "bb.register": "पंजीकरण करें",
  "bb.report": "इस अनुरोध की रिपोर्ट करें",
  "bb.reportDonor": "रिपोर्ट करें",
  "bb.reqBtn": "रक्त का अनुरोध करें",
  "bb.responded": "दाता ने जवाब दिया",
  "bb.retry": "फिर कोशिश करें",
  "bb.runBank": "ब्लड बैंक चलाते हैं?",
  "bb.runBankSub": "इसे Tshastho पर सूचीबद्ध करें और अपना स्टॉक ऑनलाइन संभालें।",
  "bb.safe": "सुरक्षित रहें",
  "bb.safe1": "रक्तदान के लिए किसी को कभी पैसे न दें",
  "bb.safe2": "स्टॉक की पुष्टि के लिए ब्लड बैंक को कॉल करें",
  "bb.safe3": "लाइसेंस प्राप्त ब्लड बैंक में क्रॉसमैच कराएँ",
  "bb.safe4": "फ़र्ज़ी या आपत्तिजनक पोस्ट की रिपोर्ट करें",
  "bb.safeMore": "सुरक्षा सूचना",
  "bb.search": "खोजें",
  "bb.searchA": "खोजें",
  "bb.searchB": "रक्त",
  "bb.searchDonor": "दाता खोजें",
  "bb.searchTitle": "रक्त खोजें",
  "bb.seeAllDist": "सभी ज़िले देखें",
  "bb.selGroup": "रक्त ग्रुप चुनें",
  "bb.share": "WhatsApp / Facebook पर साझा करें",
  "bb.staleStock": "कुछ स्टॉक हाल में अपडेट नहीं हुआ और पुराना हो सकता है — कृपया पुष्टि के लिए ब्लड बैंक को कॉल करें।",
  "bb.statBanks": "ब्लड बैंक",
  "bb.statEligible": "योग्य दाता",
  "bb.statOpen": "खुले अनुरोध",
  "bb.tabDon": "रक्तदाता",
  "bb.tabReq": "रक्त अनुरोध",
  "bb.units": "यूनिट",
  "bb.viewAll": "सभी देखें",
  "bb.what": "यहाँ आप क्या कर सकते हैं",
  "bb.what1": "हर ब्लड बैंक देखें",
  "bb.what2": "अपने ज़िले के मेल खाते दाताओं को सूचित करने के लिए अनुरोध पोस्ट करें",
  "bb.what3": "30 सेकंड में जाँचें कि क्या आप रक्त दे सकते हैं",
  "bb.what4": "रक्तदान शिविर खोजें",
  "dd.less": "कम दिखाएँ",
  "dd.readMore": "और पढ़ें",
  "doc.all": "doc.all",
  "doc.sub": "doc.sub",
  "doc.yrs": "doc.yrs",
  "foot.slogan": "foot.slogan",
  "hd.about": "इस अस्पताल के बारे में",
  "hd.all": "सभी अस्पताल",
  "hd.allDocs": "सभी देखें",
  "hd.allPhotos": "सभी देखें",
  "hd.allReviews": "सभी देखें",
  "hd.anyDept": "सभी विभाग",
  "hd.back": "वापस",
  "hd.book": "अपॉइंटमेंट बुक करें",
  "hd.bookDoc": "बुक करें",
  "hd.bookSub": "शीर्ष डॉक्टरों से अपॉइंटमेंट लें",
  "hd.branches": "शाखाएँ",
  "hd.c.approvedListing": "स्वीकृत लिस्टिंग — प्रोफ़ाइल विवरण अभी पूरे किए जा रहे हैं",
  "hd.c.branches": "शाखाएँ",
  "hd.c.docs": "Tshastho पर डॉक्टर",
  "hd.c.er": "आपातकालीन सेवाएँ",
  "hd.c.er247": "24/7 आपातकालीन सेवाएँ",
  "hd.c.verified": "Tshastho द्वारा सत्यापित",
  "hd.call": "अभी कॉल करें",
  "hd.callNow": "अभी कॉल करें",
  "hd.cancel": "रद्द करें",
  "hd.chooseDoc": "डॉक्टर चुनें",
  "hd.chooseTime": "समय चुनें",
  "hd.confirm": "अपॉइंटमेंट की पुष्टि करें",
  "hd.contact": "संपर्क जानकारी",
  "hd.copied": "लिंक कॉपी हो गया",
  "hd.deptHint": "इस विभाग के डॉक्टर दिखाए जा रहे हैं:",
  "hd.depts": "हमारे विभाग",
  "hd.direction": "दिशा-निर्देश पाएँ",
  "hd.docs": "हमारे विशेषज्ञ डॉक्टर",
  "hd.email": "ईमेल भेजें",
  "hd.erSub": "तुरंत चिकित्सा सहायता पाएँ",
  "hd.fa1": "अपॉइंटमेंट बुक करें कार्ड में विभाग और डॉक्टर चुनें, तिथि और समय चुनें, फिर डॉक्टर के पास पुष्टि करें",
  "hd.fa1b": "ऑनलाइन बुकिंग के लिए अभी कोई डॉक्टर सूचीबद्ध नहीं है। कृपया अस्पताल से सीधे संपर्क करें।",
  "hd.fa2a": "हाँ, आपातकालीन सेवाएँ 24/7 उपलब्ध हैं।",
  "hd.fa2b": "हाँ, आपातकालीन सेवाएँ उपलब्ध हैं।",
  "hd.fa2c": "आपातकालीन हेल्पलाइन",
  "hd.fa3": "इसकी",
  "hd.fa3b": "और शाखाएँ भी हैं, जो शाखाओं में सूचीबद्ध हैं।",
  "hd.fa5a": "फ़ोन",
  "hd.fa5b": "ईमेल",
  "hd.fac": "हमारी सुविधाएँ",
  "hd.faqs": "अक्सर पूछे जाने वाले प्रश्न",
  "hd.fq1": "मैं अपॉइंटमेंट कैसे बुक करूँ?",
  "hd.fq1b": "क्या ऑनलाइन बुकिंग संभव है?",
  "hd.fq2": "क्या आपातकालीन देखभाल उपलब्ध है?",
  "hd.fq3": "अस्पताल कहाँ स्थित है?",
  "hd.fq4": "कौन से विभाग उपलब्ध हैं?",
  "hd.fq5": "अस्पताल से संपर्क कैसे करें?",
  "hd.gallery": "फ़ोटो गैलरी",
  "hd.helpline": "आपातकालीन हेल्पलाइन",
  "hd.highlights": "अस्पताल की विशेषताएँ",
  "hd.less": "कम दिखाएँ",
  "hd.listing": "जानकारी लिस्टिंग: यह अस्पताल Tshastho द्वारा सूचीबद्ध है। ऑनलाइन बुकिंग उपलब्ध नहीं है, कृपया अस्पताल को सीधे कॉल करें।",
  "hd.location": "स्थान",
  "hd.loginReview": "समीक्षा लिखने के लिए लॉग इन करें",
  "hd.more": "और",
  "hd.needEr": "आपातकालीन देखभाल चाहिए?",
  "hd.noAbout": "इस अस्पताल ने अभी तक विवरण नहीं जोड़ा है।",
  "hd.noContact": "अभी तक कोई संपर्क विवरण नहीं जोड़ा गया है।",
  "hd.noDeptDocs": "इस विभाग के लिए अभी कोई डॉक्टर सूचीबद्ध नहीं है।",
  "hd.noDocs": "इस अस्पताल के लिए अभी कोई डॉक्टर सूचीबद्ध नहीं है।",
  "hd.noRev": "इस अस्पताल की समीक्षा करने वाले पहले व्यक्ति बनें।",
  "hd.noSlots": "इस दिन कोई स्लॉट उपलब्ध नहीं है",
  "hd.noneInDept": "इस विभाग में कोई डॉक्टर नहीं है",
  "hd.pageTitle": "अस्पताल का विवरण",
  "hd.pickDocFirst": "पहले डॉक्टर चुनें",
  "hd.revFail": "आपकी समीक्षा जमा नहीं हो सकी।",
  "hd.revPh": "अपना अनुभव साझा करें (वैकल्पिक)",
  "hd.revThanks": "धन्यवाद! आपकी समीक्षा जोड़ दी गई है।",
  "hd.reviews": "मरीज़ों की समीक्षाएँ",
  "hd.secure": "100% सुरक्षित और विश्वसनीय",
  "hd.share": "साझा करें",
  "hd.showAll": "सभी दिखाएँ",
  "hd.since": "स्थापित:",
  "hd.step1": "विभाग चुनें",
  "hd.step2": "डॉक्टर चुनें",
  "hd.step3": "तिथि चुनें",
  "hd.step4": "समय चुनें",
  "hd.submitReview": "समीक्षा जमा करें",
  "hd.svcCount": "सेवाएँ",
  "hd.tBranches": "शाखाएँ",
  "hd.tDepts": "विभाग",
  "hd.tDoctors": "डॉक्टर",
  "hd.tServices": "सेवाएँ",
  "hd.tSince": "स्थापित",
  "hd.tYes": "हाँ",
  "hd.tabDepts": "विभाग",
  "hd.tabDocs": "डॉक्टर",
  "hd.tabFac": "सुविधाएँ",
  "hd.tabFaqs": "अक्सर पूछे जाने वाले प्रश्न",
  "hd.tabGallery": "गैलरी",
  "hd.tabLoc": "स्थान",
  "hd.tabOverview": "अवलोकन",
  "hd.tabReviews": "समीक्षाएं",
  "hd.today": "आज",
  "hd.tour": "अस्पताल टूर देखें",
  "hd.verifiedHosp": "सत्यापित अस्पताल",
  "hd.viewAll": "सभी देखें",
  "hd.views": "व्यूज़",
  "hd.visit": "विज़िट",
  "hd.writeReview": "समीक्षा लिखें",
  "hd.yourRating": "आपकी रेटिंग",
  "hd.yrs": "उत्कृष्टता के वर्ष",
  "hd.yrs1": "वर्ष",
  "hd.yrs2": "उत्कृष्टता के",
  "hero.search": "hero.search",
  "hp.allAreas": "सभी क्षेत्र",
  "hp.allCities": "सभी शहर",
  "hp.allRatings": "सभी रेटिंग",
  "hp.apply": "फ़िल्टर लगाएं",
  "hp.applyShort": "फ़िल्टर लगाएं",
  "hp.availability": "उपलब्धता",
  "hp.badge2": "सत्यापित और विश्वसनीय",
  "hp.beds": "बिस्तर",
  "hp.book": "अपॉइंटमेंट बुक करें",
  "hp.c1": "विश्वसनीय अस्पताल",
  "hp.c2": "विशेषज्ञ डॉक्टर",
  "hp.c4": "गुणवत्तापूर्ण देखभाल",
  "hp.catAll": "सभी",
  "hp.clear": "सभी फ़िल्टर हटाएं",
  "hp.clearShort": "सभी हटाएं",
  "hp.depts": "विभाग",
  "hp.depts2": "विभाग",
  "hp.doctorsShort": "डॉक्टर",
  "hp.emergency": "आपातकाल",
  "hp.emergencyAvail": "आपातकालीन सेवा उपलब्ध",
  "hp.facilities": "सुविधाएं",
  "hp.fewer": "कम सेवाएं",
  "hp.filterShort": "फ़िल्टर",
  "hp.filters": "अस्पताल फ़िल्टर करें",
  "hp.found": "मिले",
  "hp.help": "मदद चाहिए?",
  "hp.helpSub": "हमारी सहायता टीम आपके लिए यहां है।",
  "hp.helpSub2": "हमारी सहायता टीम यहां है!",
  "hp.heroA": "सर्वश्रेष्ठ अस्पताल खोजें",
  "hp.heroB": "आपके पास",
  "hp.heroHosp": "अस्पताल",
  "hp.heroNear": "आपके पास",
  "hp.heroSub2": "विश्वस्तरीय स्वास्थ्य सेवा आपकी उंगलियों पर",
  "hp.heroSubM": "स्वस्थ कल के लिए विश्वसनीय स्वास्थ्य सुविधाएं",
  "hp.hospital": "अस्पताल",
  "hp.hospitals": "अस्पताल",
  "hp.learn": "डॉक्टर खोजें",
  "hp.location": "स्थान",
  "hp.more": "अधिक सेवाएं",
  "hp.next": "अगला",
  "hp.noReviews": "अभी तक कोई समीक्षा नहीं",
  "hp.none": "कोई अस्पताल नहीं मिला। दूसरे फ़िल्टर आज़माएं।",
  "hp.of": "में से",
  "hp.open247": "24/7 खुला",
  "hp.ph": "नाम या क्षेत्र से अस्पताल खोजें…",
  "hp.phM2": "अस्पताल का नाम खोजें...",
  "hp.prev": "पिछला",
  "hp.promoA": "ऑनलाइन डॉक्टर से सलाह लें",
  "hp.promoB": "कहीं से भी शीर्ष डॉक्टरों के साथ वीडियो परामर्श",
  "hp.promoS": "सत्यापित डॉक्टरों के साथ वीडियो परामर्श",
  "hp.promoT": "ऑनलाइन डॉक्टर से सलाह लें",
  "hp.rating": "रेटिंग",
  "hp.review": "समीक्षा",
  "hp.reviews": "समीक्षाएँ",
  "hp.save": "अस्पताल सहेजें",
  "hp.search": "अस्पताल खोजें",
  "hp.services": "सेवाएं",
  "hp.showing": "दिखा रहे हैं",
  "hp.sort": "क्रमबद्ध करें",
  "hp.sortBy": "क्रमबद्ध करें",
  "hp.sortDoctors": "सबसे अधिक डॉक्टर",
  "hp.sortName": "नाम A–Z",
  "hp.sortPopular": "सबसे लोकप्रिय",
  "hp.sortRating": "शीर्ष रेटेड",
  "hp.stars": "स्टार",
  "hp.support": "सहायता",
  "hp.topRated": "शीर्ष रेटेड",
  "hp.type": "अस्पताल का प्रकार",
  "hp.unsave": "सहेजे गए अस्पतालों से हटाएं",
  "hp.verifiedShort": "सत्यापित",
  "hp.view": "विवरण देखें",
  "hp.voice": "आवाज़ से खोजें",
  "hp.why": "Tshastho क्यों चुनें?",
  "hp.why1": "सत्यापित और अनुमोदित अस्पताल",
  "hp.why2": "शाखाएं, विभाग और डॉक्टर एक साथ",
  "hp.why3": "अपनी पसंद के डॉक्टर को बुक करें",
  "hp.why4": "सुरक्षित और निजी",
  "nav.dashboard": "डैशबोर्ड",
  "nav.signup": "साइन अप करें",
  "w.All BD": "पूरा बांग्लादेश",
  "w.All Bangladesh": "पूरा बांग्लादेश",
  "w.Blood Bank": "ब्लड बैंक",
  "w.Book Appointment": "अपॉइंटमेंट बुक करें",
  "w.Diagnostics": "डायग्नोस्टिक्स",
  "w.Equipment": "उपकरण",
  "w.Explore Services": "सेवाएँ देखें",
  "w.Home Care": "होम केयर",
  "w.Hospitals": "अस्पताल",
  "w.Packages": "पैकेज",
  "w.Pharmacies": "फार्मेसी",
  "w.Search doctor": "डॉक्टर खोजें...",
  "w.Telemedicine": "टेलीमेडिसिन",
  "w.Vaccination": "टीकाकरण",
  "w.Your Complete": "आपका संपूर्ण",
  "dd.slogan1": "आपका स्वास्थ्य",
  "dd.slogan2": "हमारी प्राथमिकता",
  "dg.all": "सभी केंद्र",
  "dg.allBd": "पूरा बांग्लादेश",
  "dg.allCats": "सभी टेस्ट श्रेणियाँ",
  "dg.allDist": "सभी जिले",
  "dg.anyRating": "कोई भी रेटिंग",
  "dg.apply": "फ़िल्टर लागू करें",
  "dg.b1a": "राष्ट्रव्यापी कवरेज",
  "dg.b2a": "सत्यापित केंद्र",
  "dg.b2b": "टेस्ट ऑनलाइन उपलब्ध हैं",
  "dg.b3a": "तेज़ और आसान बुकिंग",
  "dg.b3b": "मिनटों में टेस्ट, तारीख और समय",
  "dg.badge": "बांग्लादेश में विश्वसनीय स्वास्थ्य सेवा नेटवर्क",
  "dg.bookTest": "टेस्ट बुक करें",
  "dg.cat": "टेस्ट श्रेणी",
  "dg.centers": "केंद्र",
  "dg.cities": "शहर",
  "dg.city": "शहर",
  "dg.clear": "सभी साफ़ करें",
  "dg.closed": "बंद",
  "dg.contact": "हमसे संपर्क करें",
  "dg.covered": "कवर किए गए",
  "dg.fast": "सबसे तेज़ रिपोर्ट",
  "dg.filter": "परिणाम फ़िल्टर करें",
  "dg.from": "टेस्ट शुरू",
  "dg.geoDenied": "मेरे पास के लिए लोकेशन अनुमति आवश्यक है",
  "dg.h1a": "सर्वश्रेष्ठ खोजें",
  "dg.h1b": "डायग्नोस्टिक केंद्र",
  "dg.h24": "24/7 सेवा",
  "dg.help": "मदद चाहिए?",
  "dg.helpSub": "हमारी सहायता टीम आपकी मदद के लिए यहाँ है",
  "dg.home": "होम कलेक्शन",
  "dg.homeColl": "होम कलेक्शन",
  "dg.intl": "अंतरराष्ट्रीय",
  "dg.learn": "और जानें",
  "dg.loc": "स्थान",
  "dg.near": "मेरे पास",
  "dg.noGeo": "यह ब्राउज़र लोकेशन साझा नहीं कर सकता",
  "dg.none": "कोई डायग्नोस्टिक केंद्र नहीं मिला",
  "dg.noneSub": "कोई अन्य खोज आज़माएँ या फ़िल्टर साफ़ करें।",
  "dg.of": "में से",
  "dg.openNow": "अभी खुला है",
  "dg.ph": "डायग्नोस्टिक केंद्र, टेस्ट या स्थान खोजें...",
  "dg.price": "मूल्य सीमा",
  "dg.priceHint": "वे केंद्र जिनके टेस्ट इस सीमा में शुरू होते हैं",
  "dg.priceMax": "अधिकतम कीमत",
  "dg.priceMin": "न्यूनतम कीमत",
  "dg.r1": "विश्वसनीय और सत्यापित डायग्नोस्टिक केंद्र",
  "dg.r1b": "केवल Tshastho द्वारा अनुमोदित केंद्र सूचीबद्ध हैं।",
  "dg.rating": "रेटिंग",
  "dg.sName": "नाम (A–Z)",
  "dg.sNear": "निकटतम पहले",
  "dg.sPop": "सबसे लोकप्रिय",
  "dg.sPrice": "सबसे कम कीमत",
  "dg.sRate": "सर्वोच्च रेटेड",
  "dg.sTests": "सबसे अधिक टेस्ट",
  "dg.search": "खोजें",
  "dg.showing": "दिखा रहे हैं",
  "dg.sort": "क्रमबद्ध करें:",
  "dg.sub": "ऑनलाइन टेस्ट बुक करें। रिपोर्ट डिजिटल रूप से प्राप्त करें।",
  "dg.svc": "सेवाएँ",
  "dg.t1a": "100% सत्यापित",
  "dg.t1b": "केंद्र",
  "dg.t2a": "ऑनलाइन बुकिंग",
  "dg.t2b": "टेस्ट, तारीख, समय चुनें",
  "dg.t3a": "डिजिटल रिपोर्ट",
  "dg.t3b": "मरीज पोर्टल",
  "dg.tag1": "बेहतर डायग्नोस्टिक्स।",
  "dg.tag2": "एक स्वस्थ बांग्लादेश।",
  "dg.testsShort": "टेस्ट",
  "dg.top": "सर्वोच्च रेटेड",
  "dg.verified": "सत्यापित",
  "dg.viewMap": "मानचित्र पर देखें",
  "dg.w1": "सत्यापित और अनुमोदित केंद्र",
  "dg.w2": "पारदर्शी टेस्ट कीमतें",
  "dg.w3": "ऑनलाइन बुक करें, अपना समय चुनें",
  "dg.w4": "आपकी मरीज पोर्टल में रिपोर्ट",
  "dg.w5": "घर पर नमूना संग्रह",
  "dg.why": "Tshastho क्यों चुनें?",
  "w.More Services": "और सेवाएँ",
  "w.Everything You Need": "आपको जो कुछ चाहिए",
  "w.Learn More": "और जानें",
  "w.Healthcare": "स्वास्थ्य सेवा",
  "w.Platform": "प्लेटफ़ॉर्म",
  "w.Book appointments": "अपॉइंटमेंट बुक करें",
  "w.Find and book": "खोजें और बुक करें",
  "w.Order medicine": "दवा ऑर्डर करें",
  "w.Find donors": "दाता खोजें"
 },
 "ar": {
  "bb.allDist": "جميع المقاطعات",
  "bb.allGroups": "جميع الفصائل",
  "bb.askDonor": "اسأل هذا المتبرع",
  "bb.askLogin": "سجّل الدخول لسؤال هذا المتبرع",
  "bb.askNeedReq": "انشر طلبًا لسؤال المتبرعين",
  "bb.bankErr": "تعذّر تحميل بنوك الدم. يرجى تحديث الصفحة.",
  "bb.bankN": "بنك",
  "bb.banks": "بنوك الدم",
  "bb.banksN": "بنوك",
  "bb.brand": "Tshastho Blood Bank",
  "bb.call999": "هل الحياة في خطر؟ اتصل بـ 999",
  "bb.camps": "مخيمات التبرع",
  "bb.canDonate": "يمكنني التبرع",
  "bb.dirIn": "بنوك الدم في",
  "bb.dirSub": "اتصل قبل الذهاب",
  "bb.dirTitle": "دليل بنوك الدم",
  "bb.district": "المقاطعة",
  "bb.donateNow": "تبرع الآن",
  "bb.donations": "تبرعات",
  "bb.donor": "كن متبرعًا",
  "bb.emSub": "تحتاج دمًا بشكل عاجل؟ انشر طلبك الآن.",
  "bb.emTitle": "طلب دم عاجل",
  "bb.findDonor": "ابحث عن متبرع",
  "bb.findDonorSub": "ابحث حسب الفصيلة والمقاطعة",
  "bb.firstDon": "كن أول متبرع",
  "bb.hero1": "تبرع بالدم.",
  "bb.hero2": "أنقذ الأرواح.",
  "bb.heroSub": "ابحث عن بنوك الدم والمتبرعين واطلب الدم في جميع أنحاء بنغلاديش.",
  "bb.heroes": "قاعة الأبطال",
  "bb.impact": "شبكة Tshastho للدم",
  "bb.leaderboard": "لوحة المتصدرين",
  "bb.life1": "كن منقذًا للحياة",
  "bb.life2": "تبرع بالدم!",
  "bb.lifeSub": "عملك الصغير يمكن أن يحدث فرقًا كبيرًا.",
  "bb.loadErr": "تعذّر التحميل. يرجى المحاولة مرة أخرى.",
  "bb.low": "منخفض",
  "bb.noBank": "لا يوجد بنك دم مدرج بعد",
  "bb.noBankIn": "لا يوجد بنك دم مدرج بعد في",
  "bb.noBankSub": "جرّب مقاطعة أخرى، أو سجّل بنك الدم الخاص بك لمساعدة المرضى القريبين.",
  "bb.noDon": "لم يتم العثور على متبرعين",
  "bb.noDonSub": "لا يوجد متبرعون مسجلون هنا بعد.",
  "bb.noReq": "لا توجد طلبات مفتوحة",
  "bb.noReqSub": "لا أحد يطلب الدم الآن.",
  "bb.none": "لا شيء",
  "bb.postReq": "انشر الطلب",
  "bb.profile": "ملف الدم الخاص بي",
  "bb.register": "سجّل",
  "bb.report": "أبلغ عن هذا الطلب",
  "bb.reportDonor": "إبلاغ",
  "bb.reqBtn": "اطلب الدم",
  "bb.responded": "متبرع استجاب",
  "bb.retry": "إعادة المحاولة",
  "bb.runBank": "هل تدير بنك دم؟",
  "bb.runBankSub": "أدرجه على Tshastho وأدر مخزونك عبر الإنترنت.",
  "bb.safe": "ابقَ آمنًا",
  "bb.safe1": "لا تدفع أبدًا لأي شخص مقابل التبرع بالدم",
  "bb.safe2": "اتصل ببنك الدم لتأكيد المخزون",
  "bb.safe3": "قم بالمطابقة في بنك دم مرخص",
  "bb.safe4": "أبلغ عن المنشورات المزيفة أو المسيئة",
  "bb.safeMore": "إشعار السلامة",
  "bb.search": "بحث",
  "bb.searchA": "ابحث عن",
  "bb.searchB": "الدم",
  "bb.searchDonor": "ابحث عن متبرع",
  "bb.searchTitle": "ابحث عن الدم",
  "bb.seeAllDist": "عرض جميع المقاطعات",
  "bb.selGroup": "اختر فصيلة الدم",
  "bb.share": "شارك على WhatsApp / Facebook",
  "bb.staleStock": "بعض المخزون لم يُحدّث مؤخرًا وقد يكون قديمًا — يرجى الاتصال ببنك الدم للتأكيد.",
  "bb.statBanks": "بنوك الدم",
  "bb.statEligible": "المتبرعون المؤهلون",
  "bb.statOpen": "الطلبات المفتوحة",
  "bb.tabDon": "المتبرعون",
  "bb.tabReq": "طلبات الدم",
  "bb.units": "وحدات",
  "bb.viewAll": "عرض الكل",
  "bb.what": "ما يمكنك فعله هنا",
  "bb.what1": "عرض كل بنك دم",
  "bb.what2": "انشر طلبًا لتنبيه المتبرعين المطابقين في مقاطعتك",
  "bb.what3": "تحقق في 30 ثانية مما إذا كان بإمكانك التبرع",
  "bb.what4": "ابحث عن مخيمات التبرع بالدم",
  "dd.less": "عرض أقل",
  "dd.readMore": "اقرأ المزيد",
  "doc.all": "doc.all",
  "doc.sub": "doc.sub",
  "doc.yrs": "doc.yrs",
  "foot.slogan": "foot.slogan",
  "hd.about": "عن هذا المستشفى",
  "hd.all": "جميع المستشفيات",
  "hd.allDocs": "عرض الكل",
  "hd.allPhotos": "عرض الكل",
  "hd.allReviews": "عرض الكل",
  "hd.anyDept": "جميع الأقسام",
  "hd.back": "رجوع",
  "hd.book": "حجز موعد",
  "hd.bookDoc": "احجز",
  "hd.bookSub": "احصل على موعد مع أفضل الأطباء",
  "hd.branches": "الفروع",
  "hd.c.approvedListing": "قائمة معتمدة — لا تزال تفاصيل الملف الشخصي قيد الاستكمال",
  "hd.c.branches": "فروع",
  "hd.c.docs": "أطباء على Tshastho",
  "hd.c.er": "خدمات الطوارئ",
  "hd.c.er247": "خدمات الطوارئ على مدار 24/7",
  "hd.c.verified": "موثّق من Tshastho",
  "hd.call": "اتصل الآن",
  "hd.callNow": "اتصل الآن",
  "hd.cancel": "إلغاء",
  "hd.chooseDoc": "اختر الطبيب",
  "hd.chooseTime": "اختر الوقت",
  "hd.confirm": "تأكيد الموعد",
  "hd.contact": "معلومات الاتصال",
  "hd.copied": "تم نسخ الرابط",
  "hd.deptHint": "عرض أطباء",
  "hd.depts": "أقسامنا",
  "hd.direction": "الحصول على الاتجاهات",
  "hd.docs": "أطباؤنا الخبراء",
  "hd.email": "إرسال بريد إلكتروني",
  "hd.erSub": "احصل على دعم طبي فوري",
  "hd.fa1": "اختر قسمًا وطبيبًا في بطاقة حجز موعد، واختر التاريخ والوقت، ثم أكّد لدى الطبيب",
  "hd.fa1b": "لا يوجد أطباء مدرجون للحجز عبر الإنترنت بعد. يرجى التواصل مع المستشفى مباشرة.",
  "hd.fa2a": "نعم، خدمات الطوارئ متاحة على مدار 24/7.",
  "hd.fa2b": "نعم، خدمات الطوارئ متاحة.",
  "hd.fa2c": "خط مساعدة الطوارئ",
  "hd.fa3": "ولديه أيضًا",
  "hd.fa3b": "فرع/فروع إضافية، مدرجة ضمن الفروع.",
  "hd.fa5a": "الهاتف",
  "hd.fa5b": "البريد الإلكتروني",
  "hd.fac": "مرافقنا",
  "hd.faqs": "الأسئلة الشائعة",
  "hd.fq1": "كيف أحجز موعدًا؟",
  "hd.fq1b": "هل يمكنني الحجز عبر الإنترنت؟",
  "hd.fq2": "هل تتوفر رعاية الطوارئ؟",
  "hd.fq3": "أين يقع المستشفى؟",
  "hd.fq4": "ما الأقسام المتاحة؟",
  "hd.fq5": "كيف يمكنني التواصل مع المستشفى؟",
  "hd.gallery": "معرض الصور",
  "hd.helpline": "خط مساعدة الطوارئ",
  "hd.highlights": "أبرز مميزات المستشفى",
  "hd.less": "عرض أقل",
  "hd.listing": "قائمة معلومات: هذا المستشفى مدرج لدى Tshastho. الحجز عبر الإنترنت غير متاح، يرجى الاتصال بالمستشفى مباشرة.",
  "hd.location": "الموقع",
  "hd.loginReview": "سجّل الدخول لكتابة تقييم",
  "hd.more": "المزيد",
  "hd.needEr": "هل تحتاج إلى رعاية طارئة؟",
  "hd.noAbout": "لم يضف هذا المستشفى وصفًا بعد.",
  "hd.noContact": "لم تتم إضافة تفاصيل الاتصال بعد.",
  "hd.noDeptDocs": "لا يوجد أطباء مدرجون لهذا القسم بعد.",
  "hd.noDocs": "لا يوجد أطباء مدرجون لهذا المستشفى بعد.",
  "hd.noRev": "كن أول من يقيّم هذا المستشفى.",
  "hd.noSlots": "لا توجد مواعيد متاحة في هذا اليوم",
  "hd.noneInDept": "لا يوجد أطباء في هذا القسم",
  "hd.pageTitle": "تفاصيل المستشفى",
  "hd.pickDocFirst": "اختر طبيبًا أولًا",
  "hd.revFail": "تعذّر إرسال تقييمك.",
  "hd.revPh": "شارك تجربتك (اختياري)",
  "hd.revThanks": "شكرًا لك! تمت إضافة تقييمك.",
  "hd.reviews": "تقييمات المرضى",
  "hd.secure": "آمن وموثوق 100%",
  "hd.share": "مشاركة",
  "hd.showAll": "عرض الكل",
  "hd.since": "منذ",
  "hd.step1": "اختر القسم",
  "hd.step2": "اختر الطبيب",
  "hd.step3": "اختر التاريخ",
  "hd.step4": "اختر الوقت",
  "hd.submitReview": "إرسال التقييم",
  "hd.svcCount": "خدمات",
  "hd.tBranches": "الفروع",
  "hd.tDepts": "الأقسام",
  "hd.tDoctors": "الأطباء",
  "hd.tServices": "الخدمات",
  "hd.tSince": "تأسس",
  "hd.tYes": "نعم",
  "hd.tabDepts": "الأقسام",
  "hd.tabDocs": "الأطباء",
  "hd.tabFac": "المرافق",
  "hd.tabFaqs": "الأسئلة الشائعة",
  "hd.tabGallery": "المعرض",
  "hd.tabLoc": "الموقع",
  "hd.tabOverview": "نظرة عامة",
  "hd.tabReviews": "التقييمات",
  "hd.today": "اليوم",
  "hd.tour": "شاهد جولة المستشفى",
  "hd.verifiedHosp": "مستشفى موثّق",
  "hd.viewAll": "عرض الكل",
  "hd.views": "المشاهدات",
  "hd.visit": "زيارة",
  "hd.writeReview": "اكتب تقييمًا",
  "hd.yourRating": "تقييمك",
  "hd.yrs": "سنوات من التميز",
  "hd.yrs1": "سنوات",
  "hd.yrs2": "من التميز",
  "hero.search": "hero.search",
  "hp.allAreas": "كل المناطق",
  "hp.allCities": "كل المدن",
  "hp.allRatings": "كل التقييمات",
  "hp.apply": "تطبيق عوامل التصفية",
  "hp.applyShort": "تطبيق عوامل التصفية",
  "hp.availability": "التوفر",
  "hp.badge2": "موثّق وموثوق",
  "hp.beds": "أسرّة",
  "hp.book": "احجز موعدًا",
  "hp.c1": "مستشفيات موثوقة",
  "hp.c2": "أطباء خبراء",
  "hp.c4": "رعاية عالية الجودة",
  "hp.catAll": "الكل",
  "hp.clear": "مسح كل عوامل التصفية",
  "hp.clearShort": "مسح الكل",
  "hp.depts": "أقسام",
  "hp.depts2": "الأقسام",
  "hp.doctorsShort": "الأطباء",
  "hp.emergency": "طوارئ",
  "hp.emergencyAvail": "خدمة الطوارئ متاحة",
  "hp.facilities": "المرافق",
  "hp.fewer": "خدمات أقل",
  "hp.filterShort": "تصفية",
  "hp.filters": "تصفية المستشفيات",
  "hp.found": "تم العثور عليها",
  "hp.help": "تحتاج إلى مساعدة؟",
  "hp.helpSub": "فريق الدعم لدينا هنا من أجلك.",
  "hp.helpSub2": "فريق الدعم لدينا هنا!",
  "hp.heroA": "ابحث عن أفضل المستشفيات",
  "hp.heroB": "بالقرب منك",
  "hp.heroHosp": "المستشفيات",
  "hp.heroNear": "بالقرب منك",
  "hp.heroSub2": "رعاية صحية عالمية المستوى في متناول يدك",
  "hp.heroSubM": "مرافق رعاية صحية موثوقة لغدٍ أكثر صحة",
  "hp.hospital": "مستشفى",
  "hp.hospitals": "المستشفيات",
  "hp.learn": "ابحث عن طبيب",
  "hp.location": "الموقع",
  "hp.more": "المزيد من الخدمات",
  "hp.next": "التالي",
  "hp.noReviews": "لا توجد تقييمات بعد",
  "hp.none": "لم يتم العثور على مستشفيات. جرّب عوامل تصفية مختلفة.",
  "hp.of": "من",
  "hp.open247": "مفتوح على مدار الساعة 24/7",
  "hp.ph": "ابحث عن المستشفيات بالاسم أو المنطقة…",
  "hp.phM2": "ابحث عن اسم المستشفى...",
  "hp.prev": "السابق",
  "hp.promoA": "استشر الأطباء عبر الإنترنت",
  "hp.promoB": "استشارة بالفيديو مع أفضل الأطباء من أي مكان",
  "hp.promoS": "استشارة بالفيديو مع أطباء موثّقين",
  "hp.promoT": "استشر الأطباء عبر الإنترنت",
  "hp.rating": "التقييم",
  "hp.review": "تقييم",
  "hp.reviews": "تقييمات",
  "hp.save": "حفظ المستشفى",
  "hp.search": "ابحث عن المستشفيات",
  "hp.services": "الخدمات",
  "hp.showing": "عرض",
  "hp.sort": "ترتيب حسب",
  "hp.sortBy": "ترتيب حسب",
  "hp.sortDoctors": "الأكثر أطباءً",
  "hp.sortName": "الاسم A–Z",
  "hp.sortPopular": "الأكثر شيوعًا",
  "hp.sortRating": "الأعلى تقييمًا",
  "hp.stars": "نجوم",
  "hp.support": "الدعم",
  "hp.topRated": "الأعلى تقييمًا",
  "hp.type": "نوع المستشفى",
  "hp.unsave": "إزالة من المستشفيات المحفوظة",
  "hp.verifiedShort": "موثّق",
  "hp.view": "عرض التفاصيل",
  "hp.voice": "البحث بالصوت",
  "hp.why": "لماذا تختار Tshastho؟",
  "hp.why1": "مستشفيات موثّقة ومعتمدة",
  "hp.why2": "الفروع والأقسام والأطباء معًا",
  "hp.why3": "احجز الطبيب الذي تختاره",
  "hp.why4": "آمن وخاص",
  "nav.dashboard": "لوحة التحكم",
  "nav.signup": "إنشاء حساب",
  "w.All BD": "كل بنغلاديش",
  "w.All Bangladesh": "كل بنغلاديش",
  "w.Blood Bank": "بنك الدم",
  "w.Book Appointment": "حجز موعد",
  "w.Diagnostics": "التشخيصات",
  "w.Equipment": "المعدات",
  "w.Explore Services": "استكشف الخدمات",
  "w.Home Care": "الرعاية المنزلية",
  "w.Hospitals": "المستشفيات",
  "w.Packages": "الباقات",
  "w.Pharmacies": "الصيدليات",
  "w.Search doctor": "ابحث عن طبيب...",
  "w.Telemedicine": "الطب عن بُعد",
  "w.Vaccination": "التطعيم",
  "w.Your Complete": "منصتك الكاملة",
  "dd.slogan1": "صحتك",
  "dd.slogan2": "أولويتنا",
  "dg.all": "جميع المراكز",
  "dg.allBd": "كل بنغلاديش",
  "dg.allCats": "جميع فئات الفحوصات",
  "dg.allDist": "جميع المناطق",
  "dg.anyRating": "أي تقييم",
  "dg.apply": "تطبيق عوامل التصفية",
  "dg.b1a": "تغطية على مستوى البلاد",
  "dg.b2a": "مراكز موثّقة",
  "dg.b2b": "فحوصات متاحة عبر الإنترنت",
  "dg.b3a": "حجز سريع وسهل",
  "dg.b3b": "الفحص والتاريخ والوقت في دقائق",
  "dg.badge": "شبكة رعاية صحية موثوقة في بنغلاديش",
  "dg.bookTest": "احجز فحصًا",
  "dg.cat": "فئة الفحص",
  "dg.centers": "مراكز",
  "dg.cities": "مدن",
  "dg.city": "مدينة",
  "dg.clear": "مسح الكل",
  "dg.closed": "مغلق",
  "dg.contact": "اتصل بنا",
  "dg.covered": "مشمولة",
  "dg.fast": "أسرع تقرير",
  "dg.filter": "تصفية النتائج",
  "dg.from": "الفحوصات تبدأ من",
  "dg.geoDenied": "إذن الموقع مطلوب لميزة بالقرب مني",
  "dg.h1a": "اعثر على أفضل",
  "dg.h1b": "مراكز التشخيص",
  "dg.h24": "خدمة 24/7",
  "dg.help": "تحتاج إلى مساعدة؟",
  "dg.helpSub": "فريق الدعم لدينا هنا لمساعدتك",
  "dg.home": "الجمع المنزلي",
  "dg.homeColl": "الجمع المنزلي",
  "dg.intl": "دولي",
  "dg.learn": "اعرف المزيد",
  "dg.loc": "الموقع",
  "dg.near": "بالقرب مني",
  "dg.noGeo": "لا يستطيع هذا المتصفح مشاركة الموقع",
  "dg.none": "لم يتم العثور على مراكز تشخيص",
  "dg.noneSub": "جرّب بحثًا مختلفًا أو امسح عوامل التصفية.",
  "dg.of": "من",
  "dg.openNow": "مفتوح الآن",
  "dg.ph": "ابحث عن مركز تشخيص أو فحص أو موقع...",
  "dg.price": "نطاق السعر",
  "dg.priceHint": "المراكز التي تبدأ فحوصاتها ضمن هذا النطاق",
  "dg.priceMax": "الحد الأقصى للسعر",
  "dg.priceMin": "الحد الأدنى للسعر",
  "dg.r1": "مراكز تشخيص موثوقة وموثّقة",
  "dg.r1b": "تُدرج فقط المراكز المعتمدة من Tshastho.",
  "dg.rating": "التقييم",
  "dg.sName": "الاسم (A–Z)",
  "dg.sNear": "الأقرب أولاً",
  "dg.sPop": "الأكثر شعبية",
  "dg.sPrice": "أقل سعر",
  "dg.sRate": "الأعلى تقييمًا",
  "dg.sTests": "أكبر عدد من الفحوصات",
  "dg.search": "بحث",
  "dg.showing": "عرض",
  "dg.sort": "الترتيب حسب:",
  "dg.sub": "احجز الفحوصات عبر الإنترنت. واحصل على التقارير رقميًا.",
  "dg.svc": "الخدمات",
  "dg.t1a": "موثّق 100%",
  "dg.t1b": "مراكز",
  "dg.t2a": "الحجز عبر الإنترنت",
  "dg.t2b": "اختر الفحص والتاريخ والوقت",
  "dg.t3a": "تقارير رقمية",
  "dg.t3b": "بوابة المريض",
  "dg.tag1": "تشخيص أفضل.",
  "dg.tag2": "بنغلاديش أكثر صحة.",
  "dg.testsShort": "فحوصات",
  "dg.top": "الأعلى تقييمًا",
  "dg.verified": "موثّق",
  "dg.viewMap": "عرض على الخريطة",
  "dg.w1": "مراكز موثّقة ومعتمدة",
  "dg.w2": "أسعار فحوصات شفافة",
  "dg.w3": "احجز عبر الإنترنت واختر وقتك",
  "dg.w4": "التقارير في بوابة المريض الخاصة بك",
  "dg.w5": "جمع العينات في المنزل",
  "dg.why": "لماذا تختار Tshastho؟",
  "w.More Services": "خدمات أخرى",
  "w.Everything You Need": "كل ما تحتاجه",
  "w.Learn More": "اعرف المزيد",
  "w.Healthcare": "للرعاية الصحية",
  "w.Platform": "المتكاملة",
  "w.Book appointments": "احجز المواعيد",
  "w.Find and book": "ابحث واحجز",
  "w.Order medicine": "اطلب الدواء",
  "w.Find donors": "ابحث عن متبرعين"
 },
 "ur": {
  "bb.allDist": "تمام اضلاع",
  "bb.allGroups": "تمام گروپس",
  "bb.askDonor": "اس عطیہ دہندہ سے پوچھیں",
  "bb.askLogin": "اس عطیہ دہندہ سے پوچھنے کے لیے لاگ ان کریں",
  "bb.askNeedReq": "عطیہ دہندگان سے پوچھنے کے لیے درخواست پوسٹ کریں",
  "bb.bankErr": "بلڈ بینک لوڈ نہیں ہو سکے۔ براہ کرم صفحہ ریفریش کریں۔",
  "bb.bankN": "بینک",
  "bb.banks": "بلڈ بینک",
  "bb.banksN": "بینک",
  "bb.brand": "Tshastho Blood Bank",
  "bb.call999": "جان کو خطرہ ہے؟ 999 پر کال کریں",
  "bb.camps": "عطیہ کیمپ",
  "bb.canDonate": "میں خون دے سکتا ہوں",
  "bb.dirIn": "بلڈ بینک —",
  "bb.dirSub": "جانے سے پہلے کال کریں",
  "bb.dirTitle": "بلڈ بینک ڈائریکٹری",
  "bb.district": "ضلع",
  "bb.donateNow": "ابھی خون عطیہ کریں",
  "bb.donations": "بار خون کا عطیہ",
  "bb.donor": "خون کے عطیہ دہندہ بنیں",
  "bb.emSub": "فوری خون چاہیے؟ ابھی اپنی درخواست پوسٹ کریں۔",
  "bb.emTitle": "ہنگامی خون کی درخواست",
  "bb.findDonor": "عطیہ دہندہ تلاش کریں",
  "bb.findDonorSub": "گروپ اور ضلع کے ذریعے تلاش کریں",
  "bb.firstDon": "پہلے عطیہ دہندہ بنیں",
  "bb.hero1": "خون عطیہ کریں۔",
  "bb.hero2": "جانیں بچائیں۔",
  "bb.heroSub": "پورے بنگلہ دیش میں بلڈ بینک تلاش کریں، عطیہ دہندگان تلاش کریں اور خون کی درخواست کریں۔",
  "bb.heroes": "ہیروز کی فہرست",
  "bb.impact": "Tshastho بلڈ نیٹ ورک",
  "bb.leaderboard": "لیڈر بورڈ",
  "bb.life1": "جان بچانے والے بنیں",
  "bb.life2": "خون عطیہ کریں!",
  "bb.lifeSub": "آپ کا چھوٹا سا قدم بڑا فرق لا سکتا ہے۔",
  "bb.loadErr": "لوڈ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔",
  "bb.low": "کم",
  "bb.noBank": "ابھی کوئی بلڈ بینک درج نہیں ہے",
  "bb.noBankIn": "ابھی یہاں کوئی بلڈ بینک درج نہیں ہے —",
  "bb.noBankSub": "کوئی اور ضلع آزمائیں، یا قریبی مریضوں کی مدد کے لیے اپنا بلڈ بینک رجسٹر کریں۔",
  "bb.noDon": "کوئی عطیہ دہندہ نہیں ملا",
  "bb.noDonSub": "یہاں ابھی کوئی عطیہ دہندہ رجسٹر نہیں ہے۔",
  "bb.noReq": "کوئی کھلی درخواست نہیں",
  "bb.noReqSub": "اس وقت کوئی خون نہیں مانگ رہا۔",
  "bb.none": "کوئی نہیں",
  "bb.postReq": "درخواست پوسٹ کریں",
  "bb.profile": "میری بلڈ پروفائل",
  "bb.register": "رجسٹر کریں",
  "bb.report": "اس درخواست کی رپورٹ کریں",
  "bb.reportDonor": "رپورٹ کریں",
  "bb.reqBtn": "خون کی درخواست کریں",
  "bb.responded": "عطیہ دہندہ نے جواب دیا",
  "bb.retry": "دوبارہ کوشش کریں",
  "bb.runBank": "بلڈ بینک چلاتے ہیں؟",
  "bb.runBankSub": "اسے Tshastho پر درج کریں اور اپنا اسٹاک آن لائن سنبھالیں۔",
  "bb.safe": "محفوظ رہیں",
  "bb.safe1": "خون عطیہ کرنے کے لیے کسی کو کبھی پیسے نہ دیں",
  "bb.safe2": "اسٹاک کی تصدیق کے لیے بلڈ بینک کو کال کریں",
  "bb.safe3": "لائسنس یافتہ بلڈ بینک میں کراس میچ کرائیں",
  "bb.safe4": "جعلی یا نامناسب پوسٹس کی رپورٹ کریں",
  "bb.safeMore": "حفاظتی نوٹس",
  "bb.search": "تلاش کریں",
  "bb.searchA": "تلاش کریں",
  "bb.searchB": "خون",
  "bb.searchDonor": "عطیہ دہندہ تلاش کریں",
  "bb.searchTitle": "خون تلاش کریں",
  "bb.seeAllDist": "تمام اضلاع دیکھیں",
  "bb.selGroup": "بلڈ گروپ منتخب کریں",
  "bb.share": "WhatsApp / Facebook پر شیئر کریں",
  "bb.staleStock": "کچھ اسٹاک حال ہی میں اپ ڈیٹ نہیں ہوا اور پرانا ہو سکتا ہے — براہ کرم تصدیق کے لیے بلڈ بینک کو کال کریں۔",
  "bb.statBanks": "بلڈ بینک",
  "bb.statEligible": "اہل عطیہ دہندگان",
  "bb.statOpen": "کھلی درخواستیں",
  "bb.tabDon": "عطیہ دہندگان",
  "bb.tabReq": "خون کی درخواستیں",
  "bb.units": "یونٹ",
  "bb.viewAll": "سب دیکھیں",
  "bb.what": "یہاں آپ کیا کر سکتے ہیں",
  "bb.what1": "ہر بلڈ بینک دیکھیں",
  "bb.what2": "اپنے ضلع کے مماثل عطیہ دہندگان کو مطلع کرنے کے لیے درخواست پوسٹ کریں",
  "bb.what3": "30 سیکنڈ میں چیک کریں کہ آیا آپ خون دے سکتے ہیں",
  "bb.what4": "خون عطیہ کیمپ تلاش کریں",
  "dd.less": "کم دکھائیں",
  "dd.readMore": "مزید پڑھیں",
  "doc.all": "doc.all",
  "doc.sub": "doc.sub",
  "doc.yrs": "doc.yrs",
  "foot.slogan": "foot.slogan",
  "hd.about": "اس ہسپتال کے بارے میں",
  "hd.all": "تمام ہسپتال",
  "hd.allDocs": "سب دیکھیں",
  "hd.allPhotos": "سب دیکھیں",
  "hd.allReviews": "سب دیکھیں",
  "hd.anyDept": "تمام شعبے",
  "hd.back": "واپس",
  "hd.book": "اپائنٹمنٹ بک کریں",
  "hd.bookDoc": "بک کریں",
  "hd.bookSub": "بہترین ڈاکٹروں سے اپائنٹمنٹ لیں",
  "hd.branches": "شاخیں",
  "hd.c.approvedListing": "منظور شدہ فہرست — پروفائل کی تفصیلات ابھی مکمل کی جا رہی ہیں",
  "hd.c.branches": "شاخیں",
  "hd.c.docs": "Tshastho پر ڈاکٹر",
  "hd.c.er": "ہنگامی خدمات",
  "hd.c.er247": "24/7 ہنگامی خدمات",
  "hd.c.verified": "Tshastho سے تصدیق شدہ",
  "hd.call": "ابھی کال کریں",
  "hd.callNow": "ابھی کال کریں",
  "hd.cancel": "منسوخ کریں",
  "hd.chooseDoc": "ڈاکٹر منتخب کریں",
  "hd.chooseTime": "وقت منتخب کریں",
  "hd.confirm": "اپائنٹمنٹ کی تصدیق کریں",
  "hd.contact": "رابطے کی معلومات",
  "hd.copied": "لنک کاپی ہو گیا",
  "hd.deptHint": "اس شعبے کے ڈاکٹر دکھائے جا رہے ہیں:",
  "hd.depts": "ہمارے شعبے",
  "hd.direction": "راستہ حاصل کریں",
  "hd.docs": "ہمارے ماہر ڈاکٹر",
  "hd.email": "ای میل بھیجیں",
  "hd.erSub": "فوری طبی مدد حاصل کریں",
  "hd.fa1": "اپائنٹمنٹ بک کریں کارڈ میں شعبہ اور ڈاکٹر منتخب کریں، تاریخ اور وقت منتخب کریں، پھر ڈاکٹر کے پاس تصدیق کریں",
  "hd.fa1b": "آن لائن بکنگ کے لیے ابھی کوئی ڈاکٹر درج نہیں ہے۔ براہ کرم اسپتال سے براہ راست رابطہ کریں۔",
  "hd.fa2a": "جی ہاں، ہنگامی خدمات 24/7 دستیاب ہیں۔",
  "hd.fa2b": "جی ہاں، ہنگامی خدمات دستیاب ہیں۔",
  "hd.fa2c": "ہنگامی ہیلپ لائن",
  "hd.fa3": "اس کی",
  "hd.fa3b": "مزید شاخیں بھی ہیں، جو شاخوں میں درج ہیں۔",
  "hd.fa5a": "فون",
  "hd.fa5b": "ای میل",
  "hd.fac": "ہماری سہولتیں",
  "hd.faqs": "اکثر پوچھے جانے والے سوالات",
  "hd.fq1": "میں اپائنٹمنٹ کیسے بک کروں؟",
  "hd.fq1b": "کیا آن لائن بکنگ ممکن ہے؟",
  "hd.fq2": "کیا ہنگامی دیکھ بھال دستیاب ہے؟",
  "hd.fq3": "اسپتال کہاں واقع ہے؟",
  "hd.fq4": "کون سے شعبے دستیاب ہیں؟",
  "hd.fq5": "اسپتال سے رابطہ کیسے کریں؟",
  "hd.gallery": "تصاویر کی گیلری",
  "hd.helpline": "ہنگامی ہیلپ لائن",
  "hd.highlights": "اسپتال کی نمایاں خصوصیات",
  "hd.less": "کم دکھائیں",
  "hd.listing": "معلوماتی فہرست: یہ اسپتال Tshastho میں درج ہے۔ آن لائن بکنگ دستیاب نہیں ہے، براہ کرم اسپتال کو براہ راست کال کریں۔",
  "hd.location": "مقام",
  "hd.loginReview": "جائزہ لکھنے کے لیے لاگ ان کریں",
  "hd.more": "مزید",
  "hd.needEr": "ہنگامی دیکھ بھال چاہیے؟",
  "hd.noAbout": "اس اسپتال نے ابھی تک تفصیل شامل نہیں کی ہے۔",
  "hd.noContact": "ابھی تک رابطے کی کوئی تفصیل شامل نہیں کی گئی ہے۔",
  "hd.noDeptDocs": "اس شعبے کے لیے ابھی کوئی ڈاکٹر درج نہیں ہے۔",
  "hd.noDocs": "اس اسپتال کے لیے ابھی کوئی ڈاکٹر درج نہیں ہے۔",
  "hd.noRev": "اس اسپتال کا جائزہ لینے والے پہلے فرد بنیں۔",
  "hd.noSlots": "اس دن کوئی سلاٹ دستیاب نہیں ہے",
  "hd.noneInDept": "اس شعبے میں کوئی ڈاکٹر نہیں ہے",
  "hd.pageTitle": "اسپتال کی تفصیلات",
  "hd.pickDocFirst": "پہلے ڈاکٹر منتخب کریں",
  "hd.revFail": "آپ کا جائزہ جمع نہیں ہو سکا۔",
  "hd.revPh": "اپنا تجربہ شیئر کریں (اختیاری)",
  "hd.revThanks": "شکریہ! آپ کا جائزہ شامل کر دیا گیا ہے۔",
  "hd.reviews": "مریضوں کے جائزے",
  "hd.secure": "100% محفوظ اور قابل اعتماد",
  "hd.share": "شیئر کریں",
  "hd.showAll": "سب دکھائیں",
  "hd.since": "قائم شدہ:",
  "hd.step1": "شعبہ منتخب کریں",
  "hd.step2": "ڈاکٹر منتخب کریں",
  "hd.step3": "تاریخ منتخب کریں",
  "hd.step4": "وقت منتخب کریں",
  "hd.submitReview": "جائزہ جمع کریں",
  "hd.svcCount": "خدمات",
  "hd.tBranches": "شاخیں",
  "hd.tDepts": "شعبے",
  "hd.tDoctors": "ڈاکٹر",
  "hd.tServices": "خدمات",
  "hd.tSince": "قائم شدہ",
  "hd.tYes": "جی ہاں",
  "hd.tabDepts": "شعبے",
  "hd.tabDocs": "ڈاکٹر",
  "hd.tabFac": "سہولتیں",
  "hd.tabFaqs": "اکثر پوچھے جانے والے سوالات",
  "hd.tabGallery": "گیلری",
  "hd.tabLoc": "مقام",
  "hd.tabOverview": "جائزہ",
  "hd.tabReviews": "جائزے",
  "hd.today": "آج",
  "hd.tour": "ہسپتال کا دورہ دیکھیں",
  "hd.verifiedHosp": "تصدیق شدہ ہسپتال",
  "hd.viewAll": "سب دیکھیں",
  "hd.views": "ویوز",
  "hd.visit": "وزٹ",
  "hd.writeReview": "جائزہ لکھیں",
  "hd.yourRating": "آپ کی ریٹنگ",
  "hd.yrs": "عمدگی کے سال",
  "hd.yrs1": "سال",
  "hd.yrs2": "عمدگی کے",
  "hero.search": "hero.search",
  "hp.allAreas": "تمام علاقے",
  "hp.allCities": "تمام شہر",
  "hp.allRatings": "تمام ریٹنگز",
  "hp.apply": "فلٹر لگائیں",
  "hp.applyShort": "فلٹر لگائیں",
  "hp.availability": "دستیابی",
  "hp.badge2": "تصدیق شدہ اور قابل اعتماد",
  "hp.beds": "بستر",
  "hp.book": "اپائنٹمنٹ بک کریں",
  "hp.c1": "قابل اعتماد ہسپتال",
  "hp.c2": "ماہر ڈاکٹر",
  "hp.c4": "معیاری دیکھ بھال",
  "hp.catAll": "سب",
  "hp.clear": "تمام فلٹر صاف کریں",
  "hp.clearShort": "سب صاف کریں",
  "hp.depts": "شعبے",
  "hp.depts2": "شعبے",
  "hp.doctorsShort": "ڈاکٹر",
  "hp.emergency": "ایمرجنسی",
  "hp.emergencyAvail": "ایمرجنسی دستیاب ہے",
  "hp.facilities": "سہولتیں",
  "hp.fewer": "کم خدمات",
  "hp.filterShort": "فلٹر",
  "hp.filters": "ہسپتال فلٹر کریں",
  "hp.found": "ملے",
  "hp.help": "مدد چاہیے؟",
  "hp.helpSub": "ہماری سپورٹ ٹیم آپ کے لیے حاضر ہے۔",
  "hp.helpSub2": "ہماری سپورٹ ٹیم حاضر ہے!",
  "hp.heroA": "بہترین ہسپتال تلاش کریں",
  "hp.heroB": "آپ کے قریب",
  "hp.heroHosp": "ہسپتال",
  "hp.heroNear": "آپ کے قریب",
  "hp.heroSub2": "عالمی معیار کی صحت کی سہولت آپ کی انگلیوں پر",
  "hp.heroSubM": "صحت مند کل کے لیے قابل اعتماد صحت کی سہولتیں",
  "hp.hospital": "ہسپتال",
  "hp.hospitals": "ہسپتال",
  "hp.learn": "ڈاکٹر تلاش کریں",
  "hp.location": "مقام",
  "hp.more": "مزید خدمات",
  "hp.next": "اگلا",
  "hp.noReviews": "ابھی تک کوئی جائزہ نہیں",
  "hp.none": "کوئی ہسپتال نہیں ملا۔ مختلف فلٹر آزمائیں۔",
  "hp.of": "میں سے",
  "hp.open247": "24/7 کھلا",
  "hp.ph": "نام یا علاقے سے ہسپتال تلاش کریں…",
  "hp.phM2": "ہسپتال کا نام تلاش کریں...",
  "hp.prev": "پچھلا",
  "hp.promoA": "آن لائن ڈاکٹر سے مشورہ کریں",
  "hp.promoB": "کہیں سے بھی بہترین ڈاکٹروں کے ساتھ ویڈیو مشورہ",
  "hp.promoS": "تصدیق شدہ ڈاکٹروں کے ساتھ ویڈیو مشورہ",
  "hp.promoT": "آن لائن ڈاکٹر سے مشورہ کریں",
  "hp.rating": "ریٹنگ",
  "hp.review": "جائزہ",
  "hp.reviews": "جائزے",
  "hp.save": "ہسپتال محفوظ کریں",
  "hp.search": "ہسپتال تلاش کریں",
  "hp.services": "خدمات",
  "hp.showing": "دکھا رہے ہیں",
  "hp.sort": "ترتیب دیں",
  "hp.sortBy": "ترتیب دیں",
  "hp.sortDoctors": "سب سے زیادہ ڈاکٹر",
  "hp.sortName": "نام A–Z",
  "hp.sortPopular": "سب سے مقبول",
  "hp.sortRating": "ٹاپ ریٹڈ",
  "hp.stars": "ستارے",
  "hp.support": "سپورٹ",
  "hp.topRated": "ٹاپ ریٹڈ",
  "hp.type": "ہسپتال کی قسم",
  "hp.unsave": "محفوظ ہسپتالوں سے ہٹائیں",
  "hp.verifiedShort": "تصدیق شدہ",
  "hp.view": "تفصیلات دیکھیں",
  "hp.voice": "آواز سے تلاش کریں",
  "hp.why": "Tshastho کیوں منتخب کریں؟",
  "hp.why1": "تصدیق شدہ اور منظور شدہ ہسپتال",
  "hp.why2": "شاخیں، شعبے اور ڈاکٹر ایک ساتھ",
  "hp.why3": "اپنی پسند کے ڈاکٹر کو بک کریں",
  "hp.why4": "محفوظ اور نجی",
  "nav.dashboard": "ڈیش بورڈ",
  "nav.signup": "سائن اپ کریں",
  "w.All BD": "پورا بنگلہ دیش",
  "w.All Bangladesh": "پورا بنگلہ دیش",
  "w.Blood Bank": "بلڈ بینک",
  "w.Book Appointment": "اپائنٹمنٹ بک کریں",
  "w.Diagnostics": "تشخیصات",
  "w.Equipment": "آلات",
  "w.Explore Services": "خدمات دیکھیں",
  "w.Home Care": "ہوم کیئر",
  "w.Hospitals": "ہسپتال",
  "w.Packages": "پیکیجز",
  "w.Pharmacies": "فارمیسیاں",
  "w.Search doctor": "ڈاکٹر تلاش کریں...",
  "w.Telemedicine": "ٹیلی میڈیسن",
  "w.Vaccination": "ویکسینیشن",
  "w.Your Complete": "آپ کا مکمل",
  "dd.slogan1": "آپ کی صحت",
  "dd.slogan2": "ہماری ترجیح",
  "dg.all": "تمام مراکز",
  "dg.allBd": "پورا بنگلہ دیش",
  "dg.allCats": "تمام ٹیسٹ زمرے",
  "dg.allDist": "تمام اضلاع",
  "dg.anyRating": "کوئی بھی درجہ بندی",
  "dg.apply": "فلٹرز لاگو کریں",
  "dg.b1a": "ملک گیر کوریج",
  "dg.b2a": "تصدیق شدہ مراکز",
  "dg.b2b": "ٹیسٹ آن لائن دستیاب ہیں",
  "dg.b3a": "تیز اور آسان بکنگ",
  "dg.b3b": "منٹوں میں ٹیسٹ، تاریخ اور وقت",
  "dg.badge": "بنگلہ دیش میں قابل اعتماد صحت کی دیکھ بھال کا نیٹ ورک",
  "dg.bookTest": "ٹیسٹ بک کریں",
  "dg.cat": "ٹیسٹ زمرہ",
  "dg.centers": "مراکز",
  "dg.cities": "شہر",
  "dg.city": "شہر",
  "dg.clear": "سب صاف کریں",
  "dg.closed": "بند",
  "dg.contact": "ہم سے رابطہ کریں",
  "dg.covered": "شامل",
  "dg.fast": "تیز ترین رپورٹ",
  "dg.filter": "نتائج فلٹر کریں",
  "dg.from": "ٹیسٹ شروع",
  "dg.geoDenied": "قریب میرے لیے مقام کی اجازت درکار ہے",
  "dg.h1a": "بہترین تلاش کریں",
  "dg.h1b": "تشخیصی مراکز",
  "dg.h24": "24/7 سروس",
  "dg.help": "مدد چاہیے؟",
  "dg.helpSub": "ہماری سپورٹ ٹیم آپ کی مدد کے لیے یہاں ہے",
  "dg.home": "ہوم کلیکشن",
  "dg.homeColl": "ہوم کلیکشن",
  "dg.intl": "بین الاقوامی",
  "dg.learn": "مزید جانیں",
  "dg.loc": "مقام",
  "dg.near": "میرے قریب",
  "dg.noGeo": "یہ براؤزر مقام شیئر نہیں کر سکتا",
  "dg.none": "کوئی تشخیصی مرکز نہیں ملا",
  "dg.noneSub": "کوئی اور تلاش آزمائیں یا فلٹرز صاف کریں۔",
  "dg.of": "میں سے",
  "dg.openNow": "ابھی کھلا ہے",
  "dg.ph": "تشخیصی مرکز، ٹیسٹ یا مقام تلاش کریں...",
  "dg.price": "قیمت کی حد",
  "dg.priceHint": "وہ مراکز جن کے ٹیسٹ اس حد میں شروع ہوتے ہیں",
  "dg.priceMax": "زیادہ سے زیادہ قیمت",
  "dg.priceMin": "کم سے کم قیمت",
  "dg.r1": "قابل اعتماد اور تصدیق شدہ تشخیصی مراکز",
  "dg.r1b": "صرف Tshastho سے منظور شدہ مراکز درج ہیں۔",
  "dg.rating": "درجہ بندی",
  "dg.sName": "نام (A–Z)",
  "dg.sNear": "قریب ترین پہلے",
  "dg.sPop": "سب سے مقبول",
  "dg.sPrice": "سب سے کم قیمت",
  "dg.sRate": "اعلیٰ درجہ بندی",
  "dg.sTests": "سب سے زیادہ ٹیسٹ",
  "dg.search": "تلاش کریں",
  "dg.showing": "دکھا رہے ہیں",
  "dg.sort": "ترتیب دیں:",
  "dg.sub": "آن لائن ٹیسٹ بک کریں۔ رپورٹس ڈیجیٹل طور پر حاصل کریں۔",
  "dg.svc": "خدمات",
  "dg.t1a": "100% تصدیق شدہ",
  "dg.t1b": "مراکز",
  "dg.t2a": "آن لائن بکنگ",
  "dg.t2b": "ٹیسٹ، تاریخ، وقت منتخب کریں",
  "dg.t3a": "ڈیجیٹل رپورٹس",
  "dg.t3b": "مریض پورٹل",
  "dg.tag1": "بہتر تشخیص۔",
  "dg.tag2": "ایک صحت مند بنگلہ دیش۔",
  "dg.testsShort": "ٹیسٹ",
  "dg.top": "اعلیٰ درجہ بندی",
  "dg.verified": "تصدیق شدہ",
  "dg.viewMap": "نقشے پر دیکھیں",
  "dg.w1": "تصدیق شدہ اور منظور شدہ مراکز",
  "dg.w2": "شفاف ٹیسٹ قیمتیں",
  "dg.w3": "آن لائن بک کریں، اپنا وقت منتخب کریں",
  "dg.w4": "آپ کے مریض پورٹل میں رپورٹس",
  "dg.w5": "گھر پر نمونہ جمع کرنا",
  "dg.why": "Tshastho کیوں منتخب کریں؟",
  "w.More Services": "مزید خدمات",
  "w.Everything You Need": "آپ کو جو کچھ چاہیے",
  "w.Learn More": "مزید جانیں",
  "w.Healthcare": "صحت کی دیکھ بھال",
  "w.Platform": "پلیٹ فارم",
  "w.Book appointments": "اپائنٹمنٹ بک کریں",
  "w.Find and book": "تلاش کریں اور بک کریں",
  "w.Order medicine": "دوا آرڈر کریں",
  "w.Find donors": "عطیہ دہندگان تلاش کریں"
 },
 "ms": {
  "bb.allDist": "Semua daerah",
  "bb.allGroups": "Semua kumpulan",
  "bb.askDonor": "Tanya penderma ini",
  "bb.askLogin": "Log masuk untuk tanya penderma ini",
  "bb.askNeedReq": "Siarkan permintaan untuk tanya penderma",
  "bb.bankErr": "Bank darah tidak dapat dimuatkan. Sila segarkan halaman.",
  "bb.bankN": "bank",
  "bb.banks": "Bank darah",
  "bb.banksN": "bank",
  "bb.brand": "Tshastho Blood Bank",
  "bb.call999": "Nyawa terancam? Hubungi 999",
  "bb.camps": "Kem derma darah",
  "bb.canDonate": "Saya boleh menderma",
  "bb.dirIn": "Bank darah di",
  "bb.dirSub": "Hubungi sebelum pergi",
  "bb.dirTitle": "Direktori Bank Darah",
  "bb.district": "Daerah",
  "bb.donateNow": "Derma sekarang",
  "bb.donations": "derma darah",
  "bb.donor": "Jadi Penderma",
  "bb.emSub": "Perlu darah segera? Siarkan permintaan anda sekarang.",
  "bb.emTitle": "Permintaan Darah Kecemasan",
  "bb.findDonor": "Cari Penderma",
  "bb.findDonorSub": "Cari mengikut kumpulan dan daerah",
  "bb.firstDon": "Jadi penderma pertama",
  "bb.hero1": "Derma Darah.",
  "bb.hero2": "Selamatkan Nyawa.",
  "bb.heroSub": "Cari bank darah, cari penderma dan minta darah di seluruh Bangladesh.",
  "bb.heroes": "Dewan Wira",
  "bb.impact": "Rangkaian Darah Tshastho",
  "bb.leaderboard": "Papan Pendahulu",
  "bb.life1": "Jadi Penyelamat Nyawa",
  "bb.life2": "Derma Darah!",
  "bb.lifeSub": "Tindakan kecil anda boleh membawa perubahan besar.",
  "bb.loadErr": "Tidak dapat dimuatkan. Sila cuba lagi.",
  "bb.low": "Rendah",
  "bb.noBank": "Belum ada bank darah disenaraikan",
  "bb.noBankIn": "Belum ada bank darah disenaraikan di",
  "bb.noBankSub": "Cuba daerah lain, atau daftar bank darah anda untuk membantu pesakit berdekatan.",
  "bb.noDon": "Tiada penderma ditemui",
  "bb.noDonSub": "Belum ada penderma berdaftar di sini.",
  "bb.noReq": "Tiada permintaan terbuka",
  "bb.noReqSub": "Tiada sesiapa meminta darah sekarang.",
  "bb.none": "Tiada",
  "bb.postReq": "Siarkan permintaan",
  "bb.profile": "Profil darah saya",
  "bb.register": "Daftar",
  "bb.report": "Laporkan permintaan ini",
  "bb.reportDonor": "Lapor",
  "bb.reqBtn": "Minta darah",
  "bb.responded": "penderma memberi respons",
  "bb.retry": "Cuba lagi",
  "bb.runBank": "Mengendalikan bank darah?",
  "bb.runBankSub": "Senaraikannya di Tshastho dan urus stok anda dalam talian.",
  "bb.safe": "Kekal selamat",
  "bb.safe1": "Jangan sekali-kali bayar sesiapa untuk menderma darah",
  "bb.safe2": "Hubungi bank darah untuk sahkan stok",
  "bb.safe3": "Buat padanan silang di bank darah berlesen",
  "bb.safe4": "Laporkan siaran palsu atau kesat",
  "bb.safeMore": "Notis keselamatan",
  "bb.search": "Cari",
  "bb.searchA": "Cari",
  "bb.searchB": "Darah",
  "bb.searchDonor": "Cari penderma",
  "bb.searchTitle": "Cari darah",
  "bb.seeAllDist": "Lihat semua daerah",
  "bb.selGroup": "Pilih kumpulan darah",
  "bb.share": "Kongsi di WhatsApp / Facebook",
  "bb.staleStock": "Sesetengah stok tidak dikemas kini baru-baru ini dan mungkin lapuk — sila hubungi bank darah untuk pengesahan.",
  "bb.statBanks": "Bank darah",
  "bb.statEligible": "Penderma layak",
  "bb.statOpen": "Permintaan terbuka",
  "bb.tabDon": "Penderma",
  "bb.tabReq": "Permintaan Darah",
  "bb.units": "unit",
  "bb.viewAll": "Lihat semua",
  "bb.what": "Apa yang anda boleh buat di sini",
  "bb.what1": "Lihat setiap bank darah",
  "bb.what2": "Siarkan permintaan untuk maklumkan penderma sepadan di daerah anda",
  "bb.what3": "Semak dalam 30 saat sama ada anda boleh menderma",
  "bb.what4": "Cari kem derma darah",
  "dd.less": "Tunjuk kurang",
  "dd.readMore": "Baca Lagi",
  "doc.all": "doc.all",
  "doc.sub": "doc.sub",
  "doc.yrs": "doc.yrs",
  "foot.slogan": "foot.slogan",
  "hd.about": "Tentang Hospital Ini",
  "hd.all": "Semua hospital",
  "hd.allDocs": "Lihat Semua",
  "hd.allPhotos": "Lihat Semua",
  "hd.allReviews": "Lihat Semua",
  "hd.anyDept": "Semua jabatan",
  "hd.back": "Kembali",
  "hd.book": "Tempah Janji Temu",
  "hd.bookDoc": "Tempah",
  "hd.bookSub": "Dapatkan janji temu dengan doktor terbaik",
  "hd.branches": "Cawangan",
  "hd.c.approvedListing": "Penyenaraian diluluskan — butiran profil masih dilengkapkan",
  "hd.c.branches": "cawangan",
  "hd.c.docs": "doktor di Tshastho",
  "hd.c.er": "Perkhidmatan Kecemasan",
  "hd.c.er247": "Perkhidmatan Kecemasan 24/7",
  "hd.c.verified": "Disahkan oleh Tshastho",
  "hd.call": "Hubungi Sekarang",
  "hd.callNow": "Hubungi Sekarang",
  "hd.cancel": "Batal",
  "hd.chooseDoc": "Pilih doktor",
  "hd.chooseTime": "Pilih masa",
  "hd.confirm": "Sahkan Janji Temu",
  "hd.contact": "Maklumat Hubungan",
  "hd.copied": "Pautan disalin",
  "hd.deptHint": "Menunjukkan doktor bagi",
  "hd.depts": "Jabatan Kami",
  "hd.direction": "Dapatkan Arah",
  "hd.docs": "Doktor Pakar Kami",
  "hd.email": "Hantar E-mel",
  "hd.erSub": "Dapatkan sokongan perubatan segera",
  "hd.fa1": "Pilih jabatan dan doktor dalam kad Tempah Janji Temu, pilih tarikh dan masa, kemudian sahkan dengan doktor",
  "hd.fa1b": "Tiada doktor disenaraikan untuk tempahan dalam talian lagi. Sila hubungi hospital secara terus.",
  "hd.fa2a": "Ya, perkhidmatan kecemasan tersedia 24/7.",
  "hd.fa2b": "Ya, perkhidmatan kecemasan tersedia.",
  "hd.fa2c": "Talian bantuan kecemasan",
  "hd.fa3": "Ia juga mempunyai",
  "hd.fa3b": "cawangan lagi, disenaraikan di bawah Cawangan.",
  "hd.fa5a": "Telefon",
  "hd.fa5b": "E-mel",
  "hd.fac": "Kemudahan Kami",
  "hd.faqs": "Soalan Lazim",
  "hd.fq1": "Bagaimanakah saya menempah janji temu?",
  "hd.fq1b": "Bolehkah saya membuat tempahan dalam talian?",
  "hd.fq2": "Adakah rawatan kecemasan tersedia?",
  "hd.fq3": "Di manakah hospital ini terletak?",
  "hd.fq4": "Jabatan apakah yang tersedia?",
  "hd.fq5": "Bagaimanakah saya boleh menghubungi hospital?",
  "hd.gallery": "Galeri Foto",
  "hd.helpline": "Talian Bantuan Kecemasan",
  "hd.highlights": "Sorotan Hospital",
  "hd.less": "Tunjuk kurang",
  "hd.listing": "Penyenaraian maklumat: hospital ini disenaraikan oleh Tshastho. Tempahan dalam talian tidak tersedia, sila hubungi hospital secara terus.",
  "hd.location": "Lokasi",
  "hd.loginReview": "Log masuk untuk menulis ulasan",
  "hd.more": "Lagi",
  "hd.needEr": "Perlukan Rawatan Kecemasan?",
  "hd.noAbout": "Hospital ini belum menambah penerangan lagi.",
  "hd.noContact": "Tiada butiran hubungan ditambah lagi.",
  "hd.noDeptDocs": "Tiada doktor disenaraikan untuk jabatan ini lagi.",
  "hd.noDocs": "Tiada doktor disenaraikan untuk hospital ini lagi.",
  "hd.noRev": "Jadilah yang pertama mengulas hospital ini.",
  "hd.noSlots": "Tiada slot pada hari ini",
  "hd.noneInDept": "Tiada doktor dalam jabatan ini",
  "hd.pageTitle": "Butiran Hospital",
  "hd.pickDocFirst": "Pilih doktor terlebih dahulu",
  "hd.revFail": "Ulasan anda tidak dapat dihantar.",
  "hd.revPh": "Kongsikan pengalaman anda (pilihan)",
  "hd.revThanks": "Terima kasih! Ulasan anda telah ditambah.",
  "hd.reviews": "Ulasan Pesakit",
  "hd.secure": "100% Selamat & Dipercayai",
  "hd.share": "Kongsi",
  "hd.showAll": "Tunjuk semua",
  "hd.since": "Sejak",
  "hd.step1": "Pilih Jabatan",
  "hd.step2": "Pilih Doktor",
  "hd.step3": "Pilih Tarikh",
  "hd.step4": "Pilih Masa",
  "hd.submitReview": "Hantar Ulasan",
  "hd.svcCount": "perkhidmatan",
  "hd.tBranches": "Cawangan",
  "hd.tDepts": "Jabatan",
  "hd.tDoctors": "Doktor",
  "hd.tServices": "Perkhidmatan",
  "hd.tSince": "Ditubuhkan",
  "hd.tYes": "Ya",
  "hd.tabDepts": "Jabatan",
  "hd.tabDocs": "Doktor",
  "hd.tabFac": "Kemudahan",
  "hd.tabFaqs": "Soalan Lazim",
  "hd.tabGallery": "Galeri",
  "hd.tabLoc": "Lokasi",
  "hd.tabOverview": "Gambaran Keseluruhan",
  "hd.tabReviews": "Ulasan",
  "hd.today": "Hari ini",
  "hd.tour": "Lihat Lawatan Hospital",
  "hd.verifiedHosp": "Hospital Disahkan",
  "hd.viewAll": "Lihat Semua",
  "hd.views": "Tontonan",
  "hd.visit": "Lawatan",
  "hd.writeReview": "Tulis Ulasan",
  "hd.yourRating": "Penilaian anda",
  "hd.yrs": "Tahun Kecemerlangan",
  "hd.yrs1": "Tahun",
  "hd.yrs2": "Kecemerlangan",
  "hero.search": "hero.search",
  "hp.allAreas": "Semua Kawasan",
  "hp.allCities": "Semua bandar",
  "hp.allRatings": "Semua Penilaian",
  "hp.apply": "Guna Penapis",
  "hp.applyShort": "Guna Penapis",
  "hp.availability": "Ketersediaan",
  "hp.badge2": "Disahkan & Dipercayai",
  "hp.beds": "katil",
  "hp.book": "Tempah Temu Janji",
  "hp.c1": "Hospital Dipercayai",
  "hp.c2": "Doktor Pakar",
  "hp.c4": "Penjagaan Berkualiti",
  "hp.catAll": "Semua",
  "hp.clear": "Kosongkan semua penapis",
  "hp.clearShort": "Kosongkan Semua",
  "hp.depts": "jabatan",
  "hp.depts2": "Jabatan",
  "hp.doctorsShort": "Doktor",
  "hp.emergency": "Kecemasan",
  "hp.emergencyAvail": "Kecemasan tersedia",
  "hp.facilities": "Kemudahan",
  "hp.fewer": "Kurang Perkhidmatan",
  "hp.filterShort": "Penapis",
  "hp.filters": "Tapis Hospital",
  "hp.found": "ditemui",
  "hp.help": "Perlukan Bantuan?",
  "hp.helpSub": "Pasukan sokongan kami sedia membantu anda.",
  "hp.helpSub2": "Pasukan Sokongan Kami Sedia Membantu!",
  "hp.heroA": "Cari Hospital Terbaik",
  "hp.heroB": "Berhampiran Anda",
  "hp.heroHosp": "Hospital",
  "hp.heroNear": "Berhampiran Anda",
  "hp.heroSub2": "Penjagaan Kesihatan Bertaraf Dunia di Hujung Jari Anda",
  "hp.heroSubM": "Kemudahan Penjagaan Kesihatan Dipercayai untuk Esok yang Lebih Sihat",
  "hp.hospital": "Hospital",
  "hp.hospitals": "Hospital",
  "hp.learn": "Cari Doktor",
  "hp.location": "Lokasi",
  "hp.more": "Lagi Perkhidmatan",
  "hp.next": "Seterusnya",
  "hp.noReviews": "Tiada ulasan lagi",
  "hp.none": "Tiada hospital ditemui. Cuba penapis lain.",
  "hp.of": "daripada",
  "hp.open247": "Buka 24/7",
  "hp.ph": "Cari hospital mengikut nama atau kawasan…",
  "hp.phM2": "Cari nama hospital...",
  "hp.prev": "Sebelum",
  "hp.promoA": "Rujuk Doktor Dalam Talian",
  "hp.promoB": "Perundingan video dengan doktor terbaik dari mana-mana sahaja",
  "hp.promoS": "Perundingan video dengan doktor yang disahkan",
  "hp.promoT": "Rujuk Doktor Dalam Talian",
  "hp.rating": "Penilaian",
  "hp.review": "Ulasan",
  "hp.reviews": "ulasan",
  "hp.save": "Simpan hospital",
  "hp.search": "Cari Hospital",
  "hp.services": "Perkhidmatan",
  "hp.showing": "Menunjukkan",
  "hp.sort": "Susun mengikut",
  "hp.sortBy": "Susun mengikut",
  "hp.sortDoctors": "Paling ramai doktor",
  "hp.sortName": "Nama A–Z",
  "hp.sortPopular": "Paling Popular",
  "hp.sortRating": "Penilaian Tertinggi",
  "hp.stars": "Bintang",
  "hp.support": "Sokongan",
  "hp.topRated": "Penilaian Tertinggi",
  "hp.type": "Jenis Hospital",
  "hp.unsave": "Alih keluar daripada hospital disimpan",
  "hp.verifiedShort": "Disahkan",
  "hp.view": "Lihat Butiran",
  "hp.voice": "Cari dengan suara",
  "hp.why": "Mengapa Pilih Tshastho?",
  "hp.why1": "Hospital yang disahkan & diluluskan",
  "hp.why2": "Cawangan, jabatan & doktor bersama",
  "hp.why3": "Tempah doktor pilihan anda",
  "hp.why4": "Selamat & peribadi",
  "nav.dashboard": "Papan Pemuka",
  "nav.signup": "Daftar",
  "w.All BD": "Seluruh Bangladesh",
  "w.All Bangladesh": "Seluruh Bangladesh",
  "w.Blood Bank": "Bank Darah",
  "w.Book Appointment": "Tempah Janji Temu",
  "w.Diagnostics": "Diagnostik",
  "w.Equipment": "Peralatan",
  "w.Explore Services": "Terokai Perkhidmatan",
  "w.Home Care": "Penjagaan Rumah",
  "w.Hospitals": "Hospital",
  "w.Packages": "Pakej",
  "w.Pharmacies": "Farmasi",
  "w.Search doctor": "Cari doktor...",
  "w.Telemedicine": "Teleperubatan",
  "w.Vaccination": "Vaksinasi",
  "w.Your Complete": "Platform Lengkap Anda",
  "dd.slogan1": "Kesihatan Anda",
  "dd.slogan2": "Keutamaan Kami",
  "dg.all": "Semua Pusat",
  "dg.allBd": "Seluruh Bangladesh",
  "dg.allCats": "Semua Kategori Ujian",
  "dg.allDist": "Semua Daerah",
  "dg.anyRating": "Sebarang penilaian",
  "dg.apply": "Gunakan Penapis",
  "dg.b1a": "Liputan Seluruh Negara",
  "dg.b2a": "Pusat Disahkan",
  "dg.b2b": "ujian tersedia dalam talian",
  "dg.b3a": "Tempahan Pantas & Mudah",
  "dg.b3b": "Ujian, tarikh dan masa dalam beberapa minit",
  "dg.badge": "Rangkaian Penjagaan Kesihatan Dipercayai di Bangladesh",
  "dg.bookTest": "Tempah Ujian",
  "dg.cat": "Kategori Ujian",
  "dg.centers": "pusat",
  "dg.cities": "bandar",
  "dg.city": "bandar",
  "dg.clear": "Kosongkan Semua",
  "dg.closed": "Ditutup",
  "dg.contact": "Hubungi Kami",
  "dg.covered": "diliputi",
  "dg.fast": "Laporan terpantas",
  "dg.filter": "Tapis Hasil",
  "dg.from": "Ujian bermula dari",
  "dg.geoDenied": "Kebenaran lokasi diperlukan untuk Berdekatan Saya",
  "dg.h1a": "Cari yang Terbaik",
  "dg.h1b": "Pusat Diagnostik",
  "dg.h24": "Perkhidmatan 24/7",
  "dg.help": "Perlukan Bantuan?",
  "dg.helpSub": "Pasukan sokongan kami sedia membantu anda",
  "dg.home": "Pengumpulan di Rumah",
  "dg.homeColl": "Pengumpulan di rumah",
  "dg.intl": "Antarabangsa",
  "dg.learn": "Ketahui Lebih Lanjut",
  "dg.loc": "Lokasi",
  "dg.near": "Berdekatan Saya",
  "dg.noGeo": "Pelayar ini tidak boleh berkongsi lokasi",
  "dg.none": "Tiada pusat diagnostik dijumpai",
  "dg.noneSub": "Cuba carian lain atau kosongkan penapis.",
  "dg.of": "daripada",
  "dg.openNow": "Dibuka Sekarang",
  "dg.ph": "Cari pusat diagnostik, ujian atau lokasi...",
  "dg.price": "Julat Harga",
  "dg.priceHint": "Pusat yang ujiannya bermula dalam julat ini",
  "dg.priceMax": "Harga maksimum",
  "dg.priceMin": "Harga minimum",
  "dg.r1": "Pusat Diagnostik Dipercayai & Disahkan",
  "dg.r1b": "Hanya pusat yang diluluskan oleh Tshastho disenaraikan.",
  "dg.rating": "Penilaian",
  "dg.sName": "Nama (A–Z)",
  "dg.sNear": "Terdekat Dahulu",
  "dg.sPop": "Paling Popular",
  "dg.sPrice": "Harga Terendah",
  "dg.sRate": "Penilaian Tertinggi",
  "dg.sTests": "Paling Banyak Ujian",
  "dg.search": "Cari",
  "dg.showing": "Menunjukkan",
  "dg.sort": "Susun Mengikut:",
  "dg.sub": "Tempah ujian dalam talian. Dapatkan laporan secara digital.",
  "dg.svc": "Perkhidmatan",
  "dg.t1a": "100% Disahkan",
  "dg.t1b": "Pusat",
  "dg.t2a": "Tempahan Dalam Talian",
  "dg.t2b": "Pilih ujian, tarikh, masa",
  "dg.t3a": "Laporan Digital",
  "dg.t3b": "Portal Pesakit",
  "dg.tag1": "Diagnostik Lebih Baik.",
  "dg.tag2": "Bangladesh yang Lebih Sihat.",
  "dg.testsShort": "ujian",
  "dg.top": "Penilaian Tertinggi",
  "dg.verified": "Disahkan",
  "dg.viewMap": "Lihat di Peta",
  "dg.w1": "Pusat disahkan & diluluskan",
  "dg.w2": "Harga ujian telus",
  "dg.w3": "Tempah dalam talian, pilih masa anda",
  "dg.w4": "Laporan dalam portal pesakit anda",
  "dg.w5": "Pengumpulan sampel di rumah",
  "dg.why": "Mengapa Pilih Tshastho?",
  "w.More Services": "Perkhidmatan Lain",
  "w.Everything You Need": "Semua yang Anda Perlukan",
  "w.Learn More": "Ketahui Lebih Lanjut",
  "w.Healthcare": "Penjagaan Kesihatan",
  "w.Platform": "Bersepadu",
  "w.Book appointments": "Tempah janji temu",
  "w.Find and book": "Cari dan tempah",
  "w.Order medicine": "Pesan ubat",
  "w.Find donors": "Cari penderma"
 }
};
export const KEY6: Record<string, Record<string, string>> = Object.fromEntries(
  ['hi','ar','ur','ms'].map((l) => [l, { ...(KEY6_BASE[l] || {}), ...(KEY6_MORE[l] || {}) }])
);
