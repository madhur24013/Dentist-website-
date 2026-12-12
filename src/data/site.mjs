// Single source of truth for clinic facts. Every fact here comes from the clinic's
// current website, Google listing or signboard. Do not add claims (years, patient
// counts, prices) unless the clinic confirms them.

export const SITE = {
  url: 'https://advancedentalclinicnashik.com', // canonical origin, no trailing slash
  lang: 'en-IN',
  name: "Dr. Mahajan's Advanced Dental Clinic",
  shortName: "Mahajan's",
  tagline: 'Gentle. Honest. Built to last.',
  doctor: {
    name: 'Dr. Mandar Mahajan',
    fullName: 'Dr. Mandar A. Mahajan',
    qualification: 'BDS',
    role: 'Director and dental surgeon',
    training: 'Hands on clinical workshop in clear aligners, Nashik, March 2024',
    quote: 'Good dentistry should be gentle, honest and built to last.'
  },
  phone: '+917066614321',
  phoneDisplay: '+91 70666 14321',
  whatsapp: '917066614321',
  address: {
    line1: '03, Janta Bazar, Shivshakti Nagar',
    landmark: 'Opposite Bombay Tailor, near Laxmi Sweets',
    area: 'CIDCO',
    city: 'Nashik',
    region: 'Maharashtra',
    postal: '422008',
    country: 'IN'
  },
  geo: { lat: 19.9852658, lng: 73.7528839 },
  mapsUrl: 'https://maps.app.goo.gl/C3ELsJNVjGWK3REo9',
  mapsEmbed: 'https://www.google.com/maps?q=19.9852658,73.7528839&hl=en&z=16&output=embed',
  instagram: 'https://www.instagram.com/dr.mandarnk2',
  // Opening hours. Days use JS numbering: 0 Sunday ... 6 Saturday.
  hours: {
    days: [1, 2, 3, 4, 5, 6],
    sessions: [['10:00', '14:00'], ['17:00', '21:00']],
    label: 'Monday to Saturday, 10 AM to 2 PM and 5 PM to 9 PM',
    short: 'Mon to Sat · 10 to 2 · 5 to 9'
  },
  booking: {
    slotMinutes: 30,
    leadMinutes: 60, // earliest bookable slot today is at least this far ahead
    daysAhead: 30,
    timezone: 'Asia/Kolkata',
    // Holidays shown as closed in the booking calendar, for example ['2026-12-25'].
    // On PHP hosting staff can also block days and times from the admin panel.
    closedDates: [],
    // Visit length in minutes per booking reason (the slug from BOOKING_REASONS).
    // Reasons not listed use one slot. Confirm lengths with the doctor before adding any.
    durations: {},
    // Booking requests are deleted automatically this many days after the appointment.
    retentionDays: 365
  },
  credit: 'ScaleUP Digital',
  updated: '2026-12-09'
};

export const NAV = [
  { label: 'Treatments', href: 'treatments.html', mega: true },
  { label: 'About', href: 'about.html' },
  { label: 'Clinic', href: 'about.html#gallery' },
  { label: 'FAQ', href: 'faq.html' },
  { label: 'Contact', href: 'contact.html' }
];

// Facilities, from the clinic's own website.
export const FACILITIES = [
  { icon: 'scan', title: 'Digital X‑ray (RVG)', text: 'Low radiation imaging for a fast, accurate diagnosis you can see on screen.', photo: 'chair' },
  { icon: 'shield-check', title: 'Strict sterilisation', text: 'Instruments are autoclaved and the operatory is cleaned for every patient.', photo: 'storage' },
  { icon: 'armchair', title: 'Modern dental chairs', text: 'Ergonomic chairs that stay comfortable through longer procedures.', photo: 'room' },
  { icon: 'heart', title: 'Painless approach', text: 'Modern anaesthesia and a calm, friendly manner, even for nervous patients.', photo: 'treating' }
];

// Community work listed on the clinic's website.
export const COMMUNITY = [
  { title: 'Free check‑up camps', text: 'Community screenings that help catch dental problems early.' },
  { title: 'School oral health talks', text: 'Teaching children brushing habits that last a lifetime.' },
  { title: 'Senior smile care', text: 'Denture and gum care guidance for elders and their families.' }
];

// Short extracts from public Google reviews, quoted as written.
export const REVIEWS = [
  { name: 'Krushna Joshi', meta: 'Google review', text: 'Excellent experience. The treatment was completely painless, with high quality care and a very professional approach. The clinic is spotlessly clean, hygienic, and has a pleasant environment.' },
  { name: 'Ashutosh', meta: 'Google review', text: 'I recently had an extensive dental treatment done here and had a great experience. The procedure was completed smoothly with minimal discomfort. The clinic was clean and well maintained.' },
  { name: 'Gulab Suthar', meta: 'Google review, Local Guide', text: 'From the moment you walk in, you can see how much they prioritize cleanliness and sterilization.' },
  { name: 'Uday Patil', meta: 'Google review', text: 'I visited for a dental implant and was blown away by the level of care.' }
];

export const PROCESS = [
  { title: 'Examine.', text: 'A full checkup with digital RVG imaging, usually done in a single sitting.', photo: 'tools' },
  { title: 'Explain.', text: 'Every option, the number of sittings and the fee, explained before anything begins.', photo: 'consult' },
  { title: 'Treat.', text: 'Modern anaesthesia and gentle technique for a calm, comfortable visit.', photo: 'teamCare' },
  { title: 'Follow up.', text: 'Review visits and simple home care advice so your result lasts.', photo: 'smileClose' }
];

// General questions. Treatment specific questions live with each treatment.
export const FAQS = [
  { cat: 'Visits and booking', q: 'How do I book an appointment?', a: 'Use the booking form on this website, call +91 70666 14321 or send a message on WhatsApp. The clinic confirms every appointment by phone or WhatsApp.' },
  { cat: 'Visits and booking', q: 'What are the clinic timings?', a: 'Monday to Saturday, 10 AM to 2 PM and 5 PM to 9 PM. The clinic is closed on Sundays.' },
  { cat: 'Visits and booking', q: 'Where is the clinic?', a: '03, Janta Bazar, Shivshakti Nagar, CIDCO, Nashik 422008. It is opposite Bombay Tailor, near Laxmi Sweets.' },
  { cat: 'Visits and booking', q: 'What should I bring to my first visit?', a: 'Bring any previous dental X‑rays or reports, a list of the medicines you take, and tell the doctor about health conditions such as diabetes, heart problems or pregnancy.' },
  { cat: 'Visits and booking', q: 'Will I know the cost before treatment?', a: 'Yes. Dr. Mahajan explains each option, the number of sittings and the fee at your consultation, before any treatment begins.' },
  { cat: 'Treatments', q: 'Is a root canal painful?', a: 'The tooth is numbed with local anaesthesia first, so most patients feel pressure rather than pain. Many find it relieves the pain they came in with.' },
  { cat: 'Treatments', q: 'How long do dental implants last?', a: 'With good oral hygiene and regular checkups, implants can last for many years. Each implant is planned after an examination and a digital X‑ray.' },
  { cat: 'Treatments', q: 'How long do braces or aligners take?', a: 'It depends on your teeth. Treatment commonly takes from several months to around two years. You get a timeline at your consultation.' },
  { cat: 'Treatments', q: 'Is professional teeth whitening safe?', a: 'Whitening done after an examination is considered safe for healthy teeth and gums. Some people feel temporary sensitivity. Crowns and fillings do not change colour.' },
  { cat: 'Children', q: 'When should my child first see a dentist?', a: 'Many dentists recommend a first visit by the first birthday, or within six months of the first tooth. Early visits are mostly about comfort and prevention.' },
  { cat: 'Children', q: 'Do you treat children?', a: 'Yes. Visits for children are kept short, patient and gentle so they feel safe in the chair.' },
  { cat: 'Aftercare', q: 'How often should I get a dental checkup?', a: 'Most people benefit from a checkup and cleaning about every six months. The doctor may suggest a different interval based on your teeth and gums.' },
  { cat: 'Aftercare', q: 'I have tooth pain. What should I do?', a: 'Call the clinic during opening hours so you can be seen. Until then, rinse with warm water and avoid very hot, cold or sweet food on that side. If you have facial swelling, fever or difficulty swallowing or breathing, seek urgent medical care straight away.' },
  { cat: 'Aftercare', q: 'Is the clinic open on Sundays?', a: 'No. The clinic is open Monday to Saturday, 10 AM to 2 PM and 5 PM to 9 PM.' }
];

// Reasons shown in the booking widget. Values match treatment slugs where possible.
export const BOOKING_REASONS = [
  { value: 'dental-checkup-and-cleaning', label: 'Checkup and cleaning', icon: 'tooth' },
  { value: 'tooth-pain', label: 'Tooth pain', icon: 'lightning' },
  { value: 'root-canal-treatment', label: 'Root canal', icon: 'first-aid-kit' },
  { value: 'tooth-fillings', label: 'Fillings', icon: 'drop-half' },
  { value: 'dental-implants', label: 'Implants', icon: 'screwdriver' },
  { value: 'crowns-bridges-and-dentures', label: 'Crowns, bridges or dentures', icon: 'crown-simple' },
  { value: 'braces-and-clear-aligners', label: 'Braces or aligners', icon: 'smiley' },
  { value: 'teeth-whitening-and-cosmetic-dentistry', label: 'Whitening and cosmetic', icon: 'sparkle' },
  { value: 'childrens-dentistry', label: "Child's visit", icon: 'baby' },
  { value: 'tooth-extraction-and-wisdom-teeth', label: 'Extraction or wisdom tooth', icon: 'scissors' },
  { value: 'gum-treatment', label: 'Gum problems', icon: 'drop' },
  { value: 'not-sure', label: 'Not sure yet', icon: 'question' }
];

// Symptom based treatment finder. Suggestions are a guide, never a diagnosis.
export const FINDER = [
  { id: 'pain', label: 'Tooth pain', icon: 'lightning', note: 'Pain can come from a cavity, a cracked tooth or an infected nerve. An examination and X‑ray will show the cause. Book soon so it does not get worse.', treatments: ['root-canal-treatment', 'tooth-fillings', 'tooth-extraction-and-wisdom-teeth'], reason: 'tooth-pain' },
  { id: 'sensitive', label: 'Sensitivity to cold or sweet', icon: 'snowflake', note: 'Sensitivity often comes from worn enamel, gum recession or an early cavity. It is usually simple to treat once the cause is found.', treatments: ['tooth-fillings', 'dental-checkup-and-cleaning', 'gum-treatment'], reason: 'dental-checkup-and-cleaning' },
  { id: 'bleeding', label: 'Bleeding gums', icon: 'drop', note: 'Bleeding while brushing is a common early sign of gum inflammation. A cleaning and good home care usually help.', treatments: ['gum-treatment', 'dental-checkup-and-cleaning'], reason: 'gum-treatment' },
  { id: 'missing', label: 'Missing teeth', icon: 'puzzle-piece', note: 'Gaps can be filled with an implant, a bridge or a denture. The right choice depends on your bone, gums and the teeth nearby.', treatments: ['dental-implants', 'crowns-bridges-and-dentures'], reason: 'dental-implants' },
  { id: 'crooked', label: 'Crooked or gapped teeth', icon: 'smiley', note: 'Braces and clear aligners move teeth gradually. Small gaps and uneven edges can sometimes be fixed with bonding.', treatments: ['braces-and-clear-aligners', 'teeth-whitening-and-cosmetic-dentistry'], reason: 'braces-and-clear-aligners' },
  { id: 'stains', label: 'Stains or yellow teeth', icon: 'sparkle', note: 'A professional cleaning removes many surface stains. Whitening can lighten deeper discolouration on healthy teeth.', treatments: ['teeth-whitening-and-cosmetic-dentistry', 'dental-checkup-and-cleaning'], reason: 'teeth-whitening-and-cosmetic-dentistry' },
  { id: 'broken', label: 'Chipped or broken tooth', icon: 'lightning-slash', note: 'Small chips can be repaired with tooth coloured filling material. A larger break may need a crown to protect the tooth.', treatments: ['tooth-fillings', 'crowns-bridges-and-dentures', 'teeth-whitening-and-cosmetic-dentistry'], reason: 'tooth-fillings' },
  { id: 'wisdom', label: 'Wisdom tooth trouble', icon: 'warning-circle', note: 'Pain or swelling at the back of the mouth often comes from a wisdom tooth with little room to grow. An X‑ray shows its position.', treatments: ['tooth-extraction-and-wisdom-teeth'], reason: 'tooth-extraction-and-wisdom-teeth' },
  { id: 'child', label: "My child's teeth", icon: 'baby', note: 'Short, gentle visits help children feel safe. Milk teeth need care too, because they guide the adult teeth into place.', treatments: ['childrens-dentistry'], reason: 'childrens-dentistry' },
  { id: 'checkup', label: 'Just a checkup', icon: 'calendar-check', note: 'A checkup every six months keeps treatment small. It includes an examination and, where needed, a digital X‑ray and cleaning.', treatments: ['dental-checkup-and-cleaning'], reason: 'dental-checkup-and-cleaning' }
];
