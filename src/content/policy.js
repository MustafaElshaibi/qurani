// The privacy policy and the page about deleting an account, for the site and the Android app.
// Each text is [English, Arabic]. A link is written as [words](address).
// vite.config.js also writes both pages as plain HTML, so they can be read without JavaScript.
//
// Google Play compares this with the Data safety form, so when the app or the site starts to use
// data in another way, change this page, its date and the form together.

// The public address people write to about their data. The build stops while it is empty.
export const CONTACT = "mustafa.elshaibi@elshaibi.com";
export const UPDATED = "2026-12-25";

const both = (en, ar) => [en, ar];
const list = (...items) => ({ list: items });
const steps = (...items) => ({ steps: items });

export const pages = {
  privacy: {
    path: "/privacy",
    title: both("Privacy policy", "سياسة الخصوصية"),
    description: both(
      "What data the Qurani app and website use, where it goes, and how to delete it.",
      "ما البيانات التي يستخدمها تطبيق قرآني وموقعه، وإلى أين تذهب، وكيف تحذفها.",
    ),
    intro: both(
      "Qurani is an Android app and a website, quran.elshaibi.com, for reading the Qur’an and listening to it. Elshaibi makes and runs both. This page says what data they use, where it goes, and how you delete it.",
      "قرآني تطبيق أندرويد وموقع على الإنترنت، quran.elshaibi.com، لقراءة القرآن الكريم والاستماع إليه. يطوّرهما ويديرهما Elshaibi. توضّح هذه الصفحة البيانات التي يستخدمانها، وإلى أين تذهب، وكيف تحذفها.",
    ),
    sections: [
      {
        id: "short",
        title: both("In short", "باختصار"),
        body: [
          list(
            both("You can read, listen and download without an account.", "يمكنك القراءة والاستماع والتنزيل دون حساب."),
            both("The Android app has no ads and no analytics. The website shows Google ads and counts visits.", "لا يحتوي تطبيق أندرويد على إعلانات ولا أدوات تحليل. أما الموقع فيعرض إعلانات Google ويحصي الزيارات."),
            both("We don’t sell your data.", "لا نبيع بياناتك."),
            both("You can delete your account and everything in it at any time.", "يمكنك حذف حسابك وكل ما فيه في أي وقت."),
          ),
        ],
      },
      {
        id: "device",
        title: both("Without an account", "دون حساب"),
        body: [
          both(
            "Your settings, favorites, libraries, recent listening, saved verses and notes, what you know by heart, your reading plan and your downloads stay on your device.",
            "تبقى على جهازك إعداداتك ومفضلتك ومكتباتك وما استمعت إليه مؤخرًا والآيات المحفوظة وملاحظاتك وما تحفظه عن ظهر قلب وخطة قراءتك وتنزيلاتك.",
          ),
          both(
            "If Android’s own backup is on, your phone keeps a copy of them, without the downloads, in your Google account. Removing the app deletes them from the phone. For the website, clear the site’s data in your browser.",
            "إذا كان النسخ الاحتياطي في أندرويد مفعّلًا، يحفظ هاتفك نسخة منها في حسابك لدى Google، دون التنزيلات. وتُحذف من الهاتف عند إزالة التطبيق. أما في الموقع فامسح بيانات الموقع من متصفحك.",
          ),
        ],
      },
      {
        id: "account",
        title: both("With an account", "مع حساب"),
        body: [
          both("If you create an account, we keep:", "إذا أنشأت حسابًا فإننا نحتفظ بما يلي:"),
          list(
            both("your email address, the name you enter, and a profile photo if you add one", "بريدك الإلكتروني والاسم الذي تكتبه وصورتك الشخصية إن أضفتها"),
            both("your password, in a scrambled form that we can’t read back", "كلمة مرورك بصيغة مشفّرة لا يمكننا قراءتها"),
            both(
              "your favorites, libraries, recent listening, saved verses and notes, what you know by heart, your reading plan, the pages you read each day, and your settings",
              "مفضلتك ومكتباتك وما استمعت إليه مؤخرًا والآيات المحفوظة وملاحظاتك وما تحفظه عن ظهر قلب وخطة قراءتك وعدد الصفحات التي تقرؤها كل يوم وإعداداتك",
            ),
            both("technical records of sign-ins: the time, the IP address and the kind of device or browser", "سجلات تقنية لعمليات الدخول: الوقت وعنوان IP ونوع الجهاز أو المتصفح"),
          ),
          both(
            "We use this to sign you in, to keep your devices the same, to send the mails your account needs, and to keep the service safe. We don’t use it for ads.",
            "نستخدم ذلك لتسجيل دخولك، ومزامنة أجهزتك، وإرسال الرسائل التي يحتاجها حسابك، والحفاظ على أمان الخدمة. ولا نستخدمه للإعلانات.",
          ),
          both(
            "The administrators of Qurani can see the names and email addresses of accounts. Your lists, notes, plan and listening are shown only to you.",
            "يمكن لمديري قرآني رؤية أسماء الحسابات وعناوين بريدها. أما قوائمك وملاحظاتك وخطتك وما تستمع إليه فلا تظهر إلا لك.",
          ),
        ],
      },
      {
        id: "services",
        title: both("Services that receive data", "الخدمات التي تتلقى بيانات"),
        body: [
          both("Like every app that uses the internet, yours sends its IP address to the services it asks for something. In the app and on the website, these are:", "مثل كل تطبيق يستخدم الإنترنت، يصل عنوان IP الخاص بك إلى الخدمات التي يُطلب منها شيء. وهي في التطبيق والموقع:"),
          list(
            both("[mp3quran.net](https://mp3quran.net), for reciters, recordings and live streams. It sees what you play or download.", "[mp3quran.net](https://mp3quran.net) للقرّاء والتلاوات والبث المباشر، ويرى ما تشغّله أو تنزّله."),
            both("[Quranpedia](https://quranpedia.net), for the text, translations and search. It sees the surahs you open and the words you search for.", "[Quranpedia](https://quranpedia.net) للنص والترجمات والبحث، ويرى السور التي تفتحها والكلمات التي تبحث عنها."),
            both("[Supabase](https://supabase.com/privacy), which stores accounts and what is saved in them for us, in Mumbai, India. Reciter photos come from there too.", "[Supabase](https://supabase.com/privacy) التي تخزّن لنا الحسابات وما يُحفظ فيها، في مومباي بالهند، ومنها تأتي صور القرّاء أيضًا."),
            both("[Brevo](https://www.brevo.com/legal/privacypolicy/), which sends our account mails. It receives your email address and the mail, and can record that a mail was opened or its link was used.", "[Brevo](https://www.brevo.com/legal/privacypolicy/) التي ترسل رسائل الحساب، فتتلقى بريدك الإلكتروني ونص الرسالة، ويمكنها تسجيل فتح الرسالة أو استخدام رابطها."),
          ),
          both("Only on the website:", "في الموقع فقط:"),
          list(
            both("[Vercel](https://vercel.com/legal/privacy-policy), which runs the website and gives us visit counts and loading times, without cookies.", "[Vercel](https://vercel.com/legal/privacy-policy) التي تستضيف الموقع وتعطينا أعداد الزيارات وسرعة التحميل دون ملفات تعريف ارتباط."),
            both(
              "Google AdSense, which shows ads. Google and other ad companies use cookies to choose ads by your earlier visits to this and other websites. You can turn off personalized ads in [Google’s Ads Settings](https://adssettings.google.com), and those of other companies at [aboutads.info](https://www.aboutads.info/choices/). [How Google uses this data](https://policies.google.com/technologies/partner-sites).",
              "Google AdSense التي تعرض الإعلانات. تستخدم Google وشركات إعلانية أخرى ملفات تعريف الارتباط لاختيار الإعلانات بحسب زياراتك السابقة لهذا الموقع ولمواقع أخرى. يمكنك إيقاف الإعلانات المخصّصة من [إعدادات إعلانات Google](https://adssettings.google.com)، وإعلانات الشركات الأخرى من [aboutads.info](https://www.aboutads.info/choices/). [كيف تستخدم Google هذه البيانات](https://policies.google.com/technologies/partner-sites).",
            ),
            both("YouTube, whose player shows the live streams on the Live page.", "YouTube الذي يعرض مشغّله البث المباشر في صفحة البث."),
          ),
        ],
      },
      {
        id: "permissions",
        title: both("What the app may do on your phone", "ما يُسمح للتطبيق به على هاتفك"),
        body: [
          both(
            "The app uses the internet, keeps playing while the screen is off, and shows notifications for the player and for downloads if you allow them. For a profile photo it receives only the picture you pick. It doesn’t ask for your location, contacts, camera or microphone.",
            "يستخدم التطبيق الإنترنت، ويواصل التشغيل والشاشة مطفأة، ويعرض إشعارات للمشغّل والتنزيلات إن سمحت بها. وللصورة الشخصية لا يتلقى إلا الصورة التي تختارها. ولا يطلب موقعك الجغرافي ولا جهات اتصالك ولا الكاميرا ولا الميكروفون.",
          ),
        ],
      },
      {
        id: "keeping",
        title: both("How long we keep data, and deleting it", "مدة الاحتفاظ بالبيانات وحذفها"),
        body: [
          both(
            "We keep what is in your account until you delete it. [Deleting your account](/delete-account) removes your name, email address, photo and everything you saved from our database at once.",
            "نحتفظ بما في حسابك حتى تحذفه. ويؤدي [حذف حسابك](/delete-account) إلى إزالة اسمك وبريدك وصورتك وكل ما حفظته من قاعدة بياناتنا فورًا.",
          ),
          both(
            "The technical records of our providers, such as Supabase’s sign-in and server logs and Brevo’s list of sent mails, are not part of the account. They stay until those services clear them.",
            "أما السجلات التقنية لدى مزوّدي الخدمة، مثل سجلات الدخول والخوادم لدى Supabase وقائمة الرسائل المرسلة لدى Brevo، فليست جزءًا من الحساب، وتبقى إلى أن تمسحها تلك الخدمات.",
          ),
          both("You can also remove single favorites, notes or libraries, or clear your listening history in Settings, and keep the account.", "يمكنك أيضًا حذف عناصر من المفضلة أو الملاحظات أو المكتبات، أو مسح سجل الاستماع من الإعدادات، مع الإبقاء على الحساب."),
        ],
      },
      {
        id: "safety",
        title: both("Keeping data safe", "حماية البيانات"),
        body: [both("Data travels over encrypted connections, and the database lets each account read and change only its own lists, notes and plan.", "تنتقل البيانات عبر اتصالات مشفّرة، ولا تسمح قاعدة البيانات لأي حساب إلا بقراءة قوائمه وملاحظاته وخطته وتعديلها.")],
      },
      {
        id: "children",
        title: both("Children", "الأطفال"),
        body: [both("Qurani is for a general audience and isn’t aimed at children under 13. If a child has opened an account, a parent can write to us and we’ll delete it.", "قرآني موجّه للجمهور العام، وليس موجّهًا للأطفال دون ١٣ عامًا. إذا أنشأ طفل حسابًا فيمكن لأحد والديه مراسلتنا وسنحذفه.")],
      },
      {
        id: "contact",
        title: both("Questions, and your rights", "الأسئلة وحقوقك"),
        body: [
          both("To ask what we hold about you, to have it corrected or deleted, or for anything else about privacy, write to {contact}.", "لتسأل عما نحتفظ به عنك، أو لتصحيحه أو حذفه، أو لأي أمر آخر يخص الخصوصية، راسلنا على {contact}."),
          both("If this policy changes, the new version stands here with a new date.", "إذا تغيّرت هذه السياسة فستجد النسخة الجديدة هنا بتاريخ جديد."),
        ],
      },
    ],
  },
  delete: {
    path: "/delete-account",
    title: both("Delete your Qurani account", "حذف حسابك في قرآني"),
    description: both("How to delete your account in the Qurani app or on the website, and what is deleted.", "كيف تحذف حسابك من تطبيق قرآني أو موقعه، وما الذي يُحذف."),
    intro: both("You can delete your account for the Qurani app and website yourself, also after you’ve removed the app. It’s deleted at once.", "يمكنك حذف حسابك في تطبيق قرآني وموقعه بنفسك، حتى بعد إزالة التطبيق، ويُحذف فورًا."),
    sections: [
      {
        id: "website",
        title: both("On this website", "من هذا الموقع"),
        body: [
          steps(
            both("[Sign in](/login) with the email address of your account.", "[سجّل الدخول](/login) بالبريد الإلكتروني لحسابك."),
            both("Open [your account](/profile), the person at the top of the page.", "افتح [حسابك](/profile) من أيقونة الشخص أعلى الصفحة."),
            both("Press Delete account, then confirm.", "اضغط «حذف الحساب» ثم أكّد."),
          ),
        ],
      },
      {
        id: "app",
        title: both("In the app", "من التطبيق"),
        body: [
          steps(
            both("Open Settings, then tap your name at the top.", "افتح الإعدادات ثم اضغط على اسمك في الأعلى."),
            both("Tap Delete account, then confirm.", "اضغط «حذف الحساب» ثم أكّد."),
          ),
        ],
      },
      {
        id: "email",
        title: both("If you can’t sign in", "إذا تعذّر عليك الدخول"),
        body: [both("[Choose a new password](/forget-password) first. If that doesn’t work, write to {contact} from the email address of your account, and we’ll delete it for you.", "[اختر كلمة مرور جديدة](/forget-password) أولًا. وإن لم ينجح ذلك فراسلنا على {contact} من بريد حسابك، وسنحذفه لك.")],
      },
      {
        id: "what",
        title: both("What is deleted", "ما الذي يُحذف"),
        body: [
          list(
            both("Deleted at once: your name, email address, password and photo, and your favorites, libraries, listening history, saved verses, notes, memorized verses, reading plan and settings.", "يُحذف فورًا: اسمك وبريدك وكلمة مرورك وصورتك، ومفضلتك ومكتباتك وسجل استماعك والآيات المحفوظة وملاحظاتك وما تحفظه وخطة قراءتك وإعداداتك."),
            both("Kept for a while by our providers: technical records, such as sign-in and server logs and the list of mails sent, until those services clear them.", "يبقى مدة لدى مزوّدي الخدمة: السجلات التقنية، مثل سجلات الدخول والخوادم وقائمة الرسائل المرسلة، إلى أن تمسحها تلك الخدمات."),
            both("Left on your phone: recitations you downloaded, until you remove them or the app.", "يبقى على هاتفك: التلاوات التي نزّلتها، إلى أن تزيلها أو تزيل التطبيق."),
          ),
          both("A deleted account can’t be brought back. More in the [privacy policy](/privacy).", "لا يمكن استعادة الحساب بعد حذفه. المزيد في [سياسة الخصوصية](/privacy)."),
        ],
      },
    ],
  },
};

// Cuts a text into words and links: ["see ", { text, href }, "."]
export const parts = (text) =>
  text
    .replaceAll("{contact}", `[${CONTACT}](mailto:${CONTACT})`)
    .split(/(\[[^\]]+\]\([^)\s]+\))/)
    .filter(Boolean)
    .map((s) => {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(s);
      return link ? { text: link[1], href: link[2] } : s;
    });

export const updatedOn = (lang) =>
  new Intl.DateTimeFormat(lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED));

const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inline = (text) => parts(text).map((p) => (typeof p === "string" ? escape(p) : `<a href="${escape(p.href)}">${escape(p.text)}</a>`)).join("");

// The page as plain HTML in both languages, for whoever reads it without JavaScript.
export const asHtml = (page) =>
  [0, 1]
    .map((i) => {
      const block = (b) => {
        if (Array.isArray(b)) return `<p>${inline(b[i])}</p>`;
        const tag = b.steps ? "ol" : "ul";
        return `<${tag}>${(b.steps ?? b.list).map((x) => `<li>${inline(x[i])}</li>`).join("")}</${tag}>`;
      };
      return [
        `<article lang="${i ? "ar" : "en"}" dir="${i ? "rtl" : "ltr"}">`,
        `<h1>${escape(page.title[i])}</h1><p>${updatedOn(i ? "ar" : "eng")}</p><p>${inline(page.intro[i])}</p>`,
        ...page.sections.map((s) => `<h2>${escape(s.title[i])}</h2>${s.body.map(block).join("")}`),
        "</article>",
      ].join("");
    })
    .join("<hr>");
