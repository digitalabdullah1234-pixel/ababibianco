import { type FormEvent, type ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useScroll, type Variants } from 'framer-motion';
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
import {
  getGetCartQueryKey,
  getGetMenuQueryKey,
  type CartResponse,
  type MenuCategory,
  type MenuItem,
  useCreateOrderPaymentIntent,
  useGetCart,
  useGetMenu,
  usePutCart,
  useVerifyOrderPayment,
} from '@workspace/api-client-react';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();
const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
  : null;

const listingUrl = 'https://maps.app.goo.gl/X1aurWpXUuXSdWzP8';
const heroImage = `${import.meta.env.BASE_URL}bianco-hero-user.jpeg`;
const loadingHandImage = `${import.meta.env.BASE_URL}bianco-sabar-hand.png`;
const phoneNumber = '+966 55 994 9069';
const whatsappNumber = '966559949069';
const menuPath = '#order';

type Product = {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  image: string;
  imagePosition?: string;
  note: string;
};

type MenuHighlight = {
  id: string;
  name: string;
  arabicName: string;
  category: string;
  arabicCategory: string;
  image: string;
};

type CartLine = {
  product: Product;
  quantity: number;
};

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
    chooseYour: 'Made for', damage: 'long evenings.', menuIntro: 'The full Bianco menu. Find your dish, then add it to your order.',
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
    reservationFormTitle: 'Book your table online', reservationSend: 'Send booking on WhatsApp', reservationMessage: "Hello Bianco, I'd like to book a table:",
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
    chooseYour: 'نكهاتٌ تُحكى', damage: 'على مهل.', menuIntro: 'قائمة بيانكو كاملة. اختر طبقك وأضفه إلى طلبك.',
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
    reservationFormTitle: 'احجز طاولتك أونلاين', reservationSend: 'أرسل الحجز عبر واتساب', reservationMessage: 'مرحباً بيانكو، أود حجز طاولة:',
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

const productArabic: Record<string, Pick<Product, 'name' | 'description' | 'category' | 'note'>> = {};
const products: Product[] = [];
const menuHighlights: MenuHighlight[] = [];

function productText(product: Product, _locale: Locale) {
  return product;
}

const categories: string[] = [];

const reveal: Variants = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

function formatPrice(value: number, locale: Locale) {
  return locale === 'ar' ? `${new Intl.NumberFormat('ar-SA').format(value)} ر.س` : `${value} SAR`;
}

function ProductCard({
  product,
  onAdd,
  onDetails,
  locale,
  t,
}: {
  product: Product;
  onAdd: (product: Product) => void;
  onDetails: (product: Product) => void;
  locale: Locale;
  t: Translate;
}) {
  const text = productText(product, locale);
  const isDishPhoto = product.image.includes('/menu-dishes/');
  const isCutoutPhoto = isMenuCutoutImage(product.image);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      whileHover={{ y: -7 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      data-testid={`card-product-${product.id}`}
      className="product-card group relative flex min-w-0 flex-col overflow-hidden border border-[#2e2924]/15 bg-[#fbf1df] text-[#241b17] shadow-[0_16px_36px_rgba(38,18,12,.12)]"
    >
      <button type="button" onClick={() => { trackEvent('product_viewed', { product_id: product.id, product_name: product.name, category: product.category }); onDetails(product); }} data-testid={`button-details-${product.id}`} className="focus-ring relative block aspect-square w-full overflow-hidden bg-[#fbf1df] text-start">
        {isDishPhoto ? (
          <img src={product.image} alt={text.name} loading="lazy" style={{ objectPosition: product.imagePosition }} className={`h-full w-full transition duration-700 group-hover:scale-105 ${isCutoutPhoto ? 'object-contain p-4 drop-shadow-[0_16px_18px_rgba(59,27,19,.18)]' : 'object-cover'}`} />
        ) : (
          <div className="menu-card-placeholder h-full w-full px-6 py-5" aria-hidden="true">
            <span className="font-mono-ui text-[11px] uppercase tracking-[.22em] text-[#765044]">Bianco / Madinah</span>
            <span className="mt-10 block max-w-[11rem] font-display text-[2.15rem] leading-[.85] text-[#491d17]">{text.name}</span>
          </div>
        )}
        {!isCutoutPhoto && <div className={`absolute inset-0 ${isDishPhoto ? 'bg-[linear-gradient(180deg,rgba(15,14,13,0),rgba(15,14,13,.68))]' : 'bg-[linear-gradient(180deg,rgba(255,247,229,0),rgba(66,28,20,.08))]'}`} />}
        <span className={`absolute start-4 top-4 border px-2.5 py-1 font-mono-ui text-[11px] uppercase tracking-[.16em] backdrop-blur-sm ${isDishPhoto && !isCutoutPhoto ? 'border-[#f7dfb2]/60 bg-[#241310]/70 text-[#f7dfb2]' : 'border-[#6c3b2d]/25 bg-[#fff3de]/85 text-[#6c3b2d]'}`}>{text.category}</span>
        {isDishPhoto && <span className={`absolute bottom-4 start-4 font-mono-ui text-[11px] uppercase tracking-[.15em] ${isCutoutPhoto ? 'text-[#765b4e]' : 'text-[#fff2df]/80'}`}>{text.note}</span>}
        <span className={`absolute bottom-4 end-4 flex h-8 w-8 translate-y-2 items-center justify-center rounded-full border opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 ${isDishPhoto && !isCutoutPhoto ? 'border-white/40 bg-[#fbf1df] text-[#271510]' : 'border-[#6c3b2d]/25 bg-[#fff3de] text-[#491d17]'}`}><ArrowUpRight size={13} /></span>
      </button>
      <div className="flex flex-1 flex-col justify-between p-5 md:p-5">
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-[#6c3b2d]/15 pb-3">
            <h3 data-testid={`text-product-name-${product.id}`} className="max-w-[12rem] font-display text-[1.85rem] leading-[.88] tracking-[-.025em] text-[#3a211b]">{text.name}</h3>
            <motion.span key={product.price} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} data-testid={`text-product-price-${product.id}`} className="whitespace-nowrap pt-1 font-mono-ui text-[10px] text-[#9b4f2b]">{formatPrice(product.price, locale)}</motion.span>
          </div>
          <p data-testid={`text-product-description-${product.id}`} className="mt-4 max-w-[28rem] text-[13px] leading-[1.55] text-[#765b4e]">{text.description}</p>
        </div>
        <button type="button" onClick={() => onAdd(product)} data-testid={`button-add-${product.id}`} className="focus-ring mt-6 flex w-full items-center justify-between border-t border-[#6c3b2d]/20 pt-4 text-left text-[10px] font-semibold uppercase tracking-[.16em] text-[#5e291f] transition-colors hover:text-[#a34e2e]">
          <span>{t('addOrder')}</span><span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#9b4f2b]/35"><Plus size={14} strokeWidth={1.5} /></span>
        </button>
      </div>
    </motion.article>
  );
}

function MenuHighlights({ locale, t }: { locale: Locale; t: Translate }) {
  const isArabic = locale === 'ar';
  const repeatedDishes = [...menuHighlights, ...menuHighlights];

  return (
    <section aria-labelledby="menu-highlights-heading" className="menu-highlights overflow-hidden border-y border-[#f5eee2]/15 bg-[#530F0C]">
      <div className="mx-auto max-w-[1440px] px-5 py-14 md:px-10 md:py-16">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 id="menu-highlights-heading" className="max-w-[560px] font-display text-5xl leading-[.84] tracking-[-.05em] text-[#fff2df] md:text-7xl">{t('menuGalleryTitle')}</h2>
          </div>
          <p className="max-w-[330px] text-sm leading-relaxed text-[#f4c6ae]">{t('menuGalleryText')}</p>
        </div>
      </div>

      <div className="menu-highlights-window border-y border-[#f5eee2]/15 py-5" aria-label={t('menuGalleryTitle')}>
        <div className="menu-highlights-track flex w-max gap-4 px-5">
          {repeatedDishes.map((dish, index) => {
            const dishName = isArabic ? dish.arabicName : dish.name;
            const category = isArabic ? dish.arabicCategory : dish.category;
            return (
              <figure key={`${dish.id}-${index}`} className="menu-highlight-card group relative w-[230px] shrink-0 overflow-hidden border border-[#f5eee2]/20 bg-[#420b09] md:w-[280px]">
                <div className="aspect-square overflow-hidden">
                  <img src={dish.image} alt={dishName} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#210604]/85 via-transparent to-transparent" />
                </div>
                <figcaption className="absolute inset-x-0 bottom-0 p-4 text-[#fff2df]">
                  <p className="font-mono-ui text-[11px] uppercase tracking-[.17em] text-[#f2b46d]">{category}</p>
                  <p className="mt-1 font-display text-[1.65rem] leading-none">{dishName}</p>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CartDrawer({
  cart,
  subtotal,
  onClose,
  onUpdateQuantity,
  onRemove,
  locale,
  t,
}: {
  cart: CartLine[];
  subtotal: number;
  onClose: () => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  locale: Locale;
  t: Translate;
}) {
  const orderMessage = cart.length
    ? `${t('pickupMessage')}\n${cart.map(({ product, quantity }) => `${quantity} × ${productText(product, locale).name}`).join('\n')}\n${t('estimatedTotal')}: ${formatPrice(subtotal, locale)}`
    : t('emptyOrderMessage');
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(orderMessage)}`;
  const drawerX = locale === 'ar' ? '-100%' : '100%';

  return (
    <AnimatePresence>
      <motion.div key="cart-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-[#080706]/75 backdrop-blur-[3px]" onClick={onClose} data-testid="overlay-cart" />
      <motion.aside key="cart-panel" initial={{ x: drawerX }} animate={{ x: 0 }} exit={{ x: drawerX }} transition={{ type: 'spring', damping: 30, stiffness: 260 }} onClick={(event) => event.stopPropagation()} data-testid="panel-cart" className={`fixed inset-y-0 z-[70] flex w-full max-w-[475px] flex-col bg-[#1a1210] text-[#f5eee2] shadow-2xl ${locale === 'ar' ? 'left-0 border-r border-white/[.13]' : 'right-0 border-l border-white/[.13]'}`}>
        <div className="flex items-center justify-between border-b border-white/[.12] px-5 py-5 md:px-7">
          <div><p className="font-mono-ui text-[11px] uppercase tracking-[.22em] text-[#f2b46d]">{t('cartEyebrow')}</p><h2 data-testid="text-cart-heading" className="mt-1 font-display text-4xl leading-none">{t('cartTitle')}</h2></div>
          <button type="button" onClick={onClose} aria-label={t('closeCart')} data-testid="button-close-cart" className="focus-ring rounded-full border border-white/15 p-2.5 text-[#c4b7a9] transition hover:border-[#f2b46d] hover:text-[#f2b46d]"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 md:px-7">
          {cart.length === 0 ? (
              <div data-testid="empty-cart" className="flex min-h-[52vh] flex-col items-center justify-center text-center">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#f2b46d]/35 text-[#f2b46d]"><ShoppingBag size={24} strokeWidth={1.2} /></div>
              <p className="font-display text-3xl">{t('emptyTitle')}</p>
              <p className="mt-3 max-w-[250px] text-sm leading-relaxed text-[#a9a097]">{t('emptyText')}</p>
              <button type="button" onClick={onClose} data-testid="button-empty-cart-browse" className="mt-8 border-b border-[#e8c78e] pb-1 font-mono-ui text-[10px] uppercase tracking-[.18em] text-[#e8c78e]">{t('browseMenu')}</button>
            </div>
          ) : (
            <div className="space-y-1">
              <p data-testid="text-cart-count" className="mb-5 font-mono-ui text-[10px] uppercase tracking-[.16em] text-[#a9a097]">{cart.reduce((sum, line) => sum + line.quantity, 0)} {t('itemsDelivery')}</p>
              {cart.map(({ product, quantity }) => (
                <motion.div layout key={product.id} data-testid={`row-cart-${product.id}`} className="flex gap-4 border-t border-white/[.11] py-5">
                  {product.image.includes('/menu-dishes/') ? <img src={product.image} alt="" className={`h-20 w-20 shrink-0 ${isMenuCutoutImage(product.image) ? 'bg-[#fbf1df] object-contain p-1' : 'object-cover opacity-80'}`} style={{ objectPosition: product.imagePosition }} /> : <div className="menu-card-placeholder h-20 w-20 shrink-0" aria-hidden="true" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3"><p className="font-display text-2xl leading-none">{productText(product, locale).name}</p><button type="button" onClick={() => onRemove(product.id)} aria-label={`${t('remove')} ${productText(product, locale).name}`} data-testid={`button-remove-${product.id}`} className="text-[#8f867c] transition hover:text-[#e8c78e]"><Trash2 size={15} /></button></div>
                    <p className="mt-2 font-mono-ui text-[10px] text-[#e8c78e]">{formatPrice(product.price, locale)}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center border border-white/[.16]">
                        <button type="button" onClick={() => onUpdateQuantity(product.id, -1)} aria-label={`${t('decrease')} ${productText(product, locale).name}`} data-testid={`button-decrease-${product.id}`} className="p-2 text-[#c6bdb2] transition hover:text-[#e8c78e]"><Minus size={13} /></button>
                        <motion.span key={quantity} initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} data-testid={`text-quantity-${product.id}`} className="min-w-8 text-center font-mono-ui text-[11px]">{quantity}</motion.span>
                        <button type="button" onClick={() => onUpdateQuantity(product.id, 1)} aria-label={`${t('increase')} ${productText(product, locale).name}`} data-testid={`button-increase-${product.id}`} className="p-2 text-[#c6bdb2] transition hover:text-[#e8c78e]"><Plus size={13} /></button>
                      </div>
                      <span data-testid={`text-line-total-${product.id}`} className="font-mono-ui text-[11px] text-[#efe8dc]">{formatPrice(product.price * quantity, locale)}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-white/[.12] bg-[#1c1917] px-5 py-5 md:px-7">
          <div className="flex items-center justify-between"><span className="font-mono-ui text-[10px] uppercase tracking-[.16em] text-[#a9a097]">{t('estimatedSubtotal')}</span><motion.span key={subtotal} initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} data-testid="text-cart-subtotal" className="font-display text-3xl">{formatPrice(subtotal, locale)}</motion.span></div>
          <a href={cart.length ? '/order' : undefined} aria-disabled={!cart.length} onClick={() => { if (cart.length > 0) trackEvent('checkout_started', { method: 'website', item_count: cart.reduce((sum, line) => sum + line.quantity, 0), subtotal }); }} data-testid="link-checkout-page" className={`mt-5 flex items-center justify-between bg-[#e8c78e] px-5 py-4 text-[11px] font-semibold uppercase tracking-[.14em] text-[#171513] transition hover:bg-[#f0d7a9] ${cart.length === 0 ? 'pointer-events-none opacity-40' : ''}`}><span>{t('reviewCheckout')}</span><ArrowUpRight size={16} /></a>
          <a href={`tel:${phoneNumber.replace(/\s/g, '')}`} onClick={() => trackEvent('phone_order_intent', { item_count: cart.reduce((sum, line) => sum + line.quantity, 0), subtotal })} data-testid="link-checkout-call" className="mt-3 flex items-center justify-center gap-2 py-2 text-[10px] uppercase tracking-[.15em] text-[#a9a097] transition hover:text-[#e8c78e]"><Phone size={13} /> {t('preferCall')} {phoneNumber}</a>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}

function ProductDetailModal({ product, onClose, onAdd, locale, t }: { product: Product; onClose: () => void; onAdd: (product: Product) => void; locale: Locale; t: Translate }) {
  const text = productText(product, locale);
  const isDishPhoto = product.image.includes('/menu-dishes/');
  const isCutoutPhoto = isMenuCutoutImage(product.image);
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[80] flex items-center justify-center bg-[#080706]/80 p-4 backdrop-blur-sm" data-testid="modal-product-backdrop">
        <motion.div initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} onClick={(event) => event.stopPropagation()} className="relative grid w-full max-w-[880px] overflow-hidden border border-white/[.14] bg-[#1a1816] md:grid-cols-[.9fr_1.1fr]" data-testid={`modal-product-${product.id}`}>
          <div className={`relative min-h-[290px] md:min-h-[520px] ${isCutoutPhoto ? 'bg-[#f1e5d2]' : ''}`}>{isDishPhoto ? <img src={product.image} alt={text.name} className={`absolute inset-0 h-full w-full ${isCutoutPhoto ? 'object-contain p-8' : 'object-cover opacity-80'}`} style={{ objectPosition: product.imagePosition }} /> : <div className="menu-card-placeholder absolute inset-0 p-6"><span className="font-mono-ui text-[11px] uppercase tracking-[.22em] text-[#765044]">Bianco / in the room</span><span className="mt-10 block max-w-[12rem] font-display text-5xl leading-[.85] text-[#491d17]">{text.name}</span></div>}{!isCutoutPhoto && <div className="absolute inset-0 bg-gradient-to-t from-[#171513] via-transparent to-transparent" />}<span className={`absolute bottom-5 start-5 font-mono-ui text-[11px] uppercase tracking-[.18em] ${isCutoutPhoto ? 'text-[#6c3b2d]' : 'text-[#e8c78e]'}`}>{text.category} · {text.note}</span></div>
          <div className="flex flex-col justify-between p-6 md:p-10"><button type="button" onClick={onClose} aria-label={t('closeDetails')} data-testid="button-close-product-modal" className="absolute end-4 top-4 rounded-full border border-white/15 p-2 text-[#c6bdb2] transition hover:border-[#e8c78e] hover:text-[#e8c78e]"><X size={17} /></button><div><p className="font-mono-ui text-[10px] uppercase tracking-[.22em] text-[#e8c78e]">{t('kitchen')}</p><h2 data-testid={`text-modal-name-${product.id}`} className="mt-5 max-w-[380px] font-display text-6xl leading-[.88] tracking-[-.03em] text-[#efe8dc]">{text.name}</h2><p data-testid={`text-modal-description-${product.id}`} className="mt-7 max-w-[390px] text-base leading-relaxed text-[#b8afa5]">{text.description}</p></div><div className="mt-12"><p data-testid={`text-modal-price-${product.id}`} className="font-mono-ui text-xs text-[#e8c78e]">{formatPrice(product.price, locale)}</p><button type="button" onClick={() => { onAdd(product); onClose(); }} data-testid={`button-modal-add-${product.id}`} className="mt-5 flex w-full items-center justify-between bg-[#e8c78e] px-5 py-4 text-[11px] font-semibold uppercase tracking-[.16em] text-[#171513] transition hover:bg-[#f0d7a9]"><span>{t('addOrder')}</span><Plus size={16} /></button></div></div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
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
            <button type="button" onClick={() => setIsPaused((paused) => !paused)} aria-controls="menu-highlights-track" aria-label={isPaused ? t('playGallery') : t('pauseGallery')} className="focus-ring shrink-0 border border-[#e8bd82]/50 px-3 py-2 font-mono-ui text-[11px] uppercase tracking-[.16em] text-[#e8bd82] transition hover:bg-[#e8bd82] hover:text-[#351e19]">
              {isPaused ? t('playGallery') : t('pauseGallery')}
            </button>
          </div>
        </div>
      </div>
      <div className="menu-highlights-window border-y border-[#f5eee2]/15 py-5" aria-label={t('menuGalleryTitle')}>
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

function AllergenIcons({ list, locale, large = false }: { list: Allergen[]; locale: Locale; large?: boolean }) {
  return (
    <ul className={large ? 'grid grid-cols-5 gap-x-1 gap-y-5 md:flex md:gap-x-8' : 'flex flex-wrap gap-x-3.5 gap-y-2.5'}>
      {list.map((key) => (
        <li key={key} className={`flex flex-col items-center gap-1.5 text-center font-medium leading-tight ${large ? 'text-[12px] md:text-[14px]' : 'text-[12px]'}`}>
          <AllergenIcon name={key} className={large ? 'h-10 w-10' : 'h-7 w-7'} />
          {allergens[key][locale]}
        </li>
      ))}
    </ul>
  );
}

function ItemAllergens({ itemId, locale, t }: { itemId: string; locale: Locale; t: Translate }) {
  const list = itemAllergens[itemId];
  if (list && !list.length) return null;
  return (
    <div data-testid={`allergens-${itemId}`} className="mt-3 text-[13px]">
      {list ? <><p className="mb-2">{t('contains')}</p><AllergenIcons list={list} locale={locale} /></> : <p>{t('allergenAsk')}</p>}
    </div>
  );
}

function ApiMenuItem({
  item,
  category,
  locale,
  t,
  onAdd,
  onDetails,
}: {
  item: MenuItem;
  category: MenuCategory;
  locale: Locale;
  t: Translate;
  onAdd: (item: MenuItem) => void;
  onDetails: (item: MenuItem) => void;
}) {
  const image = menuImage(item.imagePath);
  const isCutoutPhoto = isMenuCutoutImage(image);
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} data-testid={`card-menu-item-${item.id}`} className="group grid grid-cols-[104px_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-[#63372b]/16 py-5 sm:grid-cols-[136px_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
      <button type="button" onClick={() => onDetails(item)} data-testid={`button-menu-details-${item.id}`} className={`focus-ring relative aspect-square self-start overflow-hidden text-start ${isCutoutPhoto ? 'bg-transparent' : 'bg-[#ead7bd]'}`}>
        {image ? <img src={image} alt={itemName(item, locale)} loading="lazy" className={`h-full w-full transition duration-700 group-hover:scale-105 ${isCutoutPhoto ? 'object-contain p-1.5 drop-shadow-[0_8px_10px_rgba(59,27,19,.16)]' : 'object-cover'}`} /> : <div className="menu-image-empty h-full w-full p-3" aria-hidden="true"><span className="font-mono-ui text-[11px] uppercase tracking-[.18em] text-[#814331]">Bianco</span><span className="mt-4 block font-display text-xl leading-none text-[#612c21]">{itemName(item, locale)}</span></div>}
      </button>
      <button type="button" onClick={() => onDetails(item)} data-testid={`button-menu-copy-${item.id}`} className="focus-ring text-start">
        <p className="font-mono-ui text-[11px] uppercase tracking-[.16em] text-[#9b4f2b]">{locale === 'ar' ? category.titleAr : category.titleEn}{item.featured ? ` · ${t('featured')}` : ''}</p>
        <h3 className="mt-2 font-display text-[1.8rem] leading-[.9] tracking-[-.025em] text-[#351e19]">{itemName(item, locale)}</h3>
        <p className="mt-2 max-w-[35rem] text-[13px] leading-[1.45] text-[#67473c]">{itemDescription(item, locale)}</p>
        {item.calories !== null && <p className="mt-2 font-mono-ui text-[11px] uppercase tracking-[.1em] text-[#7d5a4b]">{item.calories} kcal</p>}
        <div className="text-[#5e3a2f]"><ItemAllergens itemId={item.id} locale={locale} t={t} /></div>
      </button>
      <div className="col-start-2 flex items-center justify-between gap-3 sm:col-start-auto sm:flex-col sm:items-end">
        <span className="whitespace-nowrap text-[1.3rem] font-bold leading-none text-[#8c4028]">{formatPrice(item.price, locale)}</span>
        <button type="button" onClick={() => onAdd(item)} data-testid={`button-menu-add-${item.id}`} className="focus-ring flex min-h-11 items-center gap-2 border border-[#8d4a32]/35 px-3 py-2 font-mono-ui text-[11px] font-bold uppercase tracking-[.12em] text-[#612c21] transition hover:border-[#612c21] hover:bg-[#612c21] hover:text-[#f8ead6]"><Plus size={13} /> {t('addOrder')}</button>
      </div>
    </motion.article>
  );
}

function ApiMenuDetailModal({ item, category, onClose, onAdd, locale, t }: { item: MenuItem; category?: MenuCategory; onClose: () => void; onAdd: (item: MenuItem) => void; locale: Locale; t: Translate }) {
  const image = menuImage(item.imagePath);
  const isCutoutPhoto = isMenuCutoutImage(image);
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[80] flex items-center justify-center bg-[#080706]/80 p-4 backdrop-blur-sm" data-testid="modal-menu-backdrop">
        <motion.div initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} onClick={(event) => event.stopPropagation()} className="relative grid max-h-[90vh] w-full max-w-[860px] overflow-y-auto border border-white/[.14] bg-[#1a1816] md:grid-cols-[.9fr_1.1fr]" data-testid={`modal-menu-item-${item.id}`}>
          <div className={`relative min-h-[270px] md:min-h-[480px] ${isCutoutPhoto ? 'bg-[#f1e5d2]' : ''}`}>{image ? <img src={image} alt={itemName(item, locale)} className={`absolute inset-0 h-full w-full ${isCutoutPhoto ? 'object-contain p-8' : 'object-cover opacity-80'}`} /> : <div className="menu-image-empty absolute inset-0 p-6"><span className="font-mono-ui text-[11px] uppercase tracking-[.22em] text-[#765044]">Bianco / {locale === 'ar' ? 'من المطبخ' : 'from the kitchen'}</span><span className="mt-10 block max-w-[12rem] font-display text-5xl leading-[.85] text-[#491d17]">{itemName(item, locale)}</span></div>}{!isCutoutPhoto && <div className="absolute inset-0 bg-gradient-to-t from-[#171513] via-transparent to-transparent" />}</div>
          <div className="flex flex-col justify-between p-6 md:p-10"><button type="button" onClick={onClose} aria-label={t('closeDetails')} data-testid="button-close-menu-modal" className="absolute end-4 top-4 z-10 rounded-full border border-white/30 bg-[#1a1816] p-3 text-[#f5eee2] transition hover:border-[#e8c78e] hover:text-[#e8c78e]"><X size={17} /></button><div><p className="font-mono-ui text-[10px] uppercase tracking-[.22em] text-[#e8c78e]">{category ? (locale === 'ar' ? category.titleAr : category.titleEn) : t('kitchen')}</p><h2 className="mt-5 max-w-[380px] font-display text-6xl leading-[.88] tracking-[-.03em] text-[#efe8dc]">{itemName(item, locale)}</h2><p className="mt-7 max-w-[390px] text-base leading-relaxed text-[#b8afa5]">{itemDescription(item, locale)}</p>{item.calories !== null && <p className="mt-4 font-mono-ui text-[10px] uppercase tracking-[.14em] text-[#9c8f84]">{item.calories} kcal</p>}<div className="text-[#efe0ca]"><ItemAllergens itemId={item.id} locale={locale} t={t} /></div></div><div className="mt-12"><p className="text-[1.9rem] font-bold leading-none text-[#e8c78e]">{formatPrice(item.price, locale)}</p><button type="button" onClick={() => { onAdd(item); onClose(); }} data-testid={`button-modal-menu-add-${item.id}`} className="mt-5 flex w-full items-center justify-between bg-[#e8c78e] px-5 py-4 text-[11px] font-semibold uppercase tracking-[.16em] text-[#171513] transition hover:bg-[#f0d7a9]"><span>{t('addOrder')}</span><Plus size={16} /></button></div></div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function MenuNotice({ kind, t, onRetry }: { kind: 'loading' | 'error' | 'empty'; t: Translate; onRetry?: () => void }) {
  if (kind === 'loading') return <div className="grid gap-4 md:grid-cols-2" aria-label={t('loadingMenu')}><div className="menu-skeleton h-40" /><div className="menu-skeleton h-40" /><div className="menu-skeleton h-40" /></div>;
  if (kind === 'error') return <div role="alert" data-testid="status-menu-error" className="border border-[#8d4a32]/25 bg-[#f6ead8] p-8 text-[#612c21]"><p className="font-display text-3xl">{t('menuError')}</p><p className="mt-2 text-sm text-[#765044]">{t('menuErrorText')}</p>{onRetry && <button type="button" onClick={onRetry} data-testid="button-menu-retry" className="mt-5 border-b border-[#612c21] pb-1 font-mono-ui text-[10px] uppercase tracking-[.15em]">{t('retry')}</button>}</div>;
  return <div data-testid="status-menu-empty" className="border border-dashed border-[#8d4a32]/30 bg-[#f6ead8] p-10 text-center"><p className="font-display text-4xl text-[#612c21]">{t('menuEmpty')}</p><p className="mt-2 text-sm text-[#765044]">{t('menuEmptyText')}</p></div>;
}

function ApiBasketTray({ cart, locale, t, trayOpen, onToggle, onUpdate, mutationError, cartError, whatsappUrl }: { cart: CartResponse | undefined; locale: Locale; t: Translate; trayOpen: boolean; onToggle: () => void; onUpdate: (itemId: string, delta: number) => void; mutationError: boolean; cartError: boolean; whatsappUrl: string }) {
  const cartCount = cart?.items.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const subtotal = cart?.subtotal ?? 0;
  return (
    <motion.div initial={{ y: 170, scaleX: 0.72, scaleY: 1.25 }} animate={{ y: 0, scaleX: 1, scaleY: 1 }} exit={{ y: 170, transition: { duration: 0.28, ease: 'easeIn' } }} transition={{ type: 'spring', stiffness: 330, damping: 15, mass: 0.9 }} className="fixed inset-x-3 bottom-3 z-40 origin-bottom lg:inset-x-0 lg:bottom-5 lg:mx-auto lg:w-[min(680px,calc(100vw-80px))]" data-testid="menu-tray">
      {trayOpen && <div className="tray-panel mb-3 max-h-[58vh] overflow-y-auto border border-[#c98b5d]/40 bg-[#2a1714] p-4 text-left shadow-[0_18px_60px_rgba(38,14,10,.32)] sm:p-5" dir={locale === 'ar' ? 'rtl' : 'ltr'} data-testid="tray-panel">
        <div className="mb-2 flex items-center justify-between border-b border-[#edc9aa]/15 pb-3"><div><p className="font-mono-ui text-[11px] uppercase tracking-[.2em] text-[#dba16f]">{t('cartEyebrow')}</p><p className="mt-1 font-display text-2xl text-[#f3dfca]">{t('cartTitle')} <span className="font-mono-ui text-[10px] text-[#a98575]">· {cartCount}</span></p></div><button type="button" aria-label={t('trayClose')} onClick={onToggle} data-testid="button-tray-close" className="focus-ring text-[#dba16f]"><ChevronDown size={17} /></button></div>
        {mutationError && <p role="alert" data-testid="status-cart-mutation-error" className="border border-[#e8bd82]/30 bg-[#491511] px-3 py-2 text-xs text-[#f5d3b5]">{t('cartUpdateError')}</p>}
        {cartError ? <div role="alert" data-testid="status-cart-error" className="py-8 text-center"><ShoppingBag className="mx-auto mb-3 text-[#dba16f]" size={24} /><p className="font-display text-2xl text-[#f3dfca]">{t('cartError')}</p></div> : !cart ? <div className="space-y-3 py-6"><div className="menu-skeleton h-14" /><div className="menu-skeleton h-14" /></div> : cart.items.length ? cart.items.map(({ item, quantity }) => <div key={item.id} className="flex items-center gap-3 border-b border-[#edc9aa]/10 py-3"><div className="h-12 w-12 shrink-0 overflow-hidden bg-[#5b2921]">{menuImage(item.imagePath) ? <img src={menuImage(item.imagePath)!} alt="" className="h-full w-full object-cover opacity-90" /> : <span className="block p-2 font-display text-xs text-[#f3dfca]">{itemName(item, locale)}</span>}</div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><p className="truncate font-display text-xl text-[#f3dfca]">{itemName(item, locale)}</p><span className="whitespace-nowrap text-[1.05rem] font-bold text-[#f0bd8f]">{formatPrice(item.price * quantity, locale)}</span></div><div className="mt-2 flex items-center gap-2"><button type="button" aria-label={`${t('decrease')} ${itemName(item, locale)}`} onClick={() => onUpdate(item.id, -1)} data-testid={`button-tray-decrease-${item.id}`} className="focus-ring border border-[#edc9aa]/25 p-2.5 text-[#dba16f]"><Minus size={14} /></button><span className="w-5 text-center font-mono-ui text-[10px] text-[#f3dfca]" data-testid={`text-tray-quantity-${item.id}`}>{quantity}</span><button type="button" aria-label={`${t('increase')} ${itemName(item, locale)}`} onClick={() => onUpdate(item.id, 1)} data-testid={`button-tray-increase-${item.id}`} className="focus-ring border border-[#edc9aa]/25 p-2.5 text-[#dba16f]"><Plus size={14} /></button></div></div></div>) : <div data-testid="empty-cart" className="py-8 text-center"><ShoppingBag className="mx-auto mb-3 text-[#dba16f]" size={24} /><p className="font-display text-2xl text-[#f3dfca]">{t('emptyNow')}</p><p className="mt-2 text-sm text-[#c39b83]">{t('emptySummary')}</p></div>}
        {cartCount > 0 && <><div className="flex items-center justify-between border-t border-[#edc9aa]/15 pt-4 text-[#f3dfca]"><span className="font-mono-ui text-[11px] uppercase tracking-[.12em] text-[#c39b83]">{t('subtotal')}</span><span className="font-display text-2xl">{formatPrice(subtotal, locale)}</span></div><a href="/order" onClick={() => trackEvent('checkout_started', { method: 'website', item_count: cartCount, subtotal })} className="focus-ring mt-4 flex items-center justify-between bg-[#5d1d18] px-4 py-3 font-mono-ui text-[11px] font-bold uppercase tracking-[.12em] text-[#f8e4cc] transition hover:bg-[#7a2b20]" data-testid="tray-checkout-link"><span>{t('checkout')}</span><ArrowUpRight size={13} /></a></>}
      </div>}
      <div className="flex items-center gap-2 border border-[#dba16f]/70 bg-[#dba16f] p-2 ps-3 text-[#2a1411] shadow-[0_12px_40px_rgba(0,0,0,.3)]" dir={locale === 'ar' ? 'rtl' : 'ltr'}><motion.span key={cartCount} initial={{ rotate: -22, scale: 1.45 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 9 }}><ShoppingBag size={17} strokeWidth={1.7} /></motion.span><div className="min-w-0 flex-1"><p className="font-mono-ui text-[11px] font-bold uppercase sm:tracking-[.14em]">{cartCount ? `${cartCount} · ${t('cartTitle')}` : t('tableOpen')}</p>{cartCount > 0 && <p className="text-[15px] font-bold text-[#4a1f15]"><span className="hidden font-normal sm:inline">{t('estimatedSubtotal')} · </span>{formatPrice(subtotal, locale)}</p>}</div><button type="button" onClick={onToggle} data-testid="button-open-tray" aria-expanded={trayOpen} className="focus-ring flex items-center gap-1 border border-[#5c281d]/35 px-2.5 py-2 font-mono-ui text-[11px] uppercase tracking-[.12em]">{trayOpen ? t('trayClose') : t('trayOpen')} <ChevronDown size={12} className={trayOpen ? '' : 'rotate-180'} /></button><a href={cartCount ? '/order' : undefined} onClick={() => cartCount && trackEvent('checkout_started', { method: 'website', item_count: cartCount, subtotal })} aria-disabled={!cartCount} data-testid="button-tray-checkout" className={`focus-ring flex items-center gap-1 bg-[#5d1d18] px-2.5 py-2 font-mono-ui text-[11px] font-bold uppercase tracking-[.08em] text-[#f8e4cc] transition hover:bg-[#7a2b20] ${cartCount ? '' : 'pointer-events-none opacity-35'}`}><span>{t('checkout')}</span><ArrowUpRight size={12} /></a></div>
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
  const label = 'mb-2 block font-mono-ui text-[11px] font-bold uppercase tracking-[.14em] text-[#795143]';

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
              <p className="font-mono-ui text-[11px] uppercase tracking-[.13em] text-[#f2b46d]">{t('reservationCallTitle')}</p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/80">{t('reservationCallText')}</p>
              <a href={`tel:${phoneNumber.replace(/\s/g, '')}`} onClick={() => trackEvent('reservation_call_intent', { location: 'section' })} data-testid="link-reservation-call" className="focus-ring mt-5 flex min-h-12 items-center justify-between gap-3 border border-[#f2c486]/70 bg-[#f2c486] px-4 py-3 text-[10px] font-bold uppercase tracking-[.13em] text-[#3b1510] transition-colors hover:bg-[#fff2df]">
                <span>{t('reservationPhoneCta')}</span><span dir="ltr" className="whitespace-nowrap">{phoneNumber}</span><Phone size={15} aria-hidden="true" />
              </a>
              <p className="mt-3 font-mono-ui text-[11px] uppercase tracking-[.1em] text-white/50">{t('openDaily')}</p>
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
              const lines = [
                t('reservationMessage'),
                `${t('reservationName')}: ${value('name')}`,
                `${t('reservationMobile')}: ${value('mobile')}`,
                `${t('reservationDate')}: ${value('date')}`,
                `${t('reservationTime')}: ${value('time')}`,
                `${t('reservationGuests')}: ${value('guests')}`,
                `${t('reservationTables')}: ${value('tables')}`,
                occasion ? `${t('reservationOccasion')}: ${occasion}` : '',
                value('notes') ? `${t('reservationNotes')}: ${value('notes')}` : '',
              ].filter(Boolean);
              window.location.assign(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`);
            }} aria-describedby="reservation-preview-note" className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="reservation-name">{t('reservationName')}</label><input className={fields} id="reservation-name" name="name" type="text" autoComplete="name" required data-testid="input-reservation-name" /></div>
              <div><label className={label} htmlFor="reservation-mobile">{t('reservationMobile')}</label><input className={fields} id="reservation-mobile" name="mobile" type="tel" autoComplete="tel" inputMode="tel" required data-testid="input-reservation-mobile" /></div>
              <div><label className={label} htmlFor="reservation-date">{t('reservationDate')}</label><input className={fields} id="reservation-date" name="date" type="date" min={minDate} required data-testid="input-reservation-date" /></div>
              <div><label className={label} htmlFor="reservation-time">{t('reservationTime')}</label><input className={fields} id="reservation-time" name="time" type="time" required data-testid="input-reservation-time" /></div>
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
                <p id="reservation-party-hint" className="mt-2 text-[10px] leading-relaxed text-[#795f50]">{t('reservationPartyHint')}</p>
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
                  <p id="reservation-occasion-hint" className="mt-2 text-[10px] text-[#795f50]">{t('reservationOccasionRequired')}</p>
                </div>
              )}
              <div className="sm:col-span-2"><label className={label} htmlFor="reservation-notes">{t('reservationNotes')}</label><textarea className={`${fields} min-h-24 resize-y`} id="reservation-notes" name="notes" placeholder={t('reservationNotesHint')} data-testid="input-reservation-notes" /></div>
              <div className="sm:col-span-2">
                <button type="submit" data-testid="button-reservation-send" className="focus-ring flex min-h-14 w-full items-center justify-between gap-3 bg-[#5c1712] px-5 py-4 text-[13px] font-bold uppercase tracking-[.1em] text-[#fff2df] transition-colors hover:bg-[#7a2b20]"><span>{t('reservationSend')}</span><MessageCircle size={18} aria-hidden="true" /></button>
                <p id="reservation-preview-note" data-testid="text-reservation-preview-note" className="mt-3 text-center text-[11px] leading-relaxed text-[#795f50]">{t('reservationFormNote')}</p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

const tourStops = ['Entrance', 'Hall', 'Table', 'Food', 'Celebration'];
// Shown uncropped, over a blurred copy that fills any space at the sides.
const wholePhotos = ['Entrance', 'Hall'];
// Raise v when a photo changes: browsers keep the old file for hours.
const tourPhoto = (stop: string) => `${import.meta.env.BASE_URL}tour/${stop.toLowerCase()}.webp?v=2`;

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
      <div className="sticky top-0 mx-auto flex h-[100svh] max-w-[1440px] flex-col gap-5 px-5 pb-8 pt-[90px] md:px-10 lg:grid lg:grid-cols-[1fr_auto] lg:gap-16 lg:pb-12 lg:pt-[116px]">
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
          <button type="button" onClick={onReserve} data-testid="button-tour-reserve" className="focus-ring hidden w-fit border border-[#f2c486] bg-[#f2c486] px-8 py-4 text-[.8rem] font-semibold uppercase tracking-[.2em] text-[#3b1510] transition-colors hover:bg-[#fff8ed] lg:block">{t('reserve')}</button>
        </div>
        <div className="relative order-2 min-h-0 flex-1 lg:order-none lg:me-10 lg:aspect-[3/4] lg:h-[calc(100svh-164px)] lg:flex-none">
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
        <div className="mt-2 flex w-full max-w-[340px] items-center justify-between font-mono-ui text-[11px] uppercase tracking-[.3em] text-white/55">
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
  const cartQuery = useGetCart(cartId, { query: { queryKey: getGetCartQueryKey(cartId) } });
  const putCart = usePutCart();
  const menuCategories = useMemo(() => orderedCategories(menuQuery.data?.categories ?? []).filter((category) => orderedItems(category).length > 0), [menuQuery.data]);
  const activeCategory = selectedCategory === 'all' ? undefined : menuCategories.find((category) => category.id === selectedCategory);
  const isAllMenu = selectedCategory === 'all' || !activeCategory;
  const visibleItems = activeCategory ? orderedItems(activeCategory) : [];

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
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTrayOpen(false);
        setSelectedProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Waits for the menu: it sets the page height, so scrolling earlier lands in the wrong place.
  const menuSettled = !isLoading && !menuQuery.isLoading;
  useLayoutEffect(() => {
    if (!menuSettled) return;
    if (savedView) {
      window.history.scrollRestoration = 'manual';
      window.scrollTo({ top: savedView.y, behavior: 'instant' });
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

  const saveCart = (items: { itemId: string; quantity: number }[]) => {
    setCartMutationError(false);
    putCart.mutate({ cartId, data: { items } }, {
      onSuccess: (nextCart) => reactQueryClient.setQueryData(getGetCartQueryKey(cartId), nextCart),
      onError: () => setCartMutationError(true),
    });
  };

  const addToCart = (item: MenuItem) => {
    const items = cart?.items.map(({ item: cartItem, quantity }) => ({ itemId: cartItem.id, quantity })) ?? [];
    const existing = items.find((line) => line.itemId === item.id);
    const nextItems = existing ? items.map((line) => line.itemId === item.id ? { ...line, quantity: Math.min(99, line.quantity + 1) } : line) : [...items, { itemId: item.id, quantity: 1 }];
    saveCart(nextItems);
    trackEvent('product_added_to_bag', { product_id: item.id, product_name: item.nameEn, price: item.price });
    setTrayOpen(true);
  };

  const updateQuantity = (id: string, delta: number) => {
    if (!cart) return;
    const nextItems = cart.items.flatMap(({ item, quantity }) => item.id === id ? (quantity + delta > 0 ? [{ itemId: item.id, quantity: Math.min(99, quantity + delta) }] : []) : [{ itemId: item.id, quantity }]);
    saveCart(nextItems);
  };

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
            <button type="button" onClick={() => setLocale(isArabic ? 'en' : 'ar')} data-testid="button-language" aria-label={isArabic ? 'Switch to English' : 'التبديل إلى العربية'} className="site-header-language focus-ring min-w-10 border px-2.5 py-2.5 text-center text-[.7rem] font-semibold transition">{isArabic ? 'EN' : 'عر'}</button>
            <nav dir="ltr" className={`${menuOpen ? 'site-header-mobile-open absolute left-0 right-0 top-[74px] flex flex-col border-b px-6 pb-7 pt-6 shadow-xl' : 'site-header-mobile-closed hidden'} site-header-nav gap-6 text-[11px] uppercase tracking-[.2em] ${isArabic ? 'text-right' : 'text-left'} md:static md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0 md:shadow-none`} aria-label={t('menu')}>
              <a href={menuPath} onClick={closeMenu} data-testid="link-nav-order" className="line-link site-header-link transition">{t('menu')}</a>
              <a href={listingUrl} target="_blank" rel="noreferrer" data-testid="link-nav-maps" className="line-link site-header-link transition">{t('maps')} <ArrowUpRight className="ms-1 inline" size={12} /></a>
              <button type="button" onClick={() => { closeMenu(); openReservation('nav_mobile'); }} data-testid="button-nav-reserve-mobile" className="site-header-reserve mt-2 flex items-center justify-between border px-5 py-3.5 text-[.68rem] uppercase tracking-[.26em] md:hidden"><span>{t('callForTable')}</span><Phone size={13} strokeWidth={1.6} /></button>
            </nav>
            <button type="button" onClick={() => openReservation('nav')} data-testid="button-nav-reserve" className="site-header-reserve focus-ring hidden border px-4 py-2.5 text-[.64rem] uppercase tracking-[.24em] md:inline-flex">{t('reserve')}</button>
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
                <a href={menuPath} onClick={() => trackEvent('order_started', { location: 'hero' })} data-testid="link-hero-order" className="quiet-hero-cta quiet-hero-cta-main focus-ring inline-flex w-full items-center justify-center gap-3 border px-8 py-4 text-[.8rem] font-semibold uppercase tracking-[.2em] sm:w-auto">{t('viewMenu')} <ChevronDown size={15} strokeWidth={1.8} /></a>
                <button type="button" onClick={() => openReservation('hero')} data-testid="button-hero-reserve" className="quiet-hero-cta focus-ring inline-flex w-full items-center justify-center gap-3 border border-white/80 px-8 py-4 text-[.8rem] uppercase tracking-[.2em] text-white backdrop-blur-[2px] sm:w-auto">{t('callForTable')}</button>
              </div>
            </div>

            <div className="quiet-hero-serif flex items-center justify-between gap-3 border-t border-white/[.18] px-5 py-4 text-[.62rem] uppercase tracking-[.3em] text-white/70 md:px-8 md:text-[.68rem]">
              <span className="whitespace-nowrap">{t('heroFooterLeft')}</span>
              <span className="hidden whitespace-nowrap text-white/55 md:block">{t('heroFooterCenter')}</span>
              <span className="whitespace-nowrap">{t('heroFooterRight')}</span>
            </div>
          </div>
        </div>
      </section>

      <ApiMenuHighlights categories={menuCategories} locale={locale} t={t} onSelect={setSelectedProduct} />

      <section id="order" className="menu-section scroll-mt-24 relative overflow-clip bg-[#f1e5d2] px-5 py-16 text-[#2b1d19] md:px-10 md:py-24">
        <div className="mx-auto max-w-[1440px]">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="grid gap-9 border-b border-[#63372b]/20 pb-8 md:grid-cols-[1.15fr_.85fr] md:items-end">
            <motion.div variants={reveal}>
              <h2 data-testid="text-menu-heading" className="max-w-[680px] font-display text-[4.3rem] leading-[.78] tracking-[-.065em] text-[#351e19] sm:text-7xl md:text-8xl">{t('chooseYour')}<br /><em className="text-[#a64d2d]">{t('damage')}</em></h2>
            </motion.div>
            <motion.div variants={reveal} className="md:pb-1">
              <p className="max-w-[350px] text-[15px] leading-[1.55] text-[#67473c]">{t('menuIntro')}</p>
              <p className="mt-4 font-mono-ui text-[11px] uppercase tracking-[.16em] text-[#7d5a4b]">{t('prices')}</p>
            </motion.div>
          </motion.div>
          <aside aria-labelledby="allergen-heading" data-testid="allergen-guide" className="border-b border-[#63372b]/20 py-8 text-[#5e3a2f]">
            <h3 id="allergen-heading" className="font-display text-2xl leading-none text-[#351e19]">{t('allergenTitle')}</h3>
            <p className="mb-6 mt-2 max-w-[640px] text-[15px] leading-relaxed">{t('allergenText')}</p>
            <AllergenIcons list={Object.keys(allergens) as Allergen[]} locale={locale} large />
          </aside>
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <nav className="menu-category-scroll flex gap-2 overflow-x-auto pb-2 lg:block lg:overflow-visible" role="tablist" aria-label={t('menu')}>
                <button type="button" role="tab" onClick={() => { trackEvent('menu_category_selected', { category: 'all' }); setSelectedCategory('all'); }} aria-selected={isAllMenu} data-testid="button-category-all" className={`focus-ring flex shrink-0 items-center border px-4 py-3 text-start font-mono-ui text-[11px] font-bold uppercase tracking-[.14em] transition lg:mb-2 lg:w-full ${isAllMenu ? 'border-[#612c21] bg-[#612c21] text-[#f8ead6]' : 'border-[#754333]/20 text-[#754333] hover:border-[#9b4f2b] hover:text-[#9b4f2b]'}`}>{t('allCategories')}</button>
                {menuCategories.map((category) => {
                  const isActive = selectedCategory === category.id;
                  return (
                    <button type="button" role="tab" key={category.id} onClick={() => { trackEvent('menu_category_selected', { category: category.id }); setSelectedCategory(category.id); }} aria-selected={isActive} data-testid={`button-category-${category.id}`} className={`focus-ring flex shrink-0 items-center border px-4 py-3 text-start font-mono-ui text-[11px] font-bold uppercase tracking-[.14em] transition lg:mb-2 lg:w-full ${isActive ? 'border-[#612c21] bg-[#612c21] text-[#f8ead6]' : 'border-[#754333]/20 text-[#754333] hover:border-[#9b4f2b] hover:text-[#9b4f2b]'}`}>{locale === 'ar' ? category.titleAr : category.titleEn}</button>
                  );
                })}
              </nav>
              {menuEntered && !trayOpen && (
                <button
                  type="button"
                  onClick={() => { trackEvent('bag_opened', { item_count: cartCount }); setTrayOpen(true); }}
                  aria-label={t('openCart').replace('{count}', String(cartCount))}
                  data-testid="button-menu-your-cart"
                  className="focus-ring mt-4 hidden w-full items-center justify-between gap-4 border border-[#7a4a39]/35 bg-[#612c21] px-4 py-2.5 text-start text-[#f8ead6] transition hover:bg-[#74372a] lg:flex"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f4e7d4] text-[#612c21]">
                      <ShoppingBag size={16} strokeWidth={1.7} />
                      <span className="absolute -end-1 -top-1 min-w-4 rounded-full bg-[#f2b46d] px-1 text-center font-mono-ui text-[11px] font-bold text-[#351e19]">{cartCount}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono-ui text-[11px] font-bold uppercase tracking-[.15em]">{t('yourCart')}</span>
                      <span className="mt-1 block truncate text-[10px] text-[#f8ead6]/70">{cartCount ? formatPrice(subtotal, locale) : t('emptyNow')}</span>
                    </span>
                  </span>
                  <ChevronRight size={15} className="shrink-0" />
                </button>
              )}
            </div>
            <div className="min-w-0">
              {menuQuery.isLoading ? <MenuNotice kind="loading" t={t} /> : menuQuery.isError ? <MenuNotice kind="error" t={t} onRetry={() => menuQuery.refetch()} /> : !menuCategories.length ? <MenuNotice kind="empty" t={t} /> : isAllMenu ? (
                <div>
                  {menuCategories.map((category) => {
                    const categoryItems = orderedItems(category);
                    return (
                      <section key={category.id} className="mb-8 last:mb-0">
                        <div className="flex items-end justify-between border-b border-[#63372b]/20 pb-3">
                          <h3 className="font-display text-3xl leading-none tracking-[-.04em] text-[#351e19]">{locale === 'ar' ? category.titleAr : category.titleEn}</h3>
                        </div>
                        <motion.div layout className="border-t border-[#63372b]/20">
                          {categoryItems.map((item) => <ApiMenuItem key={item.id} item={item} category={category} locale={locale} t={t} onAdd={addToCart} onDetails={setSelectedProduct} />)}
                        </motion.div>
                      </section>
                    );
                  })}
                </div>
              ) : activeCategory && visibleItems.length ? <motion.div layout className="border-t border-[#63372b]/20">{visibleItems.map((item) => <ApiMenuItem key={item.id} item={item} category={activeCategory} locale={locale} t={t} onAdd={addToCart} onDetails={setSelectedProduct} />)}</motion.div> : <MenuNotice kind="empty" t={t} />}
            </div>
          </div>
          <div className="mt-9 flex flex-col gap-3 border-t border-[#63372b]/20 pt-5 text-[10px] uppercase tracking-[.14em] text-[#875546] sm:flex-row sm:items-center sm:justify-between">
            <span>{t('prices')}</span>
            <button type="button" onClick={() => setTrayOpen(true)} data-testid="button-review-order" className="flex items-center gap-2 text-[#8d4027] transition hover:text-[#b15832]">{t('fullBag')} <ChevronRight size={14} /></button>
          </div>
        </div>
      </section>

      <RestaurantTour t={t} onReserve={() => openReservation('tour')} />

      <ReservationSection t={t} locale={locale} />
      <footer className="bg-[#530f0c] px-5 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1440px]"><div className="flex flex-col justify-between gap-12 border-b border-[#f5eee2]/12 pb-12 md:flex-row md:items-end"><div><img src="/bianco-logo-transparent.png" alt="Bianco بيانكو" data-testid="img-logo-footer" className="h-12 w-[142px] object-contain object-start" /><p className="mt-6 max-w-[320px] font-display text-3xl leading-[.95] text-[#f2b46d]">{t('orderLoud')}<br />{t('eatWell')}</p></div><div className="flex flex-col items-start gap-4 text-[10px] uppercase tracking-[.15em] text-[#9c8f84] md:items-end"><a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" data-testid="link-footer-whatsapp" className="transition hover:text-[#f2b46d]">{t('whatsappKitchen')} <ArrowUpRight className="ms-1 inline" size={13} /></a><a href={`tel:${phoneNumber.replace(/\s/g, '')}`} data-testid="link-footer-phone" className="transition hover:text-[#f2b46d]">{t('call')} <span dir="ltr">{phoneNumber}</span></a><a href="https://www.instagram.com/bianco_ksa/" target="_blank" rel="noreferrer" data-testid="link-instagram" className="flex items-center gap-2 transition hover:text-[#f2b46d]"><Instagram size={14} /> {t('followRoom')}</a></div></div><div className="flex flex-col justify-between gap-3 pt-6 font-mono-ui text-[11px] uppercase tracking-[.16em] text-[#716760] md:flex-row"><span>بيانكو · Bianco · {t('madinah')}</span><span data-testid="text-footer-hours">{t('footerHours')}</span><span>© {new Date().getFullYear()} Bianco</span></div></div>
      </footer>

      <AnimatePresence>{menuEntered && <ApiBasketTray cart={cart} cartError={cartQuery.isError} locale={locale} t={t} trayOpen={trayOpen} onToggle={() => setTrayOpen((open) => !open)} onUpdate={updateQuantity} mutationError={cartMutationError || Boolean(putCart.error)} whatsappUrl={whatsappUrl} />}</AnimatePresence>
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
      <button type="submit" disabled={!stripe || busy || verify.isPending} className="mt-5 flex w-full items-center justify-between bg-[#5c1712] px-5 py-4 text-[10px] font-bold uppercase tracking-[.14em] text-[#fff2df] transition hover:bg-[#7a2b20] disabled:cursor-wait disabled:opacity-55" data-testid="button-pay-online">
        <span>{busy || verify.isPending ? (isArabic ? 'جارٍ التحقق من الدفع…' : 'Processing payment…') : (isArabic ? 'ادفع بأمان' : 'Pay securely')}</span><CreditCard size={16} />
      </button>
    </form>
  );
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
  const text = localeAr
    ? { heading: 'أكمل طلبك', pickup: 'استلام من المطعم', delivery: 'توصيل إلى عنوانك', name: 'الاسم الكامل', phone: 'رقم الجوال', address: 'عنوان التوصيل', notes: 'ملاحظات للمطبخ', payment: stripePromise ? 'الدفع الإلكتروني' : 'إرسال الطلب', paymentPending: stripePromise ? 'الدفع آمن عبر Stripe.' : 'سنفتح واتساب ومعه طلبك جاهزاً. أرسله وسيؤكد فريقنا الطلب والدفع معك.', continue: stripePromise ? 'تابع إلى الدفع' : 'أرسل الطلب عبر واتساب', back: 'العودة إلى القائمة', empty: 'سلتك فارغة', subtotal: 'المجموع الفرعي', total: 'الإجمالي', summary: 'طلبك', pickupNote: 'اختر الاستلام من المطعم.', deliveryNote: 'أدخل عنوان التوصيل.', deliveryFee: 'المجموع لا يشمل رسوم التوصيل.', paid: 'تم تأكيد الدفع. شكراً لك.', failed: 'لم يكتمل الدفع. يمكنك مراجعة طريقة الدفع والمحاولة مجدداً.' }
    : { heading: 'Complete your order', pickup: 'Pickup', delivery: 'Delivery', name: 'Full name', phone: 'Mobile number', address: 'Delivery address', notes: 'Notes for the kitchen', payment: stripePromise ? 'Online payment' : 'Send your order', paymentPending: stripePromise ? 'Payment is processed securely by Stripe.' : 'WhatsApp opens with your order written out. Send it, and our team confirms the order and payment with you.', continue: stripePromise ? 'Continue to payment' : 'Send order on WhatsApp', back: 'Back to menu', empty: 'Your bag is empty', subtotal: 'Subtotal', total: 'Total', summary: 'Your order', pickupNote: 'Collect your order at the restaurant.', deliveryNote: 'Enter the address for delivery.', deliveryFee: 'The total does not include a delivery fee.', paid: 'Payment confirmed. Thank you.', failed: 'Payment did not complete. Check your payment method and try again.' };
  const fieldClass = 'mt-2 w-full border border-[#744438]/25 bg-[#fff8ec] px-4 py-3 text-sm text-[#321a15] outline-none transition placeholder:text-[#96796b] focus:border-[#8d4027] focus:ring-2 focus:ring-[#8d4027]/15';
  const labelClass = 'block font-mono-ui text-[11px] font-bold uppercase tracking-[.13em] text-[#6d4033]';

  return (
    <main dir={localeAr ? 'rtl' : 'ltr'} className="grain min-h-screen bg-[#f6eddf] text-[#351e19]">
      <header className="border-b border-white/10 bg-[#530f0c] px-5 py-5 text-[#fff2df] md:px-10">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">
          <a href="/" aria-label="Bianco home" className="font-display text-3xl tracking-tight">Bianco</a>
          <a href="/#order" data-testid="link-checkout-back-menu" className="inline-flex items-center gap-2 font-mono-ui text-[11px] uppercase tracking-[.12em] text-[#f2c486]"><ArrowLeft size={14} />{text.back}</a>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-5 py-10 md:px-10 md:py-16">
        <p className="font-mono-ui text-[10px] uppercase tracking-[.2em] text-[#9b4f2b]">Bianco · Madinah</p>
        <h1 className="mt-3 font-display text-5xl leading-none md:text-7xl">{text.heading}</h1>
        {cartQuery.isLoading ? <p className="mt-10 text-[#795f50]">{localeAr ? 'جارٍ تحميل طلبك…' : 'Loading your order…'}</p> : cartQuery.isError ? (
          <p role="alert" className="mt-10 border border-[#8d4027]/30 p-5 text-[#612c21]">{localeAr ? 'تعذر تحميل السلة. حاول مرة أخرى من القائمة.' : 'Could not load your bag. Please return to the menu and try again.'}</p>
        ) : !cart?.items.length ? (
          <section className="mt-10 border border-[#63372b]/15 bg-[#fff9ef] p-8">
            <p className="font-display text-3xl">{text.empty}</p>
            <a href="/#order" className="mt-5 inline-flex items-center gap-2 border-b border-[#8d4027] pb-1 font-mono-ui text-[10px] uppercase tracking-[.13em] text-[#8d4027]">{text.back}<ArrowLeft size={13} /></a>
          </section>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_390px]">
            <section className="space-y-6">
              <div className="border border-[#63372b]/15 bg-[#fff9ef] p-5 md:p-8">
                <h2 className="font-display text-3xl">{localeAr ? 'طريقة الاستلام' : 'How would you like your order?'}</h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {(['pickup', 'delivery'] as const).map((option) => (
                    <button key={option} type="button" aria-pressed={fulfillment === option} onClick={() => setFulfillment(option)} data-testid={`button-fulfillment-${option}`} className={`min-h-14 border px-4 py-3 text-start font-mono-ui text-[10px] font-bold uppercase tracking-[.12em] transition ${fulfillment === option ? 'border-[#5c1712] bg-[#5c1712] text-[#fff2df]' : 'border-[#744438]/25 text-[#63372b] hover:border-[#5c1712]'}`}>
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
                  const lines = [
                    localeAr ? 'مرحباً بيانكو، أود طلب:' : "Hello Bianco, I'd like to order:",
                    ...cart.items.map(({ item, quantity }) => `${quantity} × ${itemName(item, locale)}`),
                    `${text.total}: ${formatPrice(cart.subtotal, locale)}`,
                    fulfillment === 'pickup' ? text.pickup : `${text.delivery}: ${fields.get('address')}`,
                    `${text.name}: ${fields.get('name')}`,
                    `${text.phone}: ${fields.get('phone')}`,
                    fields.get('notes') ? `${text.notes}: ${fields.get('notes')}` : '',
                  ].filter(Boolean);
                  window.location.assign(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`);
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
                  <label className={labelClass}>{text.phone}<input className={fieldClass} name="phone" type="tel" autoComplete="tel" inputMode="tel" required /></label>
                  {fulfillment === 'delivery' && <label className={`${labelClass} sm:col-span-2`}>{text.address}<textarea className={fieldClass} name="address" autoComplete="street-address" rows={3} required /></label>}
                  <label className={`${labelClass} sm:col-span-2`}>{text.notes}<textarea className={fieldClass} name="notes" rows={2} placeholder={localeAr ? 'حساسية طعام أو طلبات خاصة' : 'Allergies or special requests'} /></label>
                </div>
                <div className="mt-7 border-t border-[#63372b]/15 pt-5">
                  <p className="flex items-center gap-2 font-mono-ui text-[10px] font-bold uppercase tracking-[.13em] text-[#6d4033]">{stripePromise ? <CreditCard size={15} /> : <MessageCircle size={15} />}{text.payment}</p>
                  <p className="mt-3 border border-[#9b4f2b]/20 bg-[#f6eddf] p-4 text-xs leading-relaxed text-[#795f50]">{text.paymentPending}</p>
                  {paymentMessage && <p role="alert" className="mt-3 text-sm text-red-900">{paymentMessage}</p>}
                  <button type="submit" disabled={createIntent.isPending} className="mt-5 flex w-full items-center justify-between bg-[#5c1712] px-5 py-4 text-[10px] font-bold uppercase tracking-[.14em] text-[#fff2df] transition hover:bg-[#7a2b20] disabled:cursor-wait disabled:opacity-55" data-testid="button-continue-to-payment"><span>{createIntent.isPending ? (localeAr ? 'جارٍ تجهيز الدفع…' : 'Preparing secure payment…') : text.continue}</span>{stripePromise ? <CreditCard size={16} /> : <MessageCircle size={16} />}</button>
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
              {fulfillment === 'delivery' && <p className="mt-4 text-[11px] leading-relaxed text-[#795f50]">{text.deliveryFee}</p>}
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