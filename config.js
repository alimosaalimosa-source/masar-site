/* =====================================================================
   إعدادات موقع مسار — الملف الوحيد اللي محتاج تعدله يدوياً
   - بعد المرحلة 4: الأسعار هتتقري تلقائياً من ورقة Pricing في Google Sheet
     (عن طريق API_URL)، والقيم هنا هتبقى احتياطية فقط.
   - أي سعر قيمته null = "غير معتمد" ويظهر للعميل كبند يتحدد بعد المعاينة.
   - لا تضع هنا أي كلمة سر أو مفتاح API.
   ===================================================================== */
window.MASAR_CONFIG = {
  // رابط Google Apps Script Web App (يتملأ في المرحلة 4). فاضي = وضع تجريبي.
  API_URL: "https://script.google.com/macros/s/AKfycby1OWZ_kglOb735A5u4CTf84qKYWU25-mrZC-Hn5X1xvJdRBt4VAOtQyfC7PhkheR7T/exec",

  // رقم WhatsApp بصيغة دولية بدون + أو مسافات، مثال: 2010XXXXXXXX
  WHATSAPP_NUMBER: "201065381919",
  PHONE_DISPLAY: "01065381919",

  // true = إظهار البنود غير المعتمدة بلون مميز للمراجعة. يتقفل قبل الإطلاق.
  REVIEW_MODE: true,

  SERVICE_AREA: "قنا الجديدة ومدينة قنا",

  // شروط الضمان والصيانة — فاضية لحد اعتمادها
  WARRANTY: {
    materials: "",     // مثال: "سنتين على الخامات ضد عيوب الصناعة"
    workmanship: "",   // مثال: "سنة على المصنعية"
    maintenance: "",   // مثال: "زيارة صيانة مجانية خلال أول 6 شهور"
    responseTime: ""   // مثال: "خلال 48 ساعة عمل"
  },

  PRICING: {
    currency: "ج.م",
    base: {
      price: 39000,               // السعر المستهدف المعتمد (تقديري حتى اكتمال دراسة التكلفة)
      label: "باقة التأسيس المتكاملة",
      includes: { maxArea: 150, maxBaths: 2, maxKitchens: 1, maxPoints: 17 }
    },
    // عرض لفترة محددة: يطبق فقط لو active=true والتاريخ داخل الفترة
    promo: { active: false, price: null, from: "", to: "", label: "" },
    discountPercent: 0,           // خصم عام %
    extras: {
      perExtraBath:    { label: "حمام إضافي", price: null },
      perExtraKitchen: { label: "مطبخ إضافي", price: null },
      perExtraPoint:   { label: "نقطة مياه إضافية", price: null },
      perExtraSqm:     { label: "م² إضافي فوق المساحة القياسية", price: null }
    },
    materialLevels: [
      { id: "standard", label: "قياسي", add: 0 },
      { id: "premium",  label: "متميز (ماركات أعلى)", add: null }
    ],
    addons: [
      { id: "angle_valves", label: "محابس زاوية لكل الأجهزة", price: null },
      { id: "heater_conn",  label: "توصيل السخان", price: null },
      { id: "fixtures_inst", label: "تركيب الأدوات الصحية بعد التشطيب", price: null },
      { id: "chasing",      label: "فتح مجاري المواسير في الحوائط والأرضيات", price: null },
      { id: "filter",       label: "تركيب فلتر مياه رئيسي", price: null }
    ]
  }
};
