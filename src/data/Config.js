// Site owner's editable values, in one place.
// القيم اللي ممكن تتغير في الموقع، كلها في مكان واحد.
//
// Leave a value as '' to hide it: an empty contact or social value removes
// that row, and an empty WhatsApp number turns the WhatsApp buttons off.
// لو سبت أي قيمة فاضية '' هتختفي من الموقع: وسيلة التواصل الفاضية بتتشال،
// ورقم الواتساب الفاضي بيقفل زراير الواتساب.

export const config = {
  // WhatsApp number, international format, digits only (no + or spaces).
  // رقم الواتساب بالصيغة الدولية، أرقام بس من غير + ولا مسافات.
  whatsapp: '201552886293',

  // Phone number as it should be shown, and as it is dialed.
  // رقم التليفون زي ما يظهر، وزي ما يتطلب.
  phoneDisplay: '+20 155 288 6293',
  phoneDial: '+201552886293',

  // Email address.
  // الإيميل.
  email: 'ahoshos@icloud.com',

  // Instagram username, without @.
  // اسم المستخدم على إنستجرام من غير @.
  instagram: 'ahoshos993',

  // GitHub username.
  // اسم المستخدم على جيت هَب.
  github: 'ahmedbadway',
};

export const whatsappUrl = (text) =>
  config.whatsapp
    ? `https://wa.me/${config.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`
    : '';
