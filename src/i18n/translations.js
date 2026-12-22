// Single source of truth for all UI copy in both languages.
// Keyed by dotted namespace (e.g. 'nav.work'); see the t() helper in
// LanguageProvider. Proper nouns (React, brand names, phone, email, @handles)
// are intentionally NOT translated and stay literal in the components.
// Project type/description translations live with the data in data/projects.js.
// Strings may carry a `{year}`, `{count}`, `{name}` or `{value}` token that
// the component fills in.
export const translations = {
  en: {
    'meta.title': 'Ahmed Badway | Frontend Developer in Egypt',
    'meta.description':
      'Ahmed Badway designs and builds fast, bilingual Arabic and English websites for clinics, brands, and studios, in React from first sketch to launch.',

    'nav.work': 'Work',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.build': 'Build your design',

    'lang.switch': 'Switch language',
    'lang.en': 'English',
    'lang.ar': 'العربية',

    // The scene's headline, in the rooftop's own voice (Ahmed's words,
    // 2026-12-13): tea over matcha, then the website it leads to. The tea
    // glass opens Build Your Design.
    'scene.invite': "F*ck matcha, let's have a cup of tea",
    'scene.offer': '& build your website together',
    'scene.hint': 'Tap the glowing things',
    'scene.alt':
      'Illustration of Ahmed relaxing on a Cairo rooftop at night, an old radio on the wall beside him and the Giza pyramids under a starry sky behind him',
    'scene.me': 'About me',
    'scene.laptop': 'See my work',
    'scene.tea': 'Build your design',
    // On the tea for a moment, when its page could not be loaded.
    'scene.tea.missed': 'No connection? Tap again',
    'scene.phone': 'Contact me',
    // The radio on the wall plays the music; before the track exists it says
    // music.soon instead.
    'scene.radio.play': 'Turn on the radio',
    'scene.radio.pause': 'Turn off the radio',

    'panel.close': 'Close',

    'menu.open': 'Open menu',
    'menu.close': 'Close menu',
    'menu.title': 'Menu',
    'menu.home': 'Home',

    'music.soon': 'Music coming soon',

    // Work, the laptop (Ahmed, 2026-12-18): the sites float in the air and
    // the one in the middle plays behind the page. The title is in Ahmed's
    // own voice; {sites} is the counted noun from about.sites.
    'work.eyebrow': 'Selected work · {sites} live',
    'work.title': 'Late nights, live sites',
    'work.lead':
      'Every site here was designed from scratch and is live right now. Open any of them to see it working.',
    'work.filter': 'Filter projects by industry',
    'work.filter.all': 'All',
    'work.filter.clinics': 'Clinics',
    'work.filter.brands': 'Brands & stores',
    'work.filter.studios': 'Studios & services',
    'work.visit': 'Visit the live site (opens in a new tab)',
    'work.cta': 'Visit site',
    'work.newTab': 'opens in a new tab',
    'work.coverAlt': '{name} website, home page',
    'work.back': 'Back to the rooftop',
    'work.row': 'Projects',
    'work.position': '{n} of {total}',
    'work.prev': 'Previous project',
    'work.next': 'Next project',

    // About, the back of the rooftop (Ahmed, 2026-12-15): the title in the
    // sky in the voice of the scene's headline, the numbers on the wall.
    // `about.word` flies out of Ahmed as the scene turns over.
    'about.word': 'About',
    'about.sig': 'About the guy with the tea',
    'about.line1': 'No agency, no templates, no matcha.',
    'about.line2': 'Just me, my laptop and a lot of tea.',
    'about.hint': 'The laptop has my work. The tea starts yours.',
    'about.alt':
      'Ahmed from behind on the rooftop at night, hands behind his head, looking out at the Giza pyramids',
    // {sites} is filled with the plural form that matches the count.
    'about.live': '{sites} live.',
    'about.sites.zero': '{count} sites',
    'about.sites.one': '{count} site',
    'about.sites.two': '{count} sites',
    'about.sites.few': '{count} sites',
    'about.sites.many': '{count} sites',
    'about.sites.other': '{count} sites',
    // The line under it counts the live sites per industry, from the data.
    'about.clinics.zero': '{count} clinics',
    'about.clinics.one': '{count} clinic',
    'about.clinics.two': '{count} clinics',
    'about.clinics.few': '{count} clinics',
    'about.clinics.many': '{count} clinics',
    'about.clinics.other': '{count} clinics',
    'about.brands.zero': '{count} brands',
    'about.brands.one': '{count} brand',
    'about.brands.two': '{count} brands',
    'about.brands.few': '{count} brands',
    'about.brands.many': '{count} brands',
    'about.brands.other': '{count} brands',
    'about.studios.zero': '{count} studios',
    'about.studios.one': '{count} studio',
    'about.studios.two': '{count} studios',
    'about.studios.few': '{count} studios',
    'about.studios.many': '{count} studios',
    'about.studios.other': '{count} studios',

    'contact.whatsapp': 'Message on WhatsApp',
    'contact.whatsappOff': 'WhatsApp not available yet',
    'contact.email': 'Email',
    'contact.instagram': 'Instagram',
    'contact.github': 'GitHub',
    'contact.panel.title': "Let's talk",
    'contact.panel.lead': "Tell me about your project and I'll get back to you soon.",
    'contact.status': 'Available for new work · Mansoura',
    'contact.avatar': 'Ahmed Badway',

    'footer.rights': '© {year} Ahmed Badway',
    'footer.place': 'Mansoura, Egypt',

    // The tea page (components/tea): three questions, one at a time, each
    // answer going into the glass. Option ids come from data/TeaOptions.js.
    'tea.q.type': 'What are we building?',
    'tea.q.size': 'How big is it?',
    'tea.q.style': 'Pick your colors',
    'tea.step.type': '1 / 3 · tea',
    'tea.step.size': '2 / 3 · sugar',
    'tea.step.style': '3 / 3 · mint & hot water',
    'tea.change.type': 'change the tea',
    'tea.change.size': 'change the sugar',
    'tea.change.style': 'change the mint',
    'tea.ready': 'Your tea is ready',
    'tea.readySub': "I'll reply with a quote.",
    'tea.hint': 'Tap a circle to change it',
    'tea.send': 'Send my tea to Ahmed',
    'tea.type.portfolio': 'Portfolio',
    'tea.type.clinic': 'Clinic',
    'tea.type.shop': 'Shop',
    'tea.type.restaurant': 'Restaurant',
    'tea.type.company': 'Company',
    'tea.size.1': '1 page',
    'tea.size.2-3': '2–3 pages',
    'tea.size.4-6': '4–6 pages',
    'tea.size.7-10': '7–10 pages',
    'tea.size.10+': '10+ pages',
    'tea.style.black-white': 'Black & White',
    'tea.style.black-gold': 'Black & Gold',
    'tea.style.cream-brown': 'Cream & Brown',
    'tea.style.navy-silver': 'Navy & Silver',
    'tea.style.olive-beige': 'Olive & Beige',
    // The picked circles, for screen readers: what tapping one does.
    'tea.edit.type': 'Change the website type: {value}',
    'tea.edit.size': 'Change the size: {value}',
    'tea.edit.style': 'Change the colors: {value}',
    // The WhatsApp message.
    'tea.brief.hello': 'Hi Ahmed, I made my tea on your site:',
    'tea.brief.type': 'Website',
    'tea.brief.size': 'Size',
    'tea.brief.style': 'Colors',
  },

  ar: {
    'meta.title': 'أحمد بدوي | مطوّر واجهات من مصر',
    'meta.description':
      'أحمد بدوي بيصمّم وبيبني مواقع سريعة بالعربي والإنجليزي للعيادات والبراندات والاستوديوهات، بـ React من أول فكرة لحد الإطلاق.',

    'nav.work': 'أعمالي',
    'nav.about': 'عنّي',
    'nav.contact': 'تواصل',
    'nav.build': 'اعمل تصميمك',

    'lang.switch': 'تغيير اللغة',
    'lang.en': 'English',
    'lang.ar': 'العربية',

    'scene.invite': 'تجي نعملك موقع سوا؟',
    'scene.offer': 'بس الأول نشرب شاي',
    'scene.hint': 'دوس على الحاجات اللي بتنوّر',
    'scene.alt':
      'رسمة لأحمد قاعد مرتاح على سطح في القاهرة بالليل، جنبه راديو قديم على السور، ووراه أهرامات الجيزة تحت سما مليانة نجوم',
    'scene.me': 'عنّي',
    'scene.laptop': 'شوف شغلي',
    'scene.tea': 'اعمل تصميمك',
    'scene.tea.missed': 'النت فصل؟ دوس تاني',
    'scene.phone': 'كلّمني',
    'scene.radio.play': 'شغّل الراديو',
    'scene.radio.pause': 'اقفل الراديو',

    'panel.close': 'اقفل',

    'menu.open': 'افتح القائمة',
    'menu.close': 'اقفل القائمة',
    'menu.title': 'القائمة',
    'menu.home': 'الرئيسية',

    'music.soon': 'المزيكا جاية قريب',

    'work.eyebrow': 'أعمال مختارة · {sites} لايف',
    'work.title': 'سهر كتير، ومواقع شغالة',
    'work.lead': 'كل موقع هنا متصمّم من الصفر ومنشور لايف دلوقتي. افتح أي واحد وشوفه شغال.',
    'work.filter': 'فلترة المشاريع حسب المجال',
    'work.filter.all': 'الكل',
    'work.filter.clinics': 'عيادات',
    'work.filter.brands': 'براندات ومتاجر',
    'work.filter.studios': 'استوديوهات وخدمات',
    'work.visit': 'زيارة الموقع (بيفتح في تبويب جديد)',
    'work.cta': 'افتح الموقع',
    'work.newTab': 'بيفتح في تبويب جديد',
    'work.coverAlt': 'الصفحة الرئيسية لموقع {name}',
    'work.back': 'ارجع للسطح',
    'work.row': 'المشاريع',
    'work.position': '{n} من {total}',
    'work.prev': 'المشروع اللي قبله',
    'work.next': 'المشروع اللي بعده',

    'about.word': 'عنّي',
    // No-break spaces (\u00a0) keep «من غير قوالب» and «من كوباية الشاي»
    // together when the lines wrap on phones.
    'about.sig': 'عن اللي عازمك على الشاي',
    'about.line1': 'أحمد، مطوّر مواقع من\u00a0غير\u00a0قوالب جاهزة ولا ماتشا.',
    'about.line2': 'أنا واللابتوب وشاي كتير، وبس.',
    'about.hint': 'شوف شغلي على اللابتوب، أو ابدأ موقعك من\u00a0كوباية\u00a0الشاي.',
    'about.alt': 'أحمد من ضهره على السطح بالليل، إيديه ورا راسه وبيبص على أهرامات الجيزة',
    'about.live': '{sites} لايف.',
    // Arabic plural: 1 موقع واحد، 2 موقعين، 3-10 مواقع، 11+ موقع.
    'about.sites.zero': '{count} موقع',
    'about.sites.one': 'موقع واحد',
    'about.sites.two': 'موقعين',
    'about.sites.few': '{count} مواقع',
    'about.sites.many': '{count} موقع',
    'about.sites.other': '{count} موقع',
    'about.clinics.zero': '{count} عيادة',
    'about.clinics.one': 'عيادة واحدة',
    'about.clinics.two': 'عيادتين',
    'about.clinics.few': '{count} عيادات',
    'about.clinics.many': '{count} عيادة',
    'about.clinics.other': '{count} عيادة',
    'about.brands.zero': '{count} براند',
    'about.brands.one': 'براند واحد',
    'about.brands.two': 'براندين',
    'about.brands.few': '{count} براندات',
    'about.brands.many': '{count} براند',
    'about.brands.other': '{count} براند',
    'about.studios.zero': '{count} استوديو',
    'about.studios.one': 'استوديو واحد',
    'about.studios.two': 'استوديوهين',
    'about.studios.few': '{count} استوديوهات',
    'about.studios.many': '{count} استوديو',
    'about.studios.other': '{count} استوديو',

    'contact.whatsapp': 'كلّمني على واتساب',
    'contact.whatsappOff': 'الواتساب مش متاح لسه',
    'contact.email': 'إيميل',
    'contact.instagram': 'إنستجرام',
    'contact.github': 'جيت هَب',
    'contact.panel.title': 'يلا نتكلم',
    'contact.panel.lead': 'قولي عن مشروعك وهرد عليك في أقرب وقت.',
    'contact.status': 'متاح لشغل جديد · المنصورة',
    'contact.avatar': 'أحمد بدوي',

    'footer.rights': '© {year} أحمد بدوي',
    'footer.place': 'المنصورة، مصر',

    // Written in Egyptian Arabic, not translated from the English. Page
    // ranges use "-" (not an en dash), which keeps them in reading order
    // inside Arabic text.
    'tea.q.type': 'هنعمل موقع لإيه؟',
    'tea.q.size': 'كام صفحة تقريباً؟',
    'tea.q.style': 'تحب ألوانه إيه؟',
    'tea.step.type': '1 من 3 · الشاي',
    'tea.step.size': '2 من 3 · السكر',
    'tea.step.style': '3 من 3 · النعناع والمية السخنة',
    'tea.change.type': 'غيّر الشاي',
    'tea.change.size': 'غيّر السكر',
    'tea.change.style': 'غيّر النعناع',
    'tea.ready': 'شايك جاهز',
    'tea.readySub': 'هرد عليك بعرض سعر.',
    'tea.hint': 'دوس على أي دايرة عشان تغيّرها',
    'tea.send': 'ابعت الشاي لأحمد',
    'tea.type.portfolio': 'بورتفوليو',
    'tea.type.clinic': 'عيادة',
    'tea.type.shop': 'متجر',
    'tea.type.restaurant': 'مطعم',
    'tea.type.company': 'شركة',
    'tea.size.1': 'صفحة واحدة',
    'tea.size.2-3': '2-3 صفحات',
    'tea.size.4-6': '4-6 صفحات',
    'tea.size.7-10': '7-10 صفحات',
    'tea.size.10+': 'أكتر من 10',
    'tea.style.black-white': 'أسود وأبيض',
    'tea.style.black-gold': 'أسود ودهبي',
    'tea.style.cream-brown': 'كريمي وبني',
    'tea.style.navy-silver': 'كحلي وفضي',
    'tea.style.olive-beige': 'زيتي وبيج',
    'tea.edit.type': 'غيّر نوع الموقع: {value}',
    'tea.edit.size': 'غيّر الحجم: {value}',
    'tea.edit.style': 'غيّر الألوان: {value}',
    'tea.brief.hello': 'أهلاً يا أحمد، عملت الشاي بتاعي على موقعك:',
    'tea.brief.type': 'الموقع',
    'tea.brief.size': 'الحجم',
    'tea.brief.style': 'الألوان',
  },
};
