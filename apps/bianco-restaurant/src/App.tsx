import { type FormEvent, type KeyboardEvent, type ReactNode, lazy, Suspense, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useScroll } from 'framer-motion';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Instagram,
  MessageCircle,
  Menu,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { allergens, itemAllergens, type Allergen } from '@/lib/allergens';
import { trackEvent } from '@/lib/analytics';
import { isMenuCutoutImage, resolveMenuImage } from '@/lib/menu-images';
import { formatDay, formatTime, whatsappMessage, whatsappNumber } from '@/lib/whatsapp';
import {
  getGetCartQueryKey,
  getGetMenuQueryKey,
  getGetOffersQueryKey,
  type CartLine,
  type CartResponse,
  type MenuCategory,
  type MenuItem,
  type Offer,
  useCreateOrderPaymentIntent,
  useGetCart,
  useGetMenu,
  useGetOffers,
  usePutCart,
  useVerifyOrderPayment,
} from '@workspace/api-client-react';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const AdminPage = lazy(() => import('@/pages/admin'));

const queryClient = new QueryClient();
const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
  : null;

const listingUrl = 'https://maps.app.goo.gl/X1aurWpXUuXSdWzP8';
const heroImage = `${import.meta.env.BASE_URL}bianco-hero-user.jpeg`;
const loadingHandImage = `${import.meta.env.BASE_URL}bianco-sabar-hand.png`;
const phoneNumber = '+966 55 994 9069';
const menuPath = '#order';
const phonePattern = '[+0-9٠-٩ \\(\\)\\-]{8,20}';
// Open 12 PM to 2 AM.
const isOpenAt = (time: string) => time >= '12:00' || time <= '02:00';

type Locale = 'en' | 'ar';
type Translate = (key: string) => string;

const ui: Record<Locale, Record<string, string>> = {
  en: {
    madinah: 'Madinah', menu: 'Menu', maps: 'Maps',
    reserve: 'Reserve a table', callForTable: 'Reserve a table', bag: 'Your bag', closeMenu: 'Close menu', openMenu: 'Open menu',
    openCart: 'Open cart with {count} items', location: 'Al Qiblatayn, Madinah', terrace: 'Terrace & dining room',
    dailyHours: 'Daily 12 PM — 2 AM',
    heroFooterLeft: 'Italian dining · Madinah', heroFooterCenter: 'Open daily', heroFooterRight: '12 PM — 2 AM',
    heroDescription: 'to our Classic Italian Menu, where authenticity and traditional flavors come together to offer you a pleasant and memorable dining experience.',
       viewMenu: 'View the menu', reservationsPhone: 'Reservations by phone', addOrder: 'Add to order',
    menuGalleryTitle: 'Made to be seen.', menuGalleryText: 'A few plates from our Italian kitchen. Keep scrolling — there is more to come.', pauseGallery: 'Pause gallery', playGallery: 'Play gallery',
    allCategories: 'All', yourCart: 'Your Cart',
    cartEyebrow: 'Your table, to go', cartTitle: 'Your order', closeCart: 'Close cart',
    emptyTitle: 'Nothing on the table yet.', emptyText: 'Add a signature, a little something to share, and we will get it moving.',
    browseMenu: 'Browse the menu', itemsDelivery: 'items · for pickup or delivery', estimatedSubtotal: 'Estimated subtotal',
    whatsappOrder: 'Order via WhatsApp', preferCall: 'Prefer to call?', kitchen: 'From the Bianco kitchen',
    closeDetails: 'Close product details', reservationText: 'Call with your party size and preferred time to check availability and confirm your reservation with our team.',
    call: 'Call', openDaily: 'Open daily · 12 PM — 2 AM',
    chooseYour: 'Made for', damage: 'long evenings.', menuIntro: 'Find your dish and add it to your order, for pickup or delivery. Prices are in Saudi riyals.',
    menuTitle: 'The menu', menuSections: 'Menu sections', calories: 'kcal',
    phoneHint: 'Enter a valid mobile number', openHoursOnly: 'We are open from 12 PM to 2 AM. Please choose a time in those hours.',
    offers: 'Offers', offersTitle: 'Offers at Bianco.', offersSoonTitle: 'Offers will come soon.', offersSoonText: 'We are preparing something good for your table. New offers will appear here and on our Instagram.', offersFollow: 'Follow on Instagram',
    offer: 'Offer', offerPrice: 'Price', offerUntil: 'Until', offerCta: 'Get this offer', offerMessage: "Hello Bianco, I'd like this offer.", offerClosing: 'Please tell me how to get it. Thank you.',
    contains: 'Contains', allergenAsk: 'Ask our team about allergens', allergenTitle: 'Food allergies?', allergenText: 'These are the foods people are most often allergic to. Our kitchen is still checking the details shown on each dish, so please ask our team before you order.',
    emptyNow: 'Empty for now.', emptySummary: 'Add a plate and we’ll keep your order here while you browse.',
    more: 'more', subtotal: 'Subtotal', reviewCheckout: 'Review & checkout', secureWhatsapp: 'Checkout securely via WhatsApp',
    prices: 'Prices in Saudi Riyal · pickup or delivery', fullBag: 'Open full bag',
    tourTitle: 'Step inside Bianco.', tourHint: 'Scroll to walk through the restaurant.',
    tourEntrance: 'The entrance', tourEntranceText: 'Olive trees on either side and our name above the door.',
    tourHall: 'The hall', tourHallText: 'Tall white columns, a wall of glass and lamps that hang like petals.',
    tourTable: 'Your table', tourTableText: 'Dark marble, deep chairs and a view of the terrace.',
    tourFood: 'The food', tourFoodText: 'Pizza, pasta and salads, set in the middle for everyone.',
    tourCelebration: 'Your celebration', tourCelebrationText: 'Graduations, birthdays and big family nights. Tell us the occasion when you book.',
    trayOpen: 'Open tray', trayClose: 'Close tray', checkout: 'Checkout', selected: 'selected', tableOpen: 'Your table is open', addToTable: 'Add a plate and your table will hold it here.',
    orderLoud: 'Order loud.', eatWell: 'Eat well.',
    whatsappKitchen: 'WhatsApp the kitchen', followRoom: 'Follow the room', footerHours: '12 PM — 2 AM · Every day',
    reservationHeading: 'A table, set for you.',
    reservationIntro: 'Choose your day, time and party size. Your request opens in WhatsApp ready to send, and our team confirms your table.',
    reservationFormTitle: 'Book your table online', reservationSend: 'Send booking on WhatsApp', reservationMessage: "Hello Bianco, I'd like to book a table.", reservationClosing: 'Please confirm my booking. Thank you.',
    reservationName: 'Full name', reservationMobile: 'Mobile number',
    reservationDate: 'Reservation date', reservationTime: 'Preferred time', reservationGuests: 'Guests',
    reservationTables: 'Tables', reservationOccasion: 'Occasion', reservationNotes: 'Notes for our team',
    reservationChoose: 'Choose an occasion', occasionDinner: 'Dinner', occasionBirthday: 'Birthday celebration', occasionGathering: 'Large gathering',
    occasionAnniversary: 'Anniversary', occasionBusiness: 'Business dinner', occasionOther: 'Something else',
    reservationNotesHint: 'Dietary requests, a little detail about the occasion…',
    reservationCallTitle: 'Prefer to call?',
    reservationCallText: 'Our team can check your preferred time with you.',
    reservationPhoneCta: 'Call Bianco', reservationFormNote: 'Your table is booked once our team confirms it.',
    reservationOneTable: '1 table', reservationManyTables: 'tables',
    reservationPartyHint: 'Up to 4 guests per table · maximum 10 tables (40 guests).',
    reservationOccasionRequired: 'Required for parties of 5 or more.',
    heroAlt: "Bianco's restaurant and dining terrace in Madinah",
    pickupMessage: "Hello Bianco, I'd like to order:", estimatedTotal: 'Estimated total',
    emptyOrderMessage: 'Hello Bianco, I would like to place an order.', currency: 'SAR',
     remove: 'Remove', decrease: 'Decrease', increase: 'Increase', featured: 'Featured', loadingMenu: 'Loading menu', menuError: 'The menu is taking a moment.', menuErrorText: 'Please try again. The kitchen catalog could not be reached.', retry: 'Try again', menuEmpty: 'The menu is quiet.', menuEmptyText: 'There are no available dishes at the moment.', cartUpdateError: 'We could not update your basket. Please try again.', cartError: 'Your basket could not be loaded. Please try again.',
  },
  ar: {
    madinah: 'المدينة المنورة', menu: 'القائمة', maps: 'الخرائط',
    reserve: 'احجز طاولة', callForTable: 'احجز طاولة', bag: 'طلبك', closeMenu: 'إغلاق القائمة', openMenu: 'فتح القائمة',
    openCart: 'فتح السلة وبها {count} عناصر', location: 'القبلتين، المدينة المنورة', terrace: 'التراس وصالة الطعام',
    dailyHours: 'يومياً 12 ظهراً — 2 صباحاً',
    heroFooterLeft: 'تجربة إيطالية · المدينة', heroFooterCenter: 'مفتوح يومياً', heroFooterRight: '12 ظهراً — 2 صباحاً',
    heroDescription: 'إلى قائمتنا الإيطالية الكلاسيكية، حيث تجتمع الأصالة والنكهات التقليدية لتمنحكم تجربة طعام ممتعة لا تُنسى.',
       viewMenu: 'شاهد القائمة', reservationsPhone: 'الحجز عبر الهاتف', addOrder: 'أضف إلى الطلب',
    menuGalleryTitle: 'أطباق تستحق أن تُرى.', menuGalleryText: 'مختارات من مطبخنا الإيطالي. واصل التمرير — هناك المزيد.', pauseGallery: 'إيقاف معرض الأطباق', playGallery: 'تشغيل معرض الأطباق',
    allCategories: 'الكل', yourCart: 'سلتك',
    cartEyebrow: 'مائدتك، أينما كنت', cartTitle: 'طلبك', closeCart: 'إغلاق السلة',
    emptyTitle: 'مائدتك فارغة حتى الآن.', emptyText: 'أضف طبقاً مميزاً أو شيئاً للمشاركة وسنتولى الباقي.',
    browseMenu: 'تصفح القائمة', itemsDelivery: 'عناصر · للاستلام أو التوصيل', estimatedSubtotal: 'المجموع التقديري',
    whatsappOrder: 'اطلب عبر واتساب', preferCall: 'تفضل الاتصال؟', kitchen: 'من مطبخ بيانكو',
    closeDetails: 'إغلاق تفاصيل الطبق', reservationText: 'اتصل بنا مع عدد الضيوف والوقت المفضل للتحقق من التوفر وتأكيد حجزك مع فريقنا.',
    call: 'اتصل', openDaily: 'مفتوح يومياً · 12 ظهراً — 2 صباحاً',
    chooseYour: 'نكهاتٌ تُحكى', damage: 'على مهل.', menuIntro: 'اختر طبقك وأضفه إلى طلبك، للاستلام أو التوصيل. الأسعار بالريال السعودي.',
    menuTitle: 'قائمة الطعام', menuSections: 'أقسام القائمة', calories: 'سعرة',
    phoneHint: 'أدخل رقم جوال صحيحاً', openHoursOnly: 'نستقبلكم من 12 ظهراً حتى 2 صباحاً. اختر وقتاً ضمن هذه الساعات.',
    offers: 'العروض', offersTitle: 'عروض بيانكو.', offersSoonTitle: 'العروض قادمة قريباً.', offersSoonText: 'نحضّر لمائدتك شيئاً مميزاً. ستجد العروض الجديدة هنا وعلى حسابنا في إنستغرام.', offersFollow: 'تابعنا على إنستغرام',
    offer: 'العرض', offerPrice: 'السعر', offerUntil: 'حتى', offerCta: 'احصل على العرض', offerMessage: 'مرحباً بيانكو، أرغب في هذا العرض.', offerClosing: 'أرجو إخباري بكيفية الحصول عليه. شكراً لكم.',
    contains: 'يحتوي على', allergenAsk: 'اسأل فريقنا عن مسببات الحساسية', allergenTitle: 'هل لديك حساسية طعام؟', allergenText: 'هذه أكثر الأطعمة المسببة للحساسية شيوعاً. ما زال مطبخنا يراجع التفاصيل المعروضة على كل طبق، لذا يرجى سؤال فريقنا قبل الطلب.',
    emptyNow: 'فارغة الآن.', emptySummary: 'أضف طبقاً وسنحتفظ بطلبك هنا أثناء التصفح.',
    more: 'إضافية', subtotal: 'المجموع', reviewCheckout: 'راجع وأكمل الطلب', secureWhatsapp: 'إتمام الطلب بأمان عبر واتساب',
    prices: 'الأسعار بالريال السعودي · استلام أو توصيل', fullBag: 'افتح السلة كاملة',
    tourTitle: 'تفضّل إلى بيانكو.', tourHint: 'مرّر للأسفل لتتجول في المطعم.',
    tourEntrance: 'المدخل', tourEntranceText: 'أشجار الزيتون على الجانبين واسمنا فوق الباب.',
    tourHall: 'الصالة', tourHallText: 'أعمدة بيضاء عالية وواجهة زجاجية ومصابيح معلّقة كالبتلات.',
    tourTable: 'طاولتك', tourTableText: 'رخام داكن ومقاعد مريحة وإطلالة على التراس.',
    tourFood: 'الأطباق', tourFoodText: 'بيتزا وباستا وسلطات في وسط الطاولة للجميع.',
    tourCelebration: 'مناسبتك', tourCelebrationText: 'التخرج وأعياد الميلاد والليالي العائلية. أخبرنا بالمناسبة عند الحجز.',
    trayOpen: 'افتح مائدتك', trayClose: 'أغلق مائدتك', checkout: 'إتمام الطلب', selected: 'مختارة', tableOpen: 'مائدتك مفتوحة', addToTable: 'أضف طبقاً وسنحتفظ به هنا أثناء التصفح.',
    orderLoud: 'اطلب بشغف.', eatWell: 'وكل جيداً.',
    whatsappKitchen: 'راسل المطبخ عبر واتساب', followRoom: 'تابع أجواءنا', footerHours: '12 ظهراً — 2 صباحاً · يومياً',
    reservationHeading: 'مائدة، أعددناها لك.',
    reservationIntro: 'اختر اليوم والوقت وعدد الضيوف. يفتح طلبك في واتساب جاهزاً للإرسال، ويؤكد فريقنا طاولتك.',
    reservationFormTitle: 'احجز طاولتك أونلاين', reservationSend: 'أرسل الحجز عبر واتساب', reservationMessage: 'مرحباً بيانكو، أود حجز طاولة.', reservationClosing: 'أرجو تأكيد الحجز. شكراً لكم.',
    reservationName: 'الاسم الكامل', reservationMobile: 'رقم الجوال',
    reservationDate: 'تاريخ الحجز', reservationTime: 'الوقت المفضل', reservationGuests: 'عدد الضيوف',
    reservationTables: 'عدد الطاولات', reservationOccasion: 'المناسبة', reservationNotes: 'ملاحظات لفريقنا',
    reservationChoose: 'اختر المناسبة', occasionDinner: 'عشاء', occasionBirthday: 'احتفال بعيد ميلاد', occasionGathering: 'تجمع كبير',
    occasionAnniversary: 'ذكرى سنوية', occasionBusiness: 'عشاء عمل', occasionOther: 'مناسبة أخرى',
    reservationNotesHint: 'طلبات غذائية أو تفاصيل بسيطة عن المناسبة…',
    reservationCallTitle: 'تفضل الاتصال؟',
    reservationCallText: 'يمكن لفريقنا التحقق معك من الوقت المناسب.',
    reservationPhoneCta: 'اتصل ببيانكو', reservationFormNote: 'يتم الحجز بعد تأكيد فريقنا.',
    reservationOneTable: 'طاولة واحدة', reservationManyTables: 'طاولات',
    reservationPartyHint: 'حتى 4 ضيوف لكل طاولة · 10 طاولات كحد أقصى (40 ضيفاً).',
    reservationOccasionRequired: 'مطلوب للمجموعات التي تضم 5 ضيوف أو أكثر.',
    heroAlt: 'مطعم بيانكو وتراس الطعام في المدينة المنورة',
    pickupMessage: 'مرحباً بيانكو، أود طلب:', estimatedTotal: 'المجموع التقديري',
    emptyOrderMessage: 'مرحباً بيانكو، أود تقديم طلب.', currency: 'ر.س',
     remove: 'حذف', decrease: 'تقليل', increase: 'زيادة', featured: 'مميز', loadingMenu: 'جارٍ تحميل القائمة', menuError: 'القائمة تحتاج لحظة.', menuErrorText: 'تعذر الوصول إلى قائمة المطبخ. حاول مرة أخرى.', retry: 'حاول مرة أخرى', menuEmpty: 'القائمة هادئة الآن.', menuEmptyText: 'لا توجد أطباق متاحة في الوقت الحالي.', cartUpdateError: 'تعذر تحديث طلبك. حاول مرة أخرى.', cartError: 'تعذر تحميل طلبك. حاول مرة أخرى.',
  },
};

function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en', { useGrouping: false }).format(value);
}

function formatPrice(value: number, locale: Locale) {
  return locale === 'ar' ? `${new Intl.NumberFormat('ar-SA').format(value)} ر.س` : `${value} SAR`;
}

function menuImage(path: string | null) {
  return resolveMenuImage(path);
}

function itemName(item: MenuItem, locale: Locale) {
  return locale === 'ar' ? item.nameAr : item.nameEn;
}

function itemDescription(item: MenuItem, locale: Locale) {
  return locale === 'ar' ? item.descriptionAr : item.descriptionEn;
}

function orderedCategories(categories: MenuCategory[]) {
  return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

function orderedItems(category: MenuCategory) {
  return category.items.filter((item) => item.available).sort((a, b) => a.sortOrder - b.sortOrder);
}

function ApiMenuHighlights({
  categories,
  locale,
  t,
  onSelect,
}: {
  categories: MenuCategory[];
  locale: Locale;
  t: Translate;
  onSelect: (item: MenuItem) => void;
}) {
  const items = orderedCategories(categories).flatMap((category) => orderedItems(category).filter((item) => item.featured).map((item) => ({ item, category }))).slice(0, 6);
  const repeatedItems = [...items, ...items];
  const [isPaused, setIsPaused] = useState(false);
  if (!items.length) return null;
  return (
    <section id="menu-highlights" aria-labelledby="menu-highlights-heading" className="overflow-hidden border-y border-[#f5eee2]/15 bg-[#530f0c]">
      <div className="mx-auto max-w-[1440px] px-5 py-14 md:px-10 md:py-16">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 id="menu-highlights-heading" className="max-w-[560px] font-display text-5xl leading-[.84] tracking-[-.05em] text-[#fff2df] md:text-7xl">{t('menuGalleryTitle')}</h2>
          </div>
          <div className="flex max-w-[420px] items-center justify-between gap-4 md:justify-end">
            <p className="min-w-0 max-w-[330px] text-sm leading-relaxed text-[#f4c6ae]">{t('menuGalleryText')}</p>
            <button type="button" onClick={() => setIsPaused((paused) => !paused)} aria-controls="menu-highlights-track" aria-label={isPaused ? t('playGallery') : t('pauseGallery')} className="focus-ring shrink-0 border border-[#e8bd82]/50 px-3 py-2 font-mono-ui text-[13px] uppercase tracking-[.16em] text-[#e8bd82] transition hover:bg-[#e8bd82] hover:text-[#351e19]">
              {isPaused ? t('playGallery') : t('pauseGallery')}
            </button>
          </div>
        </div>
      </div>
      <div role="group" className="menu-highlights-window border-y border-[#f5eee2]/15 py-5" aria-label={t('menuGalleryTitle')}>
        <div id="menu-highlights-track" className={`menu-highlights-track flex w-max gap-4 px-5 ${isPaused ? 'is-paused' : ''}`}>
          {repeatedItems.map(({ item, category }, index) => {
            const isDuplicate = index >= items.length;
            const image = menuImage(item.imagePath);
            return (
              <button type="button" key={`${item.id}-${index}`} onClick={() => onSelect(item)} aria-hidden={isDuplicate} tabIndex={isDuplicate ? -1 : undefined} data-testid={`button-featured-${item.id}${isDuplicate ? '-duplicate' : ''}`} className="menu-highlight-card group flex w-[250px] shrink-0 flex-col border border-[#6c3b2d]/20 bg-[#f6ead8] text-start text-[#3a211b] md:w-[300px]">
                <span className="block aspect-[5/4] w-full overflow-hidden">
                  {image && <img src={image} alt="" loading="lazy" className={`h-full w-full transition duration-700 group-hover:scale-105 ${isMenuCutoutImage(image) ? 'object-contain p-5' : 'object-cover'}`} />}
                </span>
                <span className="flex flex-1 flex-col border-t border-[#6c3b2d]/20 p-5">
                  <span className="text-[13px] text-[#8c4028]">{locale === 'ar' ? category.titleAr : category.titleEn}</span>
                  <span className="mt-1 block font-display text-[1.75rem] leading-[1.05]">{itemName(item, locale)}</span>
                  <span className="mt-auto block pt-3 text-[1.25rem] font-bold text-[#8c4028]">{formatPrice(item.price, locale)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const hatching = Array.from({ length: 28 }, (_, i) => `M${i * 1.75 - 24} 24L${i * 1.75} 0`).join('');

function AllergenIcon({ name, className }: { name: Allergen; className: string }) {
  const id = useId();
  const { path, shade } = allergens[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24" stroke="none">
        <path d={shade} fill="#fff" />
        <path d={shade} fill="#000" transform="translate(-3.2 -1.6)" />
      </mask>
      <path d={hatching} strokeWidth={0.6} mask={`url(#${id})`} />
      <path d={path} />
    </svg>
  );
}

function AllergenIcons({ list, locale, large = false, inline = false }: { list: Allergen[]; locale: Locale; large?: boolean; inline?: boolean }) {
  return (
    <ul className={large ? 'grid grid-cols-5 gap-x-1 gap-y-5 md:grid-cols-10 lg:flex lg:gap-x-6' : inline ? 'flex flex-wrap gap-x-4 gap-y-1.5' : 'flex flex-wrap gap-x-3.5 gap-y-2.5'}>
      {list.map((key) => (
        <li key={key} className={`flex items-center gap-1.5 leading-tight ${large ? 'flex-col text-center text-[12px] md:text-sm' : inline ? 'text-sm' : 'flex-col text-center text-[12px] font-medium'}`}>
          <AllergenIcon name={key} className={large ? 'h-10 w-10' : inline ? 'h-6 w-6' : 'h-7 w-7'} />
          {allergens[key][locale]}
        </li>
      ))}
    </ul>
  );
}

function ItemAllergens({ itemId, locale, t, inline = false }: { itemId: string; locale: Locale; t: Translate; inline?: boolean }) {
  const list = itemAllergens[itemId];
  if (list && !list.length) return null;
  return (
    <div data-testid={`allergens-${itemId}`} className={inline ? 'mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm' : 'mt-3 text-[13px]'}>
      {list ? <><span className={inline ? '' : 'mb-2 block'}>{t('contains')}</span><AllergenIcons list={list} locale={locale} inline={inline} /></> : <span>{t('allergenAsk')}</span>}
    </div>
  );
}

function ApiMenuItem({ item, locale, t, onAdd, onDetails }: { item: MenuItem; locale: Locale; t: Translate; onAdd: (item: MenuItem) => void; onDetails: (item: MenuItem) => void }) {
  const image = menuImage(item.imagePath);
  return (
    <article data-testid={`card-menu-item-${item.id}`} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b border-line py-6 sm:grid-cols-[136px_minmax(0,1fr)] sm:gap-6">
      <button type="button" onClick={() => onDetails(item)} data-testid={`button-menu-details-${item.id}`} aria-label={itemName(item, locale)} className="focus-ring aspect-square self-start overflow-hidden">
        {image ? <img src={image} alt="" loading="lazy" className={`h-full w-full ${isMenuCutoutImage(image) ? 'object-contain' : 'object-cover'}`} /> : <span className="block h-full w-full bg-line" />}
      </button>
      <div className="flex flex-col">
        <div className="flex items-baseline justify-between gap-4">
          <h4 className="min-w-0 font-display text-[1.4rem] leading-[1.15] text-ink sm:text-2xl"><button type="button" onClick={() => onDetails(item)} data-testid={`button-menu-copy-${item.id}`} className="focus-ring text-start decoration-1 underline-offset-4 hover:underline">{itemName(item, locale)}</button></h4>
          <span className="shrink-0 whitespace-nowrap text-lg font-semibold tabular-nums text-copper sm:text-xl">{formatPrice(item.price, locale)}</span>
        </div>
        {itemDescription(item, locale) && <p className="mt-1.5 max-w-[60ch] text-[15px] leading-relaxed text-soft">{itemDescription(item, locale)}</p>}
        {item.calories !== null && <p className="mt-1 text-sm tabular-nums text-soft">{formatNumber(item.calories, locale)} {t('calories')}</p>}
        <div className="text-soft"><ItemAllergens itemId={item.id} locale={locale} t={t} inline /></div>
        <div className="mt-auto pt-4">
          <button type="button" onClick={() => onAdd(item)} data-testid={`button-menu-add-${item.id}`} aria-label={`${t('addOrder')}: ${itemName(item, locale)}`} className="focus-ring inline-flex min-h-11 items-center gap-2 border border-oxblood/40 px-4 text-[15px] font-medium text-oxblood transition-colors hover:border-oxblood hover:bg-oxblood hover:text-paper active:bg-oxblood active:text-paper"><Plus size={16} strokeWidth={1.75} /> {t('addOrder')}</button>
        </div>
      </div>
    </article>
  );
}

function ApiMenuDetailModal({ item, category, onClose, onAdd, locale, t }: { item: MenuItem; category?: MenuCategory; onClose: () => void; onAdd: (item: MenuItem) => void; locale: Locale; t: Translate }) {
  const image = menuImage(item.imagePath);
  const isCutoutPhoto = isMenuCutoutImage(image);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector('button')?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, []);
  const keepFocusInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const buttons = [...event.currentTarget.querySelectorAll('button')];
    const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
  };
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[80] flex items-center justify-center bg-[#080706]/80 p-4 backdrop-blur-sm" data-testid="modal-menu-backdrop">
        <motion.div ref={dialog} role="dialog" aria-modal="true" aria-label={itemName(item, locale)} onKeyDown={keepFocusInside} initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} onClick={(event) => event.stopPropagation()} className="relative grid max-h-[90vh] w-full max-w-[860px] overflow-y-auto border border-white/[.14] bg-[#1a1816] md:grid-cols-[.9fr_1.1fr]" data-testid={`modal-menu-item-${item.id}`}>
          <div className={`relative min-h-[270px] md:min-h-[480px] ${isCutoutPhoto ? 'bg-[#f1e5d2]' : ''}`}>{image ? <img src={image} alt={itemName(item, locale)} className={`absolute inset-0 h-full w-full ${isCutoutPhoto ? 'object-contain p-8' : 'object-cover opacity-80'}`} /> : <div className="menu-image-empty absolute inset-0 p-6"><span className="font-mono-ui text-[13px] uppercase tracking-[.12em] text-[#765044]">Bianco / {locale === 'ar' ? 'من المطبخ' : 'from the kitchen'}</span><span className="mt-10 block max-w-[12rem] font-display text-5xl leading-[.85] text-[#491d17]">{itemName(item, locale)}</span></div>}{!isCutoutPhoto && <div className="absolute inset-0 bg-gradient-to-t from-[#171513] via-transparent to-transparent" />}</div>
          <div className="flex flex-col justify-between p-6 md:p-10"><button type="button" onClick={onClose} aria-label={t('closeDetails')} data-testid="button-close-menu-modal" className="absolute end-4 top-4 z-10 rounded-full border border-white/30 bg-[#1a1816] p-3 text-[#f5eee2] transition hover:border-[#e8c78e] hover:text-[#e8c78e]"><X size={17} /></button><div><p className="font-mono-ui text-[13px] uppercase tracking-[.12em] text-[#e8c78e]">{category ? (locale === 'ar' ? category.titleAr : category.titleEn) : t('kitchen')}</p><h2 className="mt-5 max-w-[380px] font-display text-6xl leading-[.88] tracking-[-.03em] text-[#efe8dc]">{itemName(item, locale)}</h2><p className="mt-7 max-w-[390px] text-base leading-relaxed text-[#b8afa5]">{itemDescription(item, locale)}</p>{item.calories !== null && <p className="mt-4 font-mono-ui text-[13px] uppercase tracking-[.14em] text-[#9c8f84]">{item.calories} kcal</p>}<div className="text-[#efe0ca]"><ItemAllergens itemId={item.id} locale={locale} t={t} /></div></div><div className="mt-12"><p className="text-[1.9rem] font-bold leading-none text-[#e8c78e]">{formatPrice(item.price, locale)}</p><button type="button" onClick={() => { onAdd(item); onClose(); }} data-testid={`button-modal-menu-add-${item.id}`} className="mt-5 flex w-full items-center justify-between bg-[#e8c78e] px-5 py-4 text-[13px] font-semibold uppercase tracking-[.16em] text-[#171513] transition hover:bg-[#f0d7a9]"><span>{t('addOrder')}</span><Plus size={16} /></button></div></div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function MenuNotice({ kind, t, onRetry }: { kind: 'loading' | 'error' | 'empty'; t: Translate; onRetry?: () => void }) {
  if (kind === 'loading') return <div className="grid gap-6 xl:grid-cols-2" role="status" aria-label={t('loadingMenu')}>{[0, 1, 2, 3].map((row) => <div key={row} className="h-36 bg-line" />)}</div>;
  if (kind === 'error') return <div role="alert" data-testid="status-menu-error" className="bg-paper p-8"><p className="font-display text-2xl">{t('menuError')}</p><p className="mt-2 text-soft">{t('menuErrorText')}</p>{onRetry && <button type="button" onClick={onRetry} data-testid="button-menu-retry" className="btn btn-primary mt-5">{t('retry')}</button>}</div>;
  return <div data-testid="status-menu-empty" className="bg-paper p-8"><p className="font-display text-2xl">{t('menuEmpty')}</p><p className="mt-2 text-soft">{t('menuEmptyText')}</p></div>;
}

function ApiBasketTray({ cart, locale, t, trayOpen, onToggle, onUpdate, mutationError, cartError, whatsappUrl }: { cart: CartResponse | undefined; locale: Locale; t: Translate; trayOpen: boolean; onToggle: () => void; onUpdate: (itemId: string, delta: number) => void; mutationError: boolean; cartError: boolean; whatsappUrl: string }) {
  const cartCount = cart?.items.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const subtotal = cart?.subtotal ?? 0;
  return (
    <motion.div initial={{ y: 170, scaleX: 0.72, scaleY: 1.25 }} animate={{ y: 0, scaleX: 1, scaleY: 1 }} exit={{ y: 170, transition: { duration: 0.28, ease: 'easeIn' } }} transition={{ type: 'spring', stiffness: 330, damping: 15, mass: 0.9 }} className="fixed inset-x-3 bottom-3 z-40 origin-bottom lg:inset-x-0 lg:bottom-5 lg:mx-auto lg:w-[min(680px,calc(100vw-80px))]" data-testid="menu-tray">
      {trayOpen && <div className="tray-panel mb-3 max-h-[58vh] overflow-y-auto border border-[#c98b5d]/40 bg-[#2a1714] p-4 text-left shadow-[0_18px_60px_rgba(38,14,10,.32)] sm:p-5" dir={locale === 'ar' ? 'rtl' : 'ltr'} data-testid="tray-panel">
        <div className="mb-2 flex items-center justify-between border-b border-[#edc9aa]/15 pb-3"><div><p className="font-mono-ui text-[13px] uppercase tracking-[.12em] text-[#dba16f]">{t('cartEyebrow')}</p><p className="mt-1 font-display text-2xl text-[#f3dfca]">{t('cartTitle')} <span className="font-mono-ui text-[13px] text-[#a98575]">· {cartCount}</span></p></div><button type="button" aria-label={t('trayClose')} onClick={onToggle} data-testid="button-tray-close" className="focus-ring text-[#dba16f]"><ChevronDown size={17} /></button></div>
        {mutationError && <p role="alert" data-testid="status-cart-mutation-error" className="border border-[#e8bd82]/30 bg-[#491511] px-3 py-2 text-xs text-[#f5d3b5]">{t('cartUpdateError')}</p>}
        {cartError ? <div role="alert" data-testid="status-cart-error" className="py-8 text-center"><ShoppingBag className="mx-auto mb-3 text-[#dba16f]" size={24} /><p className="font-display text-2xl text-[#f3dfca]">{t('cartError')}</p></div> : !cart ? <div className="space-y-3 py-6"><div className="menu-skeleton h-14" /><div className="menu-skeleton h-14" /></div> : cart.items.length ? cart.items.map(({ item, quantity }) => <div key={item.id} className="flex items-center gap-3 border-b border-[#edc9aa]/10 py-3"><div className="h-12 w-12 shrink-0 overflow-hidden bg-[#5b2921]">{menuImage(item.imagePath) ? <img src={menuImage(item.imagePath)!} alt="" className="h-full w-full object-cover opacity-90" /> : <span className="block p-2 font-display text-xs text-[#f3dfca]">{itemName(item, locale)}</span>}</div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><p className="truncate font-display text-xl text-[#f3dfca]">{itemName(item, locale)}</p><span className="whitespace-nowrap text-[1.05rem] font-bold text-[#f0bd8f]">{formatPrice(item.price * quantity, locale)}</span></div><div className="mt-2 flex items-center gap-2"><button type="button" aria-label={`${t('decrease')} ${itemName(item, locale)}`} onClick={() => onUpdate(item.id, -1)} data-testid={`button-tray-decrease-${item.id}`} className="focus-ring border border-[#edc9aa]/25 p-2.5 text-[#dba16f]"><Minus size={14} /></button><span className="w-5 text-center font-mono-ui text-[13px] text-[#f3dfca]" data-testid={`text-tray-quantity-${item.id}`}>{quantity}</span><button type="button" aria-label={`${t('increase')} ${itemName(item, locale)}`} onClick={() => onUpdate(item.id, 1)} data-testid={`button-tray-increase-${item.id}`} className="focus-ring border border-[#edc9aa]/25 p-2.5 text-[#dba16f]"><Plus size={14} /></button></div></div></div>) : <div data-testid="empty-cart" className="py-8 text-center"><ShoppingBag className="mx-auto mb-3 text-[#dba16f]" size={24} /><p className="font-display text-2xl text-[#f3dfca]">{t('emptyNow')}</p><p className="mt-2 text-sm text-[#c39b83]">{t('emptySummary')}</p></div>}
        {cartCount > 0 && <><div className="flex items-center justify-between border-t border-[#edc9aa]/15 pt-4 text-[#f3dfca]"><span className="font-mono-ui text-[13px] uppercase tracking-[.12em] text-[#c39b83]">{t('subtotal')}</span><span className="font-display text-2xl">{formatPrice(subtotal, locale)}</span></div><a href="/order" onClick={() => trackEvent('checkout_started', { method: 'website', item_count: cartCount, subtotal })} className="focus-ring mt-4 flex items-center justify-between bg-[#5d1d18] px-4 py-3 font-mono-ui text-[13px] font-bold uppercase tracking-[.12em] text-[#f8e4cc] transition hover:bg-[#7a2b20]" data-testid="tray-checkout-link"><span>{t('checkout')}</span><ArrowUpRight size={13} /></a></>}
      </div>}
      <div className="flex items-center gap-2 border border-[#dba16f]/70 bg-[#dba16f] p-2 ps-3 text-[#2a1411] shadow-[0_12px_40px_rgba(0,0,0,.3)]" dir={locale === 'ar' ? 'rtl' : 'ltr'}><motion.span key={cartCount} initial={{ rotate: -22, scale: 1.45 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 9 }}><ShoppingBag size={17} strokeWidth={1.7} /></motion.span><div className="min-w-0 flex-1"><p className="font-mono-ui text-[12px] font-bold uppercase sm:text-[13px] sm:tracking-[.1em]">{cartCount ? `${cartCount} · ${t('cartTitle')}` : t('tableOpen')}</p>{cartCount > 0 && <p className="text-[15px] font-bold text-[#4a1f15]"><span className="hidden font-normal sm:inline">{t('estimatedSubtotal')} · </span>{formatPrice(subtotal, locale)}</p>}</div><button type="button" onClick={onToggle} data-testid="button-open-tray" aria-expanded={trayOpen} className="focus-ring flex items-center gap-1 border border-[#5c281d]/35 whitespace-nowrap px-2 py-2.5 sm:px-2.5 font-mono-ui text-[12px] uppercase sm:text-[13px] sm:tracking-[.1em]">{trayOpen ? t('trayClose') : t('trayOpen')} <ChevronDown size={12} className={trayOpen ? '' : 'rotate-180'} /></button><a href={cartCount ? '/order' : undefined} onClick={() => cartCount && trackEvent('checkout_started', { method: 'website', item_count: cartCount, subtotal })} aria-disabled={!cartCount} data-testid="button-tray-checkout" className={`focus-ring flex items-center gap-1 bg-[#5d1d18] whitespace-nowrap px-2 py-2.5 sm:px-2.5 font-mono-ui text-[12px] font-bold uppercase sm:text-[13px] sm:tracking-[.1em] text-[#f8e4cc] transition hover:bg-[#7a2b20] ${cartCount ? '' : 'pointer-events-none opacity-35'}`}><span>{t('checkout')}</span><ArrowUpRight size={12} /></a></div>
    </motion.div>
  );
}

function ReservationSection({ t, locale }: { t: Translate; locale: Locale }) {
  const isArabic = locale === 'ar';
  const [guestCount, setGuestCount] = useState('2');
  const [tableCount, setTableCount] = useState(1);
  const guestCountValue = Number(guestCount);
  const minimumTables = Math.max(1, Math.ceil((guestCountValue || 1) / 4));
  const minDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const fields = 'reservation-field focus-ring w-full rounded-none border border-[#6b382c]/25 bg-[#fffaf1] px-3.5 py-3 text-[14px] text-[#351e19] placeholder:text-[#92796a]';
  const label = 'mb-2 block font-mono-ui text-[13px] font-bold uppercase tracking-[.14em] text-[#795143]';

  return (
    <section id="reserve" dir={isArabic ? 'rtl' : 'ltr'} aria-labelledby="reservation-heading" className="reservation-section scroll-mt-20 bg-[#f1e5d2] px-5 py-16 text-[#351e19] md:px-10 md:py-24" data-testid="section-reservation">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid overflow-hidden border border-[#63372b]/20 bg-[#f8efdf] shadow-[0_24px_70px_rgba(62,32,20,.12)] lg:grid-cols-[.72fr_1.28fr]">
          <aside className="reservation-aside relative flex flex-col justify-between overflow-hidden bg-[#530f0c] p-6 text-[#fff2df] sm:p-9 md:p-12">
            <div aria-hidden="true" className="reservation-mark">B.</div>
            <div className="relative z-[1]">
              <h2 id="reservation-heading" data-testid="text-reservation-heading" className="max-w-[430px] font-display text-[3.4rem] leading-[.88] tracking-[-.055em] sm:text-6xl md:text-7xl">{t('reservationHeading')}</h2>
              <p className="mt-6 max-w-[360px] text-base leading-relaxed text-[#f5eee2]/85">{t('reservationIntro')}</p>
            </div>
            <img src={`${import.meta.env.BASE_URL}tour/window.webp`} alt="" loading="lazy" className="relative z-[1] mt-8 h-52 w-full object-cover object-bottom lg:h-auto lg:min-h-52 lg:flex-1 lg:basis-0" />
            <div className="relative z-[1] mt-8">
              <p className="font-mono-ui text-[13px] uppercase tracking-[.13em] text-[#f2b46d]">{t('reservationCallTitle')}</p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/80">{t('reservationCallText')}</p>
              <a href={`tel:${phoneNumber.replace(/\s/g, '')}`} onClick={() => trackEvent('reservation_call_intent', { location: 'section' })} data-testid="link-reservation-call" className="focus-ring mt-5 flex min-h-12 items-center justify-between gap-3 border border-[#f2c486]/70 bg-[#f2c486] px-4 py-3 text-[13px] font-bold uppercase sm:tracking-[.13em] text-[#3b1510] transition-colors hover:bg-[#fff2df]">
                <span className="whitespace-nowrap">{t('reservationPhoneCta')}</span><span dir="ltr" className="whitespace-nowrap">{phoneNumber}</span><Phone size={15} aria-hidden="true" />
              </a>
              <p className="mt-3 font-mono-ui text-[13px] uppercase tracking-[.1em] text-white/50">{t('openDaily')}</p>
            </div>
          </aside>
          <div className="p-5 sm:p-8 md:p-10 lg:p-12">
            <div className="mb-6 flex items-end justify-between gap-4 border-b border-[#63372b]/20 pb-4">
              <h3 className="font-display text-3xl leading-none">{t('reservationFormTitle')}</h3>
              <span aria-hidden="true" className="hidden h-9 w-9 shrink-0 rotate-45 border border-[#9b4f2b]/45 sm:block" />
            </div>
            <form onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const value = (name: string) => String(new FormData(form).get(name) ?? '').trim();
              const occasion = form.querySelector<HTMLSelectElement>('[name=occasion]')?.selectedOptions[0]?.text;
              trackEvent('reservation_sent', { guests: guestCountValue });
              window.location.assign(whatsappMessage(t('reservationMessage'), [
                [[t('reservationName'), value('name')], [t('reservationMobile'), value('mobile')]],
                [
                  [t('reservationDate'), formatDay(value('date'), locale)],
                  [t('reservationTime'), formatTime(value('time'), locale)],
                  [t('reservationGuests'), formatNumber(guestCountValue, locale)],
                  [t('reservationTables'), formatNumber(tableCount, locale)],
                  [t('reservationOccasion'), occasion],
                ],
                [[t('reservationNotes'), value('notes')]],
              ], t('reservationClosing')));
            }} aria-describedby="reservation-preview-note" className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="reservation-name">{t('reservationName')}</label><input className={fields} id="reservation-name" name="name" type="text" autoComplete="name" required data-testid="input-reservation-name" /></div>
              <div><label className={label} htmlFor="reservation-mobile">{t('reservationMobile')}</label><input className={fields} id="reservation-mobile" name="mobile" type="tel" autoComplete="tel" inputMode="tel" pattern={phonePattern} title={t('phoneHint')} required data-testid="input-reservation-mobile" /></div>
              <div><label className={label} htmlFor="reservation-date">{t('reservationDate')}</label><input className={fields} id="reservation-date" name="date" type="date" min={minDate} required data-testid="input-reservation-date" /></div>
              <div><label className={label} htmlFor="reservation-time">{t('reservationTime')}</label><input className={fields} id="reservation-time" name="time" type="time" onChange={(event) => event.currentTarget.setCustomValidity(!event.currentTarget.value || isOpenAt(event.currentTarget.value) ? '' : t('openHoursOnly'))} required data-testid="input-reservation-time" /></div>
              <div>
                <label className={label} htmlFor="reservation-guests">{t('reservationGuests')}</label>
                <input
                  className={fields}
                  id="reservation-guests"
                  name="guests"
                  type="number"
                  min="1"
                  max="40"
                  step="1"
                  value={guestCount}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setGuestCount(value);
                    const count = Number(value);
                    if (Number.isInteger(count) && count > 0 && count <= 40) {
                      setTableCount((current) => Math.max(current, Math.ceil(count / 4)));
                    }
                  }}
                  aria-describedby="reservation-party-hint"
                  inputMode="numeric"
                  required
                  data-testid="input-reservation-guests"
                />
                <p id="reservation-party-hint" className="mt-2 text-[13px] leading-relaxed text-[#795f50]">{t('reservationPartyHint')}</p>
              </div>
              <div>
                <label className={label} htmlFor="reservation-tables">{t('reservationTables')}</label>
                <select
                  className={fields}
                  id="reservation-tables"
                  name="tables"
                  value={tableCount}
                  onChange={(event) => setTableCount(Number(event.currentTarget.value))}
                  required
                  data-testid="select-reservation-tables"
                >
                  {Array.from({ length: 10 }, (_, index) => {
                    const count = index + 1;
                    return <option key={count} value={count} disabled={count < minimumTables}>{count === 1 ? t('reservationOneTable') : `${count} ${t('reservationManyTables')}`}</option>;
                  })}
                </select>
              </div>
              {guestCountValue > 4 && (
                <div className="sm:col-span-2">
                  <label className={label} htmlFor="reservation-occasion">{t('reservationOccasion')}</label>
                  <select className={fields} id="reservation-occasion" name="occasion" defaultValue="" required aria-describedby="reservation-occasion-hint" data-testid="select-reservation-occasion">
                    <option value="" disabled>{t('reservationChoose')}</option>
                    <option value="dinner">{t('occasionDinner')}</option>
                    <option value="birthday">{t('occasionBirthday')}</option>
                    <option value="large-gathering">{t('occasionGathering')}</option>
                    <option value="anniversary">{t('occasionAnniversary')}</option>
                    <option value="business">{t('occasionBusiness')}</option>
                    <option value="other">{t('occasionOther')}</option>
                  </select>
                  <p id="reservation-occasion-hint" className="mt-2 text-[13px] text-[#795f50]">{t('reservationOccasionRequired')}</p>
                </div>
              )}
              <div className="sm:col-span-2"><label className={label} htmlFor="reservation-notes">{t('reservationNotes')}</label><textarea className={`${fields} min-h-24 resize-y`} id="reservation-notes" name="notes" placeholder={t('reservationNotesHint')} data-testid="input-reservation-notes" /></div>
              <div className="sm:col-span-2">
                <button type="submit" data-testid="button-reservation-send" className="focus-ring flex min-h-14 w-full items-center justify-between gap-3 bg-[#5c1712] px-5 py-4 text-[13px] font-bold uppercase tracking-[.1em] text-[#fff2df] transition-colors hover:bg-[#7a2b20]"><span>{t('reservationSend')}</span><MessageCircle size={18} aria-hidden="true" /></button>
                <p id="reservation-preview-note" data-testid="text-reservation-preview-note" className="mt-3 text-center text-[13px] leading-relaxed text-[#795f50]">{t('reservationFormNote')}</p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

function OfferCard({ offer, wide, locale, t }: { offer: Offer; wide: boolean; locale: Locale; t: Translate }) {
  const title = locale === 'ar' ? offer.titleAr : offer.titleEn;
  const details = locale === 'ar' ? offer.detailsAr : offer.detailsEn;
  const image = menuImage(offer.imagePath);
  const link = whatsappMessage(t('offerMessage'), [[[t('offer'), title], [t('offerPrice'), offer.price && formatPrice(offer.price, locale)]]], t('offerClosing'));
  return (
    <article data-testid={`offer-${offer.id}`} className={`flex flex-col bg-[#f6ead8] text-[#3a211b] ${wide ? 'md:grid md:grid-cols-[1.1fr_1fr]' : ''}`}>
      <div className={`relative overflow-hidden bg-[#ead7bd] ${wide ? 'aspect-[5/4] md:aspect-auto md:min-h-[400px]' : 'aspect-[5/4]'}`}>
        {image ? <img src={image} alt="" loading="lazy" className={`absolute inset-0 h-full w-full ${isMenuCutoutImage(image) ? 'object-contain p-6' : 'object-cover'}`} /> : <span aria-hidden="true" className="bianco-hand absolute inset-[18%] bg-[#530f0c]" />}
      </div>
      <div className={`flex flex-1 flex-col p-6 ${wide ? 'md:justify-center md:p-12' : 'md:p-7'}`}>
        <h3 className={`font-display leading-[1.05] ${wide ? 'text-4xl md:text-5xl' : 'text-3xl'}`}>{title}</h3>
        {details && <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-[#67473c]">{details}</p>}
        <div className={wide ? 'mt-6' : 'mt-auto pt-6'}>
          {offer.price !== null && <p className="text-[2rem] font-bold leading-none text-[#8c4028]">{formatPrice(offer.price, locale)}</p>}
          {offer.endsOn && <p className="mt-3 text-[15px] text-[#67473c]">{t('offerUntil')} {formatDay(offer.endsOn, locale, false)}</p>}
          <a href={link} target="_blank" rel="noreferrer" onClick={() => trackEvent('offer_opened', { offer_id: offer.id })} className="focus-ring mt-5 inline-flex min-h-12 items-center gap-3 bg-[#5c1712] px-6 text-[.8rem] font-semibold uppercase tracking-[.12em] text-[#fff2df] transition-colors hover:bg-[#7a2b20]">{t('offerCta')} <MessageCircle size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </article>
  );
}

// Between the dish gallery and the menu, so an offer is seen before anyone picks a dish.
function OffersSection({ offers, locale, t }: { offers: Offer[]; locale: Locale; t: Translate }) {
  return (
    <section id="offers" aria-labelledby="offers-heading" className="offers-section scroll-mt-[66px] px-4 py-14 text-[#fff2df] sm:px-6 md:scroll-mt-[74px] md:px-10 md:py-20">
      <div className="offers-frame relative mx-auto max-w-[1360px]">
        {['-left-[5px] -top-[5px]', '-right-[5px] -top-[5px]', '-bottom-[5px] -left-[5px]', '-bottom-[5px] -right-[5px]'].map((corner) => <span key={corner} aria-hidden="true" className={`quiet-hero-corner ${corner}`} />)}
        {offers.length ? (
          <div className="px-5 py-10 sm:px-8 md:px-14 md:py-16">
            <h2 id="offers-heading" className="font-display text-5xl leading-[.95] tracking-[-.04em] md:text-7xl">{t('offersTitle')}</h2>
            <div className={`mt-8 grid gap-5 md:mt-10 md:gap-6 ${offers.length === 1 ? '' : offers.length === 2 || offers.length === 4 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
              {offers.map((offer) => <OfferCard key={offer.id} offer={offer} wide={offers.length === 1} locale={locale} t={t} />)}
            </div>
          </div>
        ) : (
          <div data-testid="offers-coming-soon" className="grid items-center gap-8 px-6 py-12 sm:px-10 md:grid-cols-[auto_1fr] md:gap-16 md:px-16 md:py-16 lg:gap-24 lg:px-24">
            <span aria-hidden="true" className="bianco-hand h-44 w-36 bg-[#f2c486] md:h-72 md:w-60" />
            <div>
              <h2 id="offers-heading" className="text-balance font-display text-5xl leading-[.95] tracking-[-.04em] md:text-6xl xl:text-7xl">{t('offersSoonTitle')}</h2>
              <p className="mt-5 max-w-[440px] text-base leading-relaxed text-[#f3dfca]/85 md:text-lg">{t('offersSoonText')}</p>
              <a href="https://www.instagram.com/bianco_ksa/" target="_blank" rel="noreferrer" data-testid="link-offers-instagram" className="focus-ring mt-8 inline-flex min-h-[52px] items-center gap-3 border border-[#f2c486] bg-[#f2c486] px-7 text-[.8rem] font-semibold uppercase tracking-[.12em] text-[#3b1510] transition-colors hover:border-[#fff8ed] hover:bg-[#fff8ed]"><Instagram size={17} aria-hidden="true" /> {t('offersFollow')}</a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const tourStops = ['Entrance', 'Hall', 'Table', 'Food', 'Celebration'];
// Shown uncropped, over a blurred copy that fills any space at the sides.
const wholePhotos = ['Entrance'];
// Raise v when a photo changes: browsers keep the old file for hours.
const tourPhoto = (stop: string) => `${import.meta.env.BASE_URL}tour/${stop.toLowerCase()}.webp?v=3`;

// The stage stays pinned while the page scrolls; each stretch of scroll is one stop.
function RestaurantTour({ t, onReserve }: { t: Translate; onReserve: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (progress) => setActive(Math.min(tourStops.length - 1, Math.floor(progress * tourStops.length))));
  const goTo = (index: number) => {
    const section = ref.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((index + 0.5) / tourStops.length) * (section.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  return (
    <section ref={ref} id="tour" aria-labelledby="tour-heading" style={{ height: `${tourStops.length * 70 + 100}vh` }} className="relative bg-[#530f0c] text-[#fff2df]">
      <div className="sticky top-0 mx-auto flex h-[100svh] max-w-[1440px] flex-col gap-5 px-5 pb-8 pt-[90px] md:px-10 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:grid max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:grid-cols-[1fr_auto] max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:grid-rows-[auto_1fr_auto] max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:gap-x-8 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:gap-y-2 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:pb-4 lg:grid lg:grid-cols-[1fr_auto] lg:gap-16 lg:pb-12 lg:pt-[116px]">
        <div className="contents lg:flex lg:flex-col lg:justify-between">
          <div>
            <h2 id="tour-heading" className="font-display text-[2.6rem] leading-[.95] tracking-[-.04em] lg:text-7xl">{t('tourTitle')}</h2>
            <p className="mt-2 text-[15px] text-[#f3dfca]/85 lg:mt-4 lg:text-base">{t('tourHint')}</p>
          </div>
          <ol className="order-3 min-h-[7.5rem] lg:order-none lg:min-h-0">
            {tourStops.map((stop, index) => (
              <li key={stop} className={index === active ? '' : 'hidden lg:block'}>
                <button type="button" onClick={() => goTo(index)} aria-current={index === active ? 'step' : undefined} data-testid={`button-tour-${stop.toLowerCase()}`} className={`focus-ring py-1.5 text-start font-display text-3xl leading-tight transition-colors duration-500 ${index === active ? 'text-[#f2c486]' : 'text-[#fff2df]/55 hover:text-[#fff2df]'}`}>{t(`tour${stop}`)}</button>
                {index === active && <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="max-w-[420px] pb-3 text-base leading-relaxed text-[#fff2df]/90">{t(`tour${stop}Text`)}</motion.p>}
              </li>
            ))}
          </ol>
          <button type="button" onClick={onReserve} data-testid="button-tour-reserve" className="focus-ring hidden w-fit border border-[#f2c486] bg-[#f2c486] px-8 py-4 text-[.8rem] font-semibold uppercase tracking-[.12em] text-[#3b1510] transition-colors hover:bg-[#fff8ed] lg:block">{t('reserve')}</button>
        </div>
        <div className="relative order-2 min-h-0 flex-1 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:col-start-2 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:row-span-3 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:row-start-1 max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:aspect-[3/4] max-lg:[@media(max-height:560px)_and_(orientation:landscape)]:h-full lg:order-none lg:me-10 lg:aspect-[3/4] lg:h-[calc(100svh-164px)] lg:flex-none">
          <span aria-hidden="true" className="absolute inset-0 hidden translate-x-4 translate-y-4 border border-[#f2c486]/45 lg:block" />
          <div className="relative h-full overflow-hidden bg-[#3c0b09]">
            {tourStops.map((stop, index) => (
              <div key={stop} aria-hidden={index !== active} style={{ clipPath: index <= active ? 'inset(0)' : 'inset(100% 0 0 0)' }} className="absolute inset-0 overflow-hidden bg-[#3c0b09] transition-[clip-path] duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none">
                {wholePhotos.includes(stop) && <img src={tourPhoto(stop)} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />}
                <img src={tourPhoto(stop)} alt={t(`tour${stop}`)} loading="lazy" className={`absolute inset-0 h-full w-full ${wholePhotos.includes(stop) ? 'object-contain' : 'object-cover'}`} />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="order-4 flex gap-2 lg:hidden">
          {tourStops.map((stop, index) => <span key={stop} className={`h-0.5 flex-1 transition-colors duration-500 ${index <= active ? 'bg-[#f2c486]' : 'bg-white/20'}`} />)}
        </div>
      </div>
    </section>
  );
}

function LoadingScreen({ progress }: { progress: number }) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      role="status"
      aria-live="polite"
      aria-label={`Loading Bianco ${progress}%`}
      className="loading-screen fixed inset-0 z-[100] flex items-center justify-center px-6 text-[#fff2df]"
    >
      <div className="flex w-full max-w-[680px] flex-col items-center">
        <div className="loading-hand-frame">
          <img
            src={loadingHandImage}
            alt=""
            aria-hidden="true"
            width={947}
            height={864}
            className="loading-hand-base"
            draggable={false}
          />
          <div
            className="loading-hand-active"
            style={{ clipPath: `inset(${100 - progress}% 0 0 0)` }}
            aria-hidden="true"
          >
            <img src={loadingHandImage} alt="" width={947} height={864} className="loading-hand-active-image" draggable={false} />
          </div>
        </div>
        <div className="mt-2 flex w-full max-w-[340px] items-center justify-between font-mono-ui text-[13px] uppercase tracking-[.12em] text-white/55">
          <span>Bianco</span>
          <span data-testid="text-loading-progress">{progress}%</span>
        </div>
      </div>
    </motion.div>
  );
}

function readBiancoCartId() {
  const stored = window.localStorage.getItem('bianco-cart-id');
  if (stored) return stored;
  const created = typeof window.crypto?.randomUUID === 'function'
    ? window.crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (digit) => {
      const random = Math.floor(Math.random() * 16);
      return (digit === 'x' ? random : (random & 0x3) | 0x8).toString(16);
    });
  window.localStorage.setItem('bianco-cart-id', created);
  return created;
}

const viewKey = 'bianco-view';
const navigationType = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
const isArrival = navigationType === 'navigate' && !document.referrer.startsWith(window.location.origin);

function readSavedView(): { y: number; category: string } | null {
  if (navigationType !== 'reload' && navigationType !== 'back_forward') return null;
  try {
    return JSON.parse(window.sessionStorage.getItem(viewKey) ?? 'null');
  } catch {
    return null;
  }
}

function Home() {
  const reactQueryClient = useQueryClient();
  const [location] = useLocation();
  const [isLoading, setIsLoading] = useState(isArrival);
  const [savedView] = useState(readSavedView);
  const [isPlaced, setIsPlaced] = useState(!savedView);
  const [loadProgress, setLoadProgress] = useState(0);
  const [locale, setLocale] = useState<Locale>(() => new URLSearchParams(window.location.search).get('lang') === 'ar' || window.localStorage.getItem('bianco-locale') === 'ar' ? 'ar' : 'en');
  const [menuOpen, setMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(() => window.scrollY > 12);
  const [trayOpen, setTrayOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(savedView?.category ?? 'all');
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const [menuEntered, setMenuEntered] = useState(false);
  const [cartId] = useState(readBiancoCartId);
  const [cartMutationError, setCartMutationError] = useState(false);
  const t: Translate = (key) => ui[locale][key] ?? ui.en[key] ?? key;
  const isArabic = locale === 'ar';
  const menuQuery = useGetMenu({ query: { queryKey: getGetMenuQueryKey() } });
  const offersQuery = useGetOffers({ query: { queryKey: getGetOffersQueryKey(), retry: 1 } });
  const cartQuery = useGetCart(cartId, { query: { queryKey: getGetCartQueryKey(cartId) } });
  const putCart = usePutCart();
  const menuCategories = useMemo(() => orderedCategories(menuQuery.data?.categories ?? []).filter((category) => orderedItems(category).length > 0), [menuQuery.data]);
  const activeCategory = selectedCategory === 'all' ? undefined : menuCategories.find((category) => category.id === selectedCategory);
  const isAllMenu = selectedCategory === 'all' || !activeCategory;
  const menuList = useRef<HTMLDivElement>(null);
  const chooseCategory = (id: string) => {
    trackEvent('menu_category_selected', { category: id });
    setSelectedCategory(id);
    // From deep in the list, bring the chosen section into view below the header and tabs.
    requestAnimationFrame(() => {
      const top = menuList.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) window.scrollTo({ top: window.scrollY + top - 118, behavior: 'instant' });
    });
  };

  useEffect(() => {
    if (!isArrival) return;
    let progress = 0;
    let finishTimer: number | undefined;
    const progressTimer = window.setInterval(() => {
      progress = Math.min(100, progress + 2);
      setLoadProgress(progress);
      if (progress >= 100) {
        window.clearInterval(progressTimer);
        finishTimer = window.setTimeout(() => setIsLoading(false), 500);
      }
    }, 36);

    return () => {
      window.clearInterval(progressTimer);
      if (finishTimer) window.clearTimeout(finishTimer);
    };
  }, []);

  useEffect(() => {
    const updateScrollState = () => setHasScrolled(window.scrollY > 12);
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    if (menuCategories.length && selectedCategory !== 'all' && !menuCategories.some((category) => category.id === selectedCategory)) {
      setSelectedCategory('all');
    }
  }, [menuCategories, selectedCategory]);

  useEffect(() => {
    window.localStorage.setItem('bianco-locale', locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    return () => {
      document.documentElement.lang = 'en';
      document.documentElement.dir = 'ltr';
    };
  }, [locale, isArabic]);

  useEffect(() => {
    const menuSection = document.getElementById('order');
    if (!menuSection) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setMenuEntered(entry.isIntersecting);
        if (!entry.isIntersecting) setTrayOpen(false);
      },
      { rootMargin: '-18% 0px -42% 0px' },
    );
    observer.observe(menuSection);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = isLoading || Boolean(selectedProduct) ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isLoading, trayOpen, menuEntered, selectedProduct]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTrayOpen(false);
        setSelectedProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Waits for the menu and offers: they set the page height, so scrolling earlier lands in the wrong place.
  const menuSettled = !isLoading && !menuQuery.isLoading && !offersQuery.isLoading;
  useLayoutEffect(() => {
    if (!menuSettled) return;
    if (savedView) {
      window.history.scrollRestoration = 'manual';
      const restore = () => window.scrollTo({ top: savedView.y, behavior: 'instant' });
      restore();
      // Late fonts change line breaks and move the page, so settle once more unless the visitor has started moving.
      const moved = new AbortController();
      for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(type, () => moved.abort(), { signal: moved.signal, passive: true });
      void document.fonts.ready.then(() => {
        if (!moved.signal.aborted) requestAnimationFrame(restore);
        moved.abort();
      });
    } else {
      document.getElementById(location === '/reserve' ? 'reserve' : window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    }
    setIsPlaced(true);
  }, [menuSettled, savedView, location]);

  // Never keep the page hidden for a slow menu.
  useEffect(() => {
    const timer = window.setTimeout(() => setIsPlaced(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const saveView = () => {
      try {
        window.sessionStorage.setItem(viewKey, JSON.stringify({ y: window.scrollY, category: selectedCategory }));
      } catch { /* private mode: a refresh then starts at the top */ }
    };
    window.addEventListener('pagehide', saveView);
    return () => window.removeEventListener('pagehide', saveView);
  }, [selectedCategory]);

  const cart = cartQuery.data;
  const cartCount = cart?.items.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const subtotal = cart?.subtotal ?? 0;
  const orderMessage = cart?.items.length
    ? `${t('pickupMessage')}\n${cart.items.map(({ item, quantity }) => `${quantity} × ${itemName(item, locale)}`).join('\n')}\n${t('estimatedTotal')}: ${formatPrice(subtotal, locale)}`
    : t('emptyOrderMessage');
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(orderMessage)}`;

  const cartKey = getGetCartQueryKey(cartId);
  const lastChange = useRef(0);
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  // Shows the change at once, then saves in order. Each save sends the whole cart, so only the newest one matters.
  const changeCart = async (change: (lines: CartLine[]) => CartLine[]) => {
    setCartMutationError(false);
    const current = reactQueryClient.getQueryData<CartResponse>(cartKey) ?? (await cartQuery.refetch()).data;
    // Without the saved cart, writing would erase it.
    if (!current) {
      setCartMutationError(true);
      return;
    }
    await reactQueryClient.cancelQueries({ queryKey: cartKey });
    const latest = reactQueryClient.getQueryData<CartResponse>(cartKey) ?? current;
    const items = change(latest.items);
    reactQueryClient.setQueryData(cartKey, { ...latest, items, subtotal: items.reduce((sum, line) => sum + line.item.price * line.quantity, 0) });
    const id = ++lastChange.current;
    saving.current = saving.current.then(async () => {
      if (id !== lastChange.current) return;
      try {
        const saved = await putCart.mutateAsync({ cartId, data: { items: items.map(({ item, quantity }) => ({ itemId: item.id, quantity })) } });
        if (id === lastChange.current) reactQueryClient.setQueryData(cartKey, saved);
      } catch {
        if (id !== lastChange.current) return;
        setCartMutationError(true);
        await reactQueryClient.invalidateQueries({ queryKey: cartKey });
      }
    });
  };

  const addToCart = (item: MenuItem) => {
    void changeCart((lines) => lines.some((line) => line.item.id === item.id)
      ? lines.map((line) => line.item.id === item.id ? { ...line, quantity: Math.min(99, line.quantity + 1) } : line)
      : [...lines, { item, quantity: 1 }]);
    trackEvent('product_added_to_bag', { product_id: item.id, product_name: item.nameEn, price: item.price });
    setTrayOpen(true);
  };

  const updateQuantity = (id: string, delta: number) => void changeCart((lines) => lines.flatMap((line) => {
    if (line.item.id !== id) return [line];
    const quantity = Math.min(99, line.quantity + delta);
    return quantity > 0 ? [{ ...line, quantity }] : [];
  }));

  const closeMenu = () => setMenuOpen(false);
  const openReservation = (location: string) => {
    trackEvent('reservation_started', { location });
    document.getElementById('reserve')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <AnimatePresence>{isLoading && <LoadingScreen progress={loadProgress} />}</AnimatePresence>
      <main dir={isArabic ? 'rtl' : 'ltr'} className={`grain min-h-[100dvh] bg-[#110d0c] text-[#f5eee2] ${isArabic ? 'locale-ar' : ''} ${isPlaced ? '' : 'invisible'}`}>
      <header data-scrolled={hasScrolled ? 'true' : 'false'} className="site-header fixed inset-x-0 top-0 z-40 border-b backdrop-blur-xl">
        <div dir="ltr" className="site-header-inner mx-auto flex h-[74px] max-w-[1440px] items-center justify-between px-5 md:px-10">
          <a href="#top" onClick={closeMenu} data-testid="link-logo" className="focus-ring flex items-center"><img src="/bianco-logo-transparent.png" alt="Bianco بيانكو" data-testid="img-logo-header" className="site-header-logo h-8 w-[112px] object-contain object-left" /></a>
          <div dir="ltr" className="ml-auto flex items-center gap-3 md:gap-6">
            <button type="button" onClick={() => setLocale(isArabic ? 'en' : 'ar')} data-testid="button-language" lang={isArabic ? 'en' : 'ar'} aria-label={isArabic ? 'EN, English' : 'عر، العربية'} className="site-header-language focus-ring min-w-10 border px-2.5 py-2.5 text-center text-[.8rem] font-semibold transition">{isArabic ? 'EN' : 'عر'}</button>
            <nav dir="ltr" className={`${menuOpen ? 'site-header-mobile-open absolute left-0 right-0 top-[74px] flex flex-col border-b px-6 pb-7 pt-6 shadow-xl' : 'site-header-mobile-closed hidden'} site-header-nav gap-6 text-[13px] uppercase tracking-[.12em] ${isArabic ? 'text-right' : 'text-left'} md:static md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0 md:shadow-none`} aria-label={t('menu')}>
              <a href={menuPath} onClick={closeMenu} data-testid="link-nav-order" className="line-link site-header-link transition">{t('menu')}</a>
              <a href="#offers" onClick={closeMenu} data-testid="link-nav-offers" className="line-link site-header-link transition">{t('offers')}</a>
              <a href={listingUrl} target="_blank" rel="noreferrer" data-testid="link-nav-maps" className="line-link site-header-link transition">{t('maps')} <ArrowUpRight className="ms-1 inline" size={12} /></a>
              <button type="button" onClick={() => { closeMenu(); openReservation('nav_mobile'); }} data-testid="button-nav-reserve-mobile" className="site-header-reserve mt-2 flex items-center justify-between border px-5 py-3.5 text-[.8rem] uppercase tracking-[.12em] md:hidden"><span>{t('callForTable')}</span><Phone size={13} strokeWidth={1.6} /></button>
            </nav>
            <button type="button" onClick={() => openReservation('nav')} data-testid="button-nav-reserve" className="site-header-reserve focus-ring hidden border px-4 py-2.5 text-[.8rem] uppercase tracking-[.12em] md:inline-flex">{t('reserve')}</button>
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? t('closeMenu') : t('openMenu')} aria-expanded={menuOpen} data-testid="button-mobile-menu" className="site-header-toggle focus-ring border p-2 md:hidden">{menuOpen ? <X size={21} strokeWidth={1.5} /> : <Menu size={21} strokeWidth={1.5} />}</button>
          </div>
        </div>
      </header>

      <section id="top" className="quiet-hero relative isolate overflow-hidden border-b border-white/10">
        <img
          src={heroImage}
          alt={t('heroAlt')}
          data-testid="img-hero"
          fetchPriority="high"
          className="quiet-hero-photo absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="hero-photo-veil absolute inset-0" />
        <div aria-hidden="true" className="quiet-hero-shade absolute inset-0" />

        <div className="relative mx-auto flex min-h-[100svh] max-w-[1440px] flex-col px-4 pt-[74px] sm:px-6 md:px-10">
          <div className="quiet-hero-frame relative my-4 flex flex-1 flex-col md:my-7">
            <span aria-hidden="true" className="quiet-hero-corner -left-[5px] -top-[5px]" />
            <span aria-hidden="true" className="quiet-hero-corner -right-[5px] -top-[5px]" />
            <span aria-hidden="true" className="quiet-hero-corner -bottom-[5px] -left-[5px]" />
            <span aria-hidden="true" className="quiet-hero-corner -bottom-[5px] -right-[5px]" />

            <div className="quiet-hero-content relative flex flex-1 flex-col justify-end px-6 pb-14 pt-24 text-start sm:px-10 md:max-w-[760px] md:px-16 md:pb-20">
              <div dir="ltr" lang="it" className="w-fit">
                <h1 data-testid="text-hero-heading" aria-label="Benvenuti" className="quiet-hero-serif quiet-hero-headline mt-0 w-fit font-normal leading-[.84] tracking-[-.045em] text-white">
                  Benvenuti
                </h1>
                <div aria-hidden="true" className="quiet-hero-diamonds mx-auto mt-7 flex w-fit items-center justify-center gap-4 md:mt-9">
                  <span className="quiet-hero-rule" /><span className="quiet-hero-diamond" /><span className="quiet-hero-diamond" /><span className="quiet-hero-diamond" /><span className="quiet-hero-rule" />
                </div>
              </div>
              <p data-testid="text-hero-description" className="quiet-hero-serif mt-5 max-w-[24rem] text-[1.12rem] leading-[1.5] text-white/90 md:mt-6 md:text-[1.22rem]">{t('heroDescription')}</p>
              <div className="mt-8 flex w-full flex-col items-stretch gap-4 sm:w-auto sm:flex-row sm:items-center sm:gap-5 md:mt-9">
                <a href={menuPath} onClick={() => trackEvent('order_started', { location: 'hero' })} data-testid="link-hero-order" className="quiet-hero-cta quiet-hero-cta-main focus-ring inline-flex w-full items-center justify-center gap-3 border px-8 py-4 text-[.8rem] font-semibold uppercase tracking-[.12em] sm:w-auto">{t('viewMenu')} <ChevronDown size={15} strokeWidth={1.8} /></a>
                <button type="button" onClick={() => openReservation('hero')} data-testid="button-hero-reserve" className="quiet-hero-cta focus-ring inline-flex w-full items-center justify-center gap-3 border border-white/80 px-8 py-4 text-[.8rem] uppercase tracking-[.12em] text-white backdrop-blur-[2px] sm:w-auto">{t('callForTable')}</button>
              </div>
            </div>

            <div className="quiet-hero-serif flex items-center justify-between gap-3 border-t border-white/[.18] px-5 py-4 text-[.8rem] uppercase tracking-[.12em] text-white/70 md:px-8 md:text-[.8rem]">
              <span className="whitespace-nowrap">{t('heroFooterLeft')}</span>
              <span className="hidden whitespace-nowrap text-white/55 md:block">{t('heroFooterCenter')}</span>
              <span className="whitespace-nowrap">{t('heroFooterRight')}</span>
            </div>
          </div>
        </div>
      </section>

      <ApiMenuHighlights categories={menuCategories} locale={locale} t={t} onSelect={setSelectedProduct} />

      {!offersQuery.isLoading && <OffersSection offers={offersQuery.data?.offers ?? []} locale={locale} t={t} />}

      <section id="order" className="scroll-mt-[66px] bg-cream px-5 text-ink py-16 md:scroll-mt-[74px] md:px-10 md:py-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex items-end justify-between gap-8">
            <div>
              <h2 data-testid="text-menu-heading" className="font-display text-5xl leading-[1.02] tracking-[-.02em] md:text-7xl">{t('menuTitle')}</h2>
              <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-soft md:text-lg">{t('menuIntro')}</p>
            </div>
            <span aria-hidden="true" className="bianco-hand hidden h-32 w-36 shrink-0 bg-oxblood md:block" />
          </div>
          <aside aria-labelledby="allergen-heading" data-testid="allergen-guide" className="mt-10 grid gap-6 border-y border-line py-8 text-soft lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12">
            <div>
              <h3 id="allergen-heading" className="font-display text-2xl leading-tight text-ink">{t('allergenTitle')}</h3>
              <p className="mt-1.5 max-w-[58ch] text-[15px] leading-relaxed">{t('allergenText')}</p>
            </div>
            <AllergenIcons list={Object.keys(allergens) as Allergen[]} locale={locale} large />
          </aside>
          <div className="flex flex-col lg:mt-10 lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-14">
            <nav aria-label={t('menuSections')} className="no-scrollbar sticky top-[66px] z-20 -mx-5 flex overflow-x-auto border-b border-line bg-cream px-3 md:top-[74px] md:-mx-10 md:px-8 lg:top-28 lg:mx-0 lg:flex-col lg:self-start lg:border-0 lg:px-0">
              {[{ id: 'all', titleEn: t('allCategories'), titleAr: t('allCategories') }, ...menuCategories].map((category) => {
                const isActive = category.id === 'all' ? isAllMenu : selectedCategory === category.id;
                return <button type="button" key={category.id} onClick={() => chooseCategory(category.id)} aria-pressed={isActive} data-testid={`button-category-${category.id}`} className={`focus-ring-inset min-h-12 shrink-0 whitespace-nowrap border-b-2 px-3 text-start text-base transition-colors lg:min-h-11 lg:border-b-0 lg:border-s-2 lg:px-4 ${isActive ? 'border-oxblood font-semibold text-oxblood' : 'border-transparent text-soft hover:text-oxblood'}`}>{locale === 'ar' ? category.titleAr : category.titleEn}</button>;
              })}
            </nav>
            <div ref={menuList} className="min-w-0 pt-8 lg:pt-0">
              {menuQuery.isLoading ? <MenuNotice kind="loading" t={t} /> : menuQuery.isError ? <MenuNotice kind="error" t={t} onRetry={() => menuQuery.refetch()} /> : !menuCategories.length ? <MenuNotice kind="empty" t={t} /> : (activeCategory ? [activeCategory] : menuCategories).map((category) => (
                <section key={category.id} className="mb-14 last:mb-0">
                  <h3 className="border-b border-ink/70 pb-3 font-display text-3xl leading-tight md:text-4xl">{locale === 'ar' ? category.titleAr : category.titleEn}</h3>
                  <div className="xl:grid xl:grid-cols-2 xl:gap-x-14">
                    {orderedItems(category).map((item) => <ApiMenuItem key={item.id} item={item} locale={locale} t={t} onAdd={addToCart} onDetails={setSelectedProduct} />)}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>

      <RestaurantTour t={t} onReserve={() => openReservation('tour')} />

      <ReservationSection t={t} locale={locale} />
      <footer className="bg-[#530f0c] px-5 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1440px]"><div className="flex flex-col justify-between gap-12 border-b border-[#f5eee2]/12 pb-12 md:flex-row md:items-end"><div><img src="/bianco-logo-transparent.png" alt="Bianco بيانكو" data-testid="img-logo-footer" className="h-12 w-[142px] object-contain object-start" /><p className="mt-6 max-w-[320px] font-display text-3xl leading-[.95] text-[#f2b46d]">{t('orderLoud')}<br />{t('eatWell')}</p></div><div className="flex flex-col items-start gap-1 text-[14px] uppercase tracking-[.1em] text-[#9c8f84] md:items-end"><a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" data-testid="link-footer-whatsapp" className="flex min-h-11 items-center gap-1.5 transition hover:text-[#f2b46d]">{t('whatsappKitchen')} <ArrowUpRight className="ms-1 inline" size={13} /></a><a href={`tel:${phoneNumber.replace(/\s/g, '')}`} data-testid="link-footer-phone" className="flex min-h-11 items-center gap-1.5 transition hover:text-[#f2b46d]">{t('call')} <span dir="ltr">{phoneNumber}</span></a><a href="https://www.instagram.com/bianco_ksa/" target="_blank" rel="noreferrer" data-testid="link-instagram" className="flex min-h-11 items-center gap-2 transition hover:text-[#f2b46d]"><Instagram size={14} /> {t('followRoom')}</a></div></div><div className="flex flex-col justify-between gap-3 pt-6 font-mono-ui text-[13px] uppercase tracking-[.16em] text-[#716760] md:flex-row"><span>بيانكو · Bianco · {t('madinah')}</span><span data-testid="text-footer-hours">{t('footerHours')}</span><span>© {new Date().getFullYear()} Bianco</span></div></div>
      </footer>

      <AnimatePresence>{menuEntered && <ApiBasketTray cart={cart} cartError={cartQuery.isError} locale={locale} t={t} trayOpen={trayOpen} onToggle={() => setTrayOpen((open) => !open)} onUpdate={updateQuantity} mutationError={cartMutationError} whatsappUrl={whatsappUrl} />}</AnimatePresence>
        <AnimatePresence>{selectedProduct && <ApiMenuDetailModal item={selectedProduct} category={menuCategories.find((category) => category.items.some((item) => item.id === selectedProduct.id))} onClose={() => setSelectedProduct(null)} onAdd={addToCart} locale={locale} t={t} />}</AnimatePresence>
     </main>
    </>
  );
}

function StripePaymentForm({
  orderId,
  paymentIntentId,
  locale,
  onStatus,
}: {
  orderId: string;
  paymentIntentId: string;
  locale: Locale;
  onStatus: (status: 'paid' | 'processing' | 'failed', message?: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const verify = useVerifyOrderPayment();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isArabic = locale === 'ar';

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });
      if (result.error) {
        setError(result.error.message ?? (isArabic ? 'تعذر إكمال الدفع.' : 'Payment could not be completed.'));
        setBusy(false);
        return;
      }
      if (!result.paymentIntent) {
        setError(isArabic ? 'لم يصل تأكيد الدفع. تحقق من الحالة قبل المحاولة مجدداً.' : 'No payment confirmation was received. Check the status before trying again.');
        setBusy(false);
        return;
      }
      verify.mutate({ data: { orderId, paymentIntentId } }, {
        onSuccess: (response) => {
          onStatus(response.status, response.status === 'processing'
            ? (isArabic ? 'الدفع قيد المعالجة. لا تعاود الدفع الآن.' : 'Payment is still processing. Do not pay again yet.')
            : undefined);
          setBusy(false);
        },
        onError: () => {
          setError(isArabic ? 'تعذر التحقق من الدفع. لا تعاود الدفع؛ تحقق من Stripe أولاً.' : 'Payment could not be verified. Do not retry yet; check Stripe first.');
          setBusy(false);
        },
      });
    } catch {
      setError(isArabic ? 'انتهت مهلة الاتصال. تحقق من Stripe قبل المحاولة مجدداً.' : 'The request timed out. Check Stripe before trying again.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submitPayment} className="border border-[#63372b]/15 bg-[#fff9ef] p-5 md:p-8">
      <h2 className="flex items-center gap-2 font-display text-3xl"><CreditCard size={20} />{isArabic ? 'بيانات الدفع الآمن' : 'Secure payment'}</h2>
      <div className="mt-6 rounded border border-[#744438]/20 bg-white p-4 md:p-5"><PaymentElement options={{ layout: 'tabs' }} /></div>
      {error && <p role="alert" className="mt-4 border border-red-800/20 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      <button type="submit" disabled={!stripe || busy || verify.isPending} className="mt-5 flex w-full items-center justify-between bg-[#5c1712] px-5 py-4 text-[13px] font-bold uppercase tracking-[.14em] text-[#fff2df] transition hover:bg-[#7a2b20] disabled:cursor-wait disabled:opacity-55" data-testid="button-pay-online">
        <span>{busy || verify.isPending ? (isArabic ? 'جارٍ التحقق من الدفع…' : 'Processing payment…') : (isArabic ? 'ادفع بأمان' : 'Pay securely')}</span><CreditCard size={16} />
      </button>
    </form>
  );
}

const sentOrderKey = 'bianco-sent-order';

function readSentOrder(): { url: string; updatedAt: string | null } | null {
  try {
    return JSON.parse(window.sessionStorage.getItem(sentOrderKey) ?? 'null');
  } catch {
    return null;
  }
}

function OrderPage() {
  const [cartId] = useState(readBiancoCartId);
  const [locale] = useState<Locale>(() => window.localStorage.getItem('bianco-locale') === 'ar' ? 'ar' : 'en');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [paymentIntent, setPaymentIntent] = useState<{ orderId: string; paymentIntentId: string; clientSecret: string } | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'processing' | 'failed' | null>(null);
  const [paymentMessage, setPaymentMessage] = useState('');
  const createIntent = useCreateOrderPaymentIntent();
  const cartQuery = useGetCart(cartId, { query: { queryKey: getGetCartQueryKey(cartId) } });
  const localeAr = locale === 'ar';
  const cart = cartQuery.data;
  const queryClient = useQueryClient();
  const putCart = usePutCart();
  // The site cannot see whether the WhatsApp message was really sent, so it asks before emptying the bag.
  const [sentOrder, setSentOrder] = useState<{ url: string; updatedAt: string | null } | null>(readSentOrder);
  const rememberSentOrder = (order: typeof sentOrder) => {
    setSentOrder(order);
    try {
      if (order) window.sessionStorage.setItem(sentOrderKey, JSON.stringify(order));
      else window.sessionStorage.removeItem(sentOrderKey);
    } catch { /* private mode: the question is then only asked until the page closes */ }
  };
  const emptyBag = () => putCart.mutate({ cartId, data: { items: [] } }, {
    onSuccess: (saved) => {
      queryClient.setQueryData(getGetCartQueryKey(cartId), saved);
      rememberSentOrder(null);
    },
  });
  const text = localeAr
    ? { heading: 'أكمل طلبك', pickup: 'استلام من المطعم', delivery: 'توصيل إلى عنوانك', name: 'الاسم الكامل', phone: 'رقم الجوال', address: 'عنوان التوصيل', notes: 'ملاحظات للمطبخ', payment: stripePromise ? 'الدفع الإلكتروني' : 'إرسال الطلب', paymentPending: stripePromise ? 'الدفع آمن عبر Stripe.' : 'سنفتح واتساب ومعه طلبك جاهزاً. أرسله وسيؤكد فريقنا الطلب والدفع معك.', continue: stripePromise ? 'تابع إلى الدفع' : 'أرسل الطلب عبر واتساب', back: 'العودة إلى القائمة', empty: 'سلتك فارغة', subtotal: 'المجموع الفرعي', total: 'الإجمالي', summary: 'طلبك', pickupNote: 'اختر الاستلام من المطعم.', deliveryNote: 'أدخل عنوان التوصيل.', deliveryFee: 'المجموع لا يشمل رسوم التوصيل.', paid: 'تم تأكيد الدفع. شكراً لك.', failed: 'لم يكتمل الدفع. يمكنك مراجعة طريقة الدفع والمحاولة مجدداً.' }
    : { heading: 'Complete your order', pickup: 'Pickup', delivery: 'Delivery', name: 'Full name', phone: 'Mobile number', address: 'Delivery address', notes: 'Notes for the kitchen', payment: stripePromise ? 'Online payment' : 'Send your order', paymentPending: stripePromise ? 'Payment is processed securely by Stripe.' : 'WhatsApp opens with your order written out. Send it, and our team confirms the order and payment with you.', continue: stripePromise ? 'Continue to payment' : 'Send order on WhatsApp', back: 'Back to menu', empty: 'Your bag is empty', subtotal: 'Subtotal', total: 'Total', summary: 'Your order', pickupNote: 'Collect your order at the restaurant.', deliveryNote: 'Enter the address for delivery.', deliveryFee: 'The total does not include a delivery fee.', paid: 'Payment confirmed. Thank you.', failed: 'Payment did not complete. Check your payment method and try again.' };
  const fieldClass = 'mt-2 w-full border border-[#744438]/25 bg-[#fff8ec] px-4 py-3 text-sm text-[#321a15] outline-none transition placeholder:text-[#96796b] focus:border-[#8d4027] focus:ring-2 focus:ring-[#8d4027]/15';
  const labelClass = 'block font-mono-ui text-[13px] font-bold uppercase tracking-[.13em] text-[#6d4033]';

  return (
    <main dir={localeAr ? 'rtl' : 'ltr'} className="grain min-h-screen bg-[#f6eddf] text-[#351e19]">
      <header className="border-b border-white/10 bg-[#530f0c] px-5 py-5 text-[#fff2df] md:px-10">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">
          <a href="/" aria-label="Bianco home" className="font-display text-3xl tracking-tight">Bianco</a>
          <a href="/#order" data-testid="link-checkout-back-menu" className="inline-flex items-center gap-2 font-mono-ui text-[13px] uppercase tracking-[.12em] text-[#f2c486]"><ArrowLeft size={14} />{text.back}</a>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-5 py-10 md:px-10 md:py-16">
        <p className="font-mono-ui text-[13px] uppercase tracking-[.12em] text-[#9b4f2b]">Bianco · Madinah</p>
        <h1 className="mt-3 font-display text-5xl leading-none md:text-7xl">{text.heading}</h1>
        {cartQuery.isLoading ? <p className="mt-10 text-[#795f50]">{localeAr ? 'جارٍ تحميل طلبك…' : 'Loading your order…'}</p> : cartQuery.isError ? (
          <p role="alert" className="mt-10 border border-[#8d4027]/30 p-5 text-[#612c21]">{localeAr ? 'تعذر تحميل السلة. حاول مرة أخرى من القائمة.' : 'Could not load your bag. Please return to the menu and try again.'}</p>
        ) : !cart?.items.length ? (
          <section className="mt-10 border border-[#63372b]/15 bg-[#fff9ef] p-8">
            <p className="font-display text-3xl">{text.empty}</p>
            <a href="/#order" className="mt-5 inline-flex items-center gap-2 border-b border-[#8d4027] pb-1 font-mono-ui text-[13px] uppercase tracking-[.13em] text-[#8d4027]">{text.back}<ArrowLeft size={13} /></a>
          </section>
        ) : sentOrder && sentOrder.updatedAt === cart.updatedAt ? (
          <section data-testid="sent-order" className="mt-10 border border-[#63372b]/15 bg-[#fff9ef] p-6 md:p-8">
            <h2 className="font-display text-3xl">{localeAr ? 'هل أرسلت طلبك عبر واتساب؟' : 'Did you send your order on WhatsApp?'}</h2>
            <p className="mt-3 text-base leading-relaxed text-[#795f50]">{localeAr ? 'يصلنا طلبك بعد أن ترسل الرسالة في واتساب.' : 'We receive your order once you send the message in WhatsApp.'}</p>
            {putCart.isError && <p role="alert" className="mt-3 text-base text-red-900">{localeAr ? 'تعذر إفراغ السلة. حاول مرة أخرى.' : 'Your bag could not be emptied. Please try again.'}</p>}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button type="button" onClick={emptyBag} disabled={putCart.isPending} data-testid="button-order-sent" className="min-h-12 bg-[#5c1712] px-6 text-base font-semibold text-[#fff2df] transition hover:bg-[#7a2b20] disabled:opacity-55">{localeAr ? 'نعم، أفرغ السلة' : 'Yes, empty my bag'}</button>
              <a href={sentOrder.url} data-testid="link-open-whatsapp-again" className="flex min-h-12 items-center justify-center border border-[#5c1712] px-6 text-base font-semibold text-[#5c1712]">{localeAr ? 'افتح واتساب مرة أخرى' : 'Open WhatsApp again'}</a>
              <button type="button" onClick={() => rememberSentOrder(null)} data-testid="button-change-order" className="min-h-12 px-4 text-base font-semibold text-[#5c1712] underline underline-offset-4">{localeAr ? 'تعديل الطلب' : 'Change my order'}</button>
            </div>
          </section>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_390px]">
            <section className="space-y-6">
              <div className="border border-[#63372b]/15 bg-[#fff9ef] p-5 md:p-8">
                <h2 className="font-display text-3xl">{localeAr ? 'طريقة الاستلام' : 'How would you like your order?'}</h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {(['pickup', 'delivery'] as const).map((option) => (
                    <button key={option} type="button" aria-pressed={fulfillment === option} onClick={() => setFulfillment(option)} data-testid={`button-fulfillment-${option}`} className={`min-h-14 border px-4 py-3 text-start font-mono-ui text-[13px] font-bold uppercase tracking-[.12em] transition ${fulfillment === option ? 'border-[#5c1712] bg-[#5c1712] text-[#fff2df]' : 'border-[#744438]/25 text-[#63372b] hover:border-[#5c1712]'}`}>
                      {option === 'pickup' ? text.pickup : text.delivery}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-[#795f50]">{fulfillment === 'pickup' ? text.pickupNote : text.deliveryNote}</p>
              </div>
              {!paymentIntent ? <form className="border border-[#63372b]/15 bg-[#fff9ef] p-5 md:p-8" onSubmit={(event) => {
                event.preventDefault();
                const fields = new FormData(event.currentTarget);
                setPaymentMessage('');
                if (!stripePromise) {
                  const url = whatsappMessage(localeAr ? 'مرحباً بيانكو، أود تقديم طلب.' : "Hello Bianco, I'd like to place an order.", [
                    cart.items.map(({ item, quantity }, index) => `${formatNumber(index + 1, locale)}. ${itemName(item, locale)} × ${formatNumber(quantity, locale)} = ${formatPrice(item.price * quantity, locale)}`).join('\n'),
                    [[text.total, formatPrice(cart.subtotal, locale)]],
                    [
                      [localeAr ? 'طريقة الاستلام' : 'Order type', fulfillment === 'pickup' ? text.pickup : text.delivery],
                      [text.address, fulfillment === 'delivery' ? String(fields.get('address')).trim() : ''],
                      [text.name, String(fields.get('name')).trim()],
                      [text.phone, String(fields.get('phone')).trim()],
                    ],
                    [[text.notes, String(fields.get('notes')).trim()]],
                  ], localeAr ? 'أرجو تأكيد الطلب. شكراً لكم.' : 'Please confirm my order. Thank you.');
                  rememberSentOrder({ url, updatedAt: cart.updatedAt });
                  window.location.assign(url);
                  return;
                }
                createIntent.mutate({ data: {
                  cartId,
                  fulfillment,
                  customerName: String(fields.get('name') ?? ''),
                  phone: String(fields.get('phone') ?? ''),
                  ...(fulfillment === 'delivery' ? { deliveryAddress: String(fields.get('address') ?? '') } : {}),
                  notes: String(fields.get('notes') ?? ''),
                } }, {
                  onSuccess: (intent) => { setPaymentIntent(intent); setPaymentStatus(null); },
                  onError: () => setPaymentMessage(localeAr ? 'تعذر بدء الدفع. حاول مرة أخرى أو اتصل بنا.' : 'Could not start payment. Please try again or call us.'),
                });
              }}>
                <h2 className="font-display text-3xl">{localeAr ? 'بيانات التواصل' : 'Your details'}</h2>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <label className={labelClass}>{text.name}<input className={fieldClass} name="name" autoComplete="name" required /></label>
                  <label className={labelClass}>{text.phone}<input className={fieldClass} name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern={phonePattern} title={localeAr ? 'أدخل رقم جوال صحيحاً' : 'Enter a valid mobile number'} required /></label>
                  {fulfillment === 'delivery' && <label className={`${labelClass} sm:col-span-2`}>{text.address}<textarea className={fieldClass} name="address" autoComplete="street-address" rows={3} required /></label>}
                  <label className={`${labelClass} sm:col-span-2`}>{text.notes}<textarea className={fieldClass} name="notes" rows={2} placeholder={localeAr ? 'حساسية طعام أو طلبات خاصة' : 'Allergies or special requests'} /></label>
                </div>
                <div className="mt-7 border-t border-[#63372b]/15 pt-5">
                  <p className="flex items-center gap-2 font-mono-ui text-[13px] font-bold uppercase tracking-[.13em] text-[#6d4033]">{stripePromise ? <CreditCard size={15} /> : <MessageCircle size={15} />}{text.payment}</p>
                  <p className="mt-3 border border-[#9b4f2b]/20 bg-[#f6eddf] p-4 text-xs leading-relaxed text-[#795f50]">{text.paymentPending}</p>
                  {paymentMessage && <p role="alert" className="mt-3 text-sm text-red-900">{paymentMessage}</p>}
                  <button type="submit" disabled={createIntent.isPending} className="mt-5 flex w-full items-center justify-between bg-[#5c1712] px-5 py-4 text-[13px] font-bold uppercase tracking-[.14em] text-[#fff2df] transition hover:bg-[#7a2b20] disabled:cursor-wait disabled:opacity-55" data-testid="button-continue-to-payment"><span>{createIntent.isPending ? (localeAr ? 'جارٍ تجهيز الدفع…' : 'Preparing secure payment…') : text.continue}</span>{stripePromise ? <CreditCard size={16} /> : <MessageCircle size={16} />}</button>
                </div>
              </form> : stripePromise ? (
                <Elements stripe={stripePromise} options={{ clientSecret: paymentIntent.clientSecret }}>
                  <StripePaymentForm orderId={paymentIntent.orderId} paymentIntentId={paymentIntent.paymentIntentId} locale={locale} onStatus={(status, message) => { setPaymentStatus(status); setPaymentMessage(message ?? ''); }} />
                </Elements>
              ) : <p role="alert" className="border border-red-800/20 bg-red-50 p-4 text-sm text-red-900">{localeAr ? 'مفتاح Stripe العام غير مضبوط.' : 'Stripe publishable key is not configured.'}</p>}
              {paymentStatus && <p role="status" className={`border p-4 text-sm leading-relaxed ${paymentStatus === 'paid' ? 'border-emerald-900/20 bg-emerald-50 text-emerald-900' : paymentStatus === 'failed' ? 'border-red-900/20 bg-red-50 text-red-900' : 'border-amber-900/20 bg-amber-50 text-amber-950'}`} data-testid={`status-payment-${paymentStatus}`}>{paymentMessage || (paymentStatus === 'paid' ? text.paid : paymentStatus === 'failed' ? text.failed : 'Payment is still processing. Check before retrying.')}</p>}
            </section>
            <aside className="h-fit border border-[#63372b]/15 bg-[#fff9ef] p-5 md:p-7">
              <h2 className="font-display text-3xl">{text.summary}</h2>
              <div className="mt-5 divide-y divide-[#63372b]/15">
                {cart.items.map(({ item, quantity }) => <div key={item.id} className="flex justify-between gap-4 py-4 text-sm"><span>{quantity} × {localeAr ? item.nameAr : item.nameEn}</span><span className="shrink-0 text-base font-bold text-[#8d4027]">{formatPrice(item.price * quantity, locale)}</span></div>)}
              </div>
              <div className="mt-3 flex justify-between border-t border-[#63372b]/15 pt-4 text-sm"><span>{text.subtotal}</span><span>{formatPrice(cart.subtotal, locale)}</span></div>
              <div className="mt-3 flex justify-between font-display text-2xl"><span>{text.total}</span><span>{formatPrice(cart.subtotal, locale)}</span></div>
              {fulfillment === 'delivery' && <p className="mt-4 text-[13px] leading-relaxed text-[#795f50]">{text.deliveryFee}</p>}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/order" component={OrderPage} />
        <Route path="/" component={Home} />
        <Route path="/reserve" component={Home} />
        <Route path="/admin"><Suspense fallback={null}><AdminPage /></Suspense></Route>
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <MotionConfig reducedMotion="user"><Router /></MotionConfig>
        </WouterRouter>
       <Toaster />
       </TooltipProvider>
       </QueryClientProvider>
  );
}

export default App;