// Treatment content. Patient education only, written to be general and accurate.
// Nothing here promises results, prices or timelines for a specific patient.

export const TREATMENTS = [
  {
    slug: 'dental-checkup-and-cleaning',
    name: 'Checkup, X‑ray and cleaning',
    short: 'A full examination with a digital RVG X‑ray, followed by professional scaling and polishing.',
    icon: 'tooth',
    image: 'checkup',
    chapter: 0,
    metaTitle: 'Dental Checkup, X‑ray and Teeth Cleaning in CIDCO, Nashik',
    metaDesc: 'Routine dental checkups with digital RVG X‑ray, scaling and polishing at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik. Book online or call +91 70666 14321.',
    includes: ['Consultation and oral examination', 'Digital RVG X‑ray', 'Scaling and tartar removal', 'Polishing', 'Bad breath assessment', 'Oral hygiene counselling'],
    intro: [
      'A routine checkup is the simplest way to keep treatment small. Dr. Mahajan examines your teeth, gums and bite, takes a digital X‑ray where it helps, and explains anything he finds before suggesting a plan.',
      'Professional cleaning removes the hardened tartar that brushing alone cannot. It helps keep gums healthy, freshens breath and makes early problems easier to spot.'
    ],
    signsTitle: 'A good time to book if',
    signs: ['It has been more than six months since your last visit', 'Your gums bleed when you brush', 'You notice tartar, stains or bad breath', 'You want a second opinion before starting treatment'],
    steps: [
      { t: 'Conversation', d: 'Your concerns, medical history and the medicines you take.' },
      { t: 'Examination', d: 'Teeth, gums, bite and the soft tissues of the mouth are checked.' },
      { t: 'Digital RVG X‑ray', d: 'Low radiation images of any area that needs a closer look, shown on screen.' },
      { t: 'Scaling and polishing', d: 'Ultrasonic scaling removes tartar, then polishing smooths the surface to slow new build up.' },
      { t: 'Your plan', d: 'Findings, options, sittings and fees explained before any further treatment.' }
    ],
    aftercare: ['Mild gum tenderness for a day after scaling is normal', 'Brush twice a day with a fluoride toothpaste and clean between your teeth daily', 'Book your next checkup in about six months, or as advised'],
    faqs: [
      ['Does scaling damage the teeth?', 'No. Scaling removes hardened deposits from the surface of the teeth. Some people notice mild sensitivity for a short time afterwards, which usually settles on its own.'],
      ['Is a dental X‑ray safe?', 'Digital RVG sensors need a very low dose of radiation compared with older film. X‑rays are taken only when they help the diagnosis. Tell the doctor if you are pregnant.'],
      ['How often should I get a checkup?', 'Most people benefit from a checkup about every six months. The doctor may suggest a different interval based on your gums and history.']
    ],
    related: ['tooth-fillings', 'gum-treatment', 'teeth-whitening-and-cosmetic-dentistry']
  },
  {
    slug: 'tooth-fillings',
    name: 'Tooth coloured fillings',
    short: 'Repair cavities, chips and worn areas with fillings that match the natural shade of your teeth.',
    icon: 'drop-half',
    image: 'exam',
    chapter: 0,
    metaTitle: 'Tooth Coloured Fillings and Cavity Treatment in CIDCO, Nashik',
    metaDesc: 'Composite, tooth coloured fillings for cavities, chips and sensitivity at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik. Book a visit online.',
    includes: ['Cavity treatment', 'Tooth coloured composite fillings', 'Repair of chipped edges', 'Tooth sensitivity treatment', 'Replacement of old fillings'],
    intro: [
      'When decay is caught early, a filling is usually all it takes. The decayed part of the tooth is removed and the space is rebuilt with composite, a tooth coloured material that bonds to the tooth and blends in with your smile.',
      'Fillings also repair small chips and worn areas, and can ease sensitivity caused by exposed parts of the tooth.'
    ],
    signsTitle: 'Signs you may need a filling',
    signs: ['Sensitivity to sweet, hot or cold food', 'A dark spot or a small hole in a tooth', 'Food getting stuck in the same place', 'A chipped or rough edge'],
    steps: [
      { t: 'Examine', d: 'The tooth is checked and an X‑ray shows how deep the cavity goes.' },
      { t: 'Numb', d: 'Local anaesthesia is used where needed so you stay comfortable.' },
      { t: 'Clean', d: 'Decay is removed and the tooth is cleaned and prepared.' },
      { t: 'Rebuild', d: 'Composite is bonded in thin layers and hardened with a curing light.' },
      { t: 'Shape and polish', d: 'The filling is shaped and polished so your bite feels natural.' }
    ],
    aftercare: ['You can eat once the numbness wears off', 'Mild sensitivity for a few days can happen and usually settles', 'If your bite feels high or uneven, call the clinic so it can be adjusted'],
    faqs: [
      ['How long does a filling take?', 'Most single fillings are done in one visit. The time depends on the size and position of the cavity.'],
      ['What if the cavity is very deep?', 'If decay has reached the nerve, a filling may not be enough and a root canal treatment may be needed. The X‑ray helps decide this.'],
      ['Can old silver fillings be replaced?', 'Worn or broken metal fillings can often be replaced with tooth coloured composite. The doctor will check whether replacement is advisable for your tooth.']
    ],
    related: ['root-canal-treatment', 'dental-checkup-and-cleaning', 'crowns-bridges-and-dentures']
  },
  {
    slug: 'root-canal-treatment',
    name: 'Root canal treatment',
    short: 'Save an infected or badly decayed tooth instead of removing it, under modern anaesthesia.',
    icon: 'first-aid-kit',
    image: 'xray',
    chapter: 1,
    metaTitle: 'Painless Root Canal Treatment (RCT) in CIDCO, Nashik',
    metaDesc: 'Root canal treatment with modern anaesthesia, including single visit and rotary RCT where suitable, at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik.',
    includes: ['Conventional root canal treatment', 'Single visit root canal treatment', 'Rotary root canal treatment', 'Root canal retreatment', 'Front teeth and molars'],
    intro: [
      'Inside every tooth is soft pulp with nerves and blood vessels. When deep decay, a crack or an injury lets bacteria reach it, the pulp can become inflamed or infected.',
      'Root canal treatment removes the infected pulp, cleans and seals the canals inside the root, and lets you keep your natural tooth. Single visit and rotary root canal treatment are offered where they suit the tooth.'
    ],
    signsTitle: 'Signs that point to a root canal',
    signs: ['Lingering pain with hot or cold food', 'Pain when chewing or biting', 'Swelling or a pimple on the gum near a tooth', 'A tooth that has darkened after an injury'],
    steps: [
      { t: 'Diagnosis', d: 'A digital X‑ray shows the roots and the extent of the infection.' },
      { t: 'Anaesthesia', d: 'The area is numbed so you feel pressure rather than pain.' },
      { t: 'Cleaning the canals', d: 'Infected pulp is removed and the canals are cleaned and shaped with fine instruments.' },
      { t: 'Sealing', d: 'The canals are filled and sealed to keep bacteria out.' },
      { t: 'Restoring', d: 'The tooth is rebuilt and usually protected with a crown.' }
    ],
    aftercare: ['Some tenderness for a few days is common. Take medicines exactly as prescribed', 'Avoid chewing hard food on the tooth until the final restoration is placed', 'Keep your follow up appointments so the tooth can be checked'],
    faqs: [
      ['Is root canal treatment painful?', 'The tooth is numbed before treatment, so most patients feel pressure rather than pain. Many people find it relieves the pain they came in with.'],
      ['How many visits will I need?', 'Some teeth can be treated in a single visit, others need two or more. It depends on the tooth and the infection. You will know the plan before you start.'],
      ['Why do I need a crown afterwards?', 'A tooth that needed a root canal has often lost a lot of its structure. A crown helps protect it from breaking when you chew.']
    ],
    related: ['crowns-bridges-and-dentures', 'tooth-fillings', 'tooth-extraction-and-wisdom-teeth']
  },
  {
    slug: 'gum-treatment',
    name: 'Gum treatment',
    short: 'Treat bleeding gums, gum disease and bad breath before they lead to loose teeth.',
    icon: 'drop',
    image: 'gumExam',
    chapter: 1,
    metaTitle: 'Gum Treatment for Bleeding Gums and Gum Disease in CIDCO, Nashik',
    metaDesc: 'Treatment for bleeding gums, gum disease and bad breath, from deep cleaning to gum surgery, at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik.',
    includes: ['Gum examination', 'Deep cleaning', 'Treatment of bleeding gums', 'Gum surgery when needed', 'Bad breath assessment'],
    intro: [
      'Gum disease often starts quietly, with a little bleeding while brushing. If plaque and tartar stay on the teeth, the gums become inflamed and, over time, the bone that holds the teeth can be affected.',
      'Early treatment is simple and can stop gum disease from progressing. More advanced cases can be controlled with deep cleaning, regular maintenance and, where needed, gum surgery.'
    ],
    signsTitle: 'Signs of gum problems',
    signs: ['Gums that bleed when brushing or flossing', 'Red, swollen or tender gums', 'Bad breath that does not go away', 'Gums pulling back or teeth feeling loose'],
    steps: [
      { t: 'Gum examination', d: 'Gums are checked and the depth of the gum pockets is measured.' },
      { t: 'X‑ray', d: 'An X‑ray shows the level of bone around the teeth.' },
      { t: 'Deep cleaning', d: 'Scaling and root planing remove deposits from above and below the gum line.' },
      { t: 'Advanced care', d: 'Gum surgery is considered for advanced cases, explained fully in advance.' },
      { t: 'Maintenance', d: 'Regular reviews and a home care plan keep the gums stable.' }
    ],
    aftercare: ['Brush gently twice a day along the gum line', 'Clean between your teeth every day', 'Avoid tobacco, which makes gum disease worse', 'Keep your maintenance appointments'],
    faqs: [
      ['Is bleeding while brushing normal?', 'No. Bleeding gums are a common early sign of gum inflammation. A checkup and professional cleaning usually help.'],
      ['Can gum disease be cured?', 'Early gum disease can usually be reversed with professional cleaning and good home care. More advanced disease can be controlled with treatment and regular maintenance.'],
      ['Does gum disease cause bad breath?', 'It can. Bacteria under the gums and on the tongue are common causes of bad breath that does not go away.']
    ],
    related: ['dental-checkup-and-cleaning', 'dental-implants', 'tooth-extraction-and-wisdom-teeth']
  },
  {
    slug: 'tooth-extraction-and-wisdom-teeth',
    name: 'Extractions and wisdom teeth',
    short: 'Gentle removal of teeth that cannot be saved, and of painful or impacted wisdom teeth.',
    icon: 'scissors',
    image: 'procedure',
    chapter: 1,
    metaTitle: 'Tooth Extraction and Wisdom Tooth Removal in CIDCO, Nashik',
    metaDesc: 'Gentle tooth extraction and wisdom tooth removal under local anaesthesia, with clear aftercare, at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik.',
    includes: ['Simple extractions', 'Wisdom tooth removal', 'Impacted wisdom teeth', 'Aftercare and review'],
    intro: [
      'Saving your natural tooth is always the first goal. When a tooth is too damaged to repair, or a wisdom tooth does not have room to come in properly, removing it can prevent pain and infection.',
      'The procedure is done under local anaesthesia, and you leave with clear instructions for the days that follow.'
    ],
    signsTitle: 'When removal may be advised',
    signs: ['A tooth broken or decayed beyond repair', 'A wisdom tooth causing pain, swelling or trapped food', 'Wisdom teeth stuck under the gum or bone', 'Crowding, when advised as part of orthodontic treatment'],
    steps: [
      { t: 'Examination and X‑ray', d: 'The roots and the nearby structures are checked before anything is planned.' },
      { t: 'Anaesthesia', d: 'The area is numbed with local anaesthesia.' },
      { t: 'Removal', d: 'A simple extraction, or minor surgery for an impacted wisdom tooth.' },
      { t: 'Aftercare', d: 'Gauze, medicines if needed and written aftercare instructions.' },
      { t: 'Review', d: 'A follow up visit if stitches were placed or healing needs checking.' }
    ],
    aftercare: ['Bite on the gauze as advised to control bleeding', 'Do not rinse, spit forcefully or use a straw for the first 24 hours', 'Eat soft, cool food and avoid smoking', 'Take medicines exactly as prescribed. Call the clinic if bleeding, swelling or pain gets worse'],
    faqs: [
      ['Do all wisdom teeth need removal?', 'No. Wisdom teeth that come in properly and can be cleaned may not need removal. The X‑ray helps decide.'],
      ['How long is recovery?', 'Most people feel better within a few days after a simple extraction. Wisdom tooth surgery can take a little longer. You will get advice specific to your case.'],
      ['What can replace an extracted tooth?', 'Options include an implant, a bridge or a denture. The doctor can discuss these before the extraction.']
    ],
    related: ['dental-implants', 'crowns-bridges-and-dentures', 'root-canal-treatment']
  },
  {
    slug: 'dental-implants',
    name: 'Dental implants',
    short: 'A fixed, natural looking replacement for missing teeth, planned on a digital X‑ray.',
    icon: 'screwdriver',
    image: 'implantModel',
    chapter: 2,
    metaTitle: 'Dental Implants for Missing Teeth in CIDCO, Nashik',
    metaDesc: 'Dental implants planned on a digital X‑ray to replace one or more missing teeth, at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik. Book a consultation.',
    includes: ['Single tooth implants', 'Implants for several missing teeth', 'Implant crowns', 'Implant planning with X‑ray'],
    intro: [
      'A dental implant is a small titanium post placed in the jawbone where a tooth is missing. Once it has bonded with the bone, a crown is fixed on top.',
      'Implants do not rely on the neighbouring teeth for support, and they look and feel close to natural teeth.'
    ],
    signsTitle: 'Implants may suit you if',
    signs: ['You have one or more missing teeth', 'Your dentures feel loose or uncomfortable', 'You have healthy gums and enough jawbone, checked with an X‑ray', 'You are in good general health. Tell the doctor about diabetes, smoking or medicines'],
    steps: [
      { t: 'Consultation and X‑ray', d: 'The bone and gums are checked and the implant is planned.' },
      { t: 'Placement', d: 'The implant is placed in the jawbone under local anaesthesia.' },
      { t: 'Healing', d: 'The implant bonds with the bone, which usually takes a few months.' },
      { t: 'The crown', d: 'A crown is made to match your teeth and fixed onto the implant.' },
      { t: 'Reviews', d: 'Regular checkups keep the implant and the gums around it healthy.' }
    ],
    aftercare: ['Follow the soft diet and medicines advised after the procedure', 'Keep the area clean as instructed and avoid smoking, which slows healing', 'Clean around the implant daily and keep your regular checkups'],
    faqs: [
      ['How long does the whole process take?', 'It usually takes a few months from placement to the final crown, because the implant needs time to bond with the bone. Your timeline is explained at the consultation.'],
      ['Am I suitable for an implant?', 'Most adults with healthy gums and enough bone are suitable. Some medical conditions and smoking can affect healing, so the doctor reviews your history and X‑ray first.'],
      ['How long do implants last?', 'With good oral hygiene and regular checkups, implants can last for many years.']
    ],
    related: ['crowns-bridges-and-dentures', 'tooth-extraction-and-wisdom-teeth', 'gum-treatment']
  },
  {
    slug: 'crowns-bridges-and-dentures',
    name: 'Crowns, bridges and dentures',
    short: 'Protect weak teeth with crowns, and replace missing teeth with fixed bridges or removable dentures.',
    icon: 'crown-simple',
    image: 'dentures',
    chapter: 2,
    metaTitle: 'Dental Crowns, Bridges and Dentures in CIDCO, Nashik',
    metaDesc: 'Crowns for broken or root canal treated teeth, fixed bridges and full or partial dentures at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik.',
    includes: ['Crowns (caps)', 'Fixed bridges', 'Partial dentures', 'Complete dentures', 'Denture adjustments'],
    intro: [
      'A crown is a cap that covers and protects a weak or broken tooth. A bridge replaces one or more missing teeth by anchoring false teeth to the teeth on either side. Dentures are removable replacements for several or all of the teeth.',
      'The right option depends on how many teeth are missing and the health of the teeth that remain.'
    ],
    signsTitle: 'This may suit you if you have',
    signs: ['A tooth that is cracked, heavily filled or root canal treated', 'One or a few missing teeth with healthy neighbours', 'Several or all teeth missing', 'Old dentures that are loose or uncomfortable'],
    steps: [
      { t: 'Examination', d: 'An examination and X‑ray help choose the right option.' },
      { t: 'Preparation', d: 'The teeth are prepared and measurements or impressions are taken.' },
      { t: 'Temporary cover', d: 'Teeth are protected while your crown, bridge or denture is made.' },
      { t: 'Fitting', d: 'The final work is fitted, the bite is checked and adjusted.' },
      { t: 'Review', d: 'A short review visit to fine tune comfort.' }
    ],
    aftercare: ['Avoid very hard or sticky food on new crowns for the first day', 'Clean under bridges daily with floss threaders or small brushes', 'Clean dentures daily and remove them at night if advised', 'New dentures can feel strange at first. Sore spots can be adjusted'],
    faqs: [
      ['Do I need a crown or a filling?', 'Small cavities are filled. When a tooth has lost a lot of structure or has had a root canal, a crown protects it better. The doctor explains which suits your tooth.'],
      ['Should I choose a bridge or an implant?', 'A bridge uses the neighbouring teeth for support, while an implant stands on its own. Each has advantages that are discussed at your consultation.'],
      ['How long does it take to get used to dentures?', 'Most people need a few weeks to get comfortable speaking and eating with new dentures. Small adjustments help along the way.']
    ],
    related: ['dental-implants', 'root-canal-treatment', 'tooth-fillings']
  },
  {
    slug: 'braces-and-clear-aligners',
    name: 'Braces and clear aligners',
    short: 'Straighten crowded, gapped or misaligned teeth with braces or near invisible clear aligners.',
    icon: 'smiley',
    image: 'bracesModel',
    chapter: 3,
    metaTitle: 'Braces and Clear Aligners in CIDCO, Nashik',
    metaDesc: 'Metal braces and clear aligners for crowded, gapped or misaligned teeth at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik. Book an orthodontic consultation.',
    includes: ['Metal braces', 'Clear aligners', 'Treatment planning with photos and X‑rays', 'Retainers'],
    intro: [
      'Straighter teeth are easier to clean and can improve the way your teeth meet. Braces use brackets and wires to move teeth gradually. Clear aligners are removable, transparent trays that you change in sequence.',
      'Dr. Mahajan has completed a hands on clinical workshop in clear aligners, held in Nashik in 2024.'
    ],
    signsTitle: 'Braces or aligners can help with',
    signs: ['Crowded or overlapping teeth', 'Gaps between the teeth', 'Protruding teeth or a bite that does not meet properly', 'Teens and adults with healthy teeth and gums'],
    steps: [
      { t: 'Consultation', d: 'Photos and X‑rays show how your teeth and bite line up.' },
      { t: 'Your plan', d: 'The options and the expected timeline are explained.' },
      { t: 'Starting', d: 'Braces are fitted, or your first set of aligners is issued.' },
      { t: 'Reviews', d: 'Regular visits to check progress and make adjustments.' },
      { t: 'Retainers', d: 'Retainers hold the teeth in their new position.' }
    ],
    aftercare: ['Wear aligners for the hours advised each day', 'Brush carefully around brackets and avoid hard or sticky food with braces', 'Wear your retainers as advised, or the teeth can move back'],
    faqs: [
      ['Should I choose braces or aligners?', 'Both can work well. Aligners are removable and less visible but need discipline to wear. Braces are fixed and suit a wide range of cases. The doctor recommends what fits your teeth and routine.'],
      ['How long does treatment take?', 'It depends on your case. Treatment commonly takes from several months to around two years.'],
      ['Do braces hurt?', 'Teeth can feel sore for a few days after fitting and after adjustments. This usually settles quickly.']
    ],
    related: ['teeth-whitening-and-cosmetic-dentistry', 'dental-checkup-and-cleaning', 'childrens-dentistry']
  },
  {
    slug: 'teeth-whitening-and-cosmetic-dentistry',
    name: 'Whitening and cosmetic dentistry',
    short: 'Brighter, more even smiles with professional whitening, bonding and smile design.',
    icon: 'sparkle',
    image: 'smileRed',
    chapter: 3,
    metaTitle: 'Teeth Whitening and Cosmetic Dentistry in CIDCO, Nashik',
    metaDesc: 'Professional teeth whitening, composite bonding, veneers and smile design at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik. Book a smile consultation.',
    includes: ['Professional teeth whitening', 'Composite bonding', 'Veneers', 'Smile design', 'Smile makeovers'],
    intro: [
      'Cosmetic dentistry improves the way your smile looks while keeping your teeth healthy. Options include professional whitening for stains, composite bonding to repair chips and close small gaps, and veneers or crowns to change shape and shade.',
      'Every plan starts with an examination, because whitening and cosmetic work should only be done on healthy teeth and gums.'
    ],
    signsTitle: 'People often ask about',
    signs: ['Yellowing or stains from tea, coffee or tobacco', 'Chipped or uneven edges', 'Small gaps between the front teeth', 'Planning a smile for a wedding or special occasion'],
    steps: [
      { t: 'Smile consultation', d: 'Your goals, the shade of your teeth and the options are discussed.' },
      { t: 'Healthy base', d: 'Cleaning, and treatment of any cavities or gum problems, comes first.' },
      { t: 'Treatment', d: 'Whitening, bonding or veneer preparation, as planned.' },
      { t: 'Finishing', d: 'Final shaping, polishing and a review of the result.' }
    ],
    aftercare: ['Avoid strongly coloured food and drinks for 48 hours after whitening', 'Some temporary sensitivity after whitening is common', 'Regular cleanings help the result last longer'],
    faqs: [
      ['Is teeth whitening safe?', 'Professional whitening done after an examination is considered safe for healthy teeth. Temporary sensitivity can occur. Crowns and fillings do not change colour with whitening.'],
      ['How long does whitening last?', 'Results vary with diet and habits such as tea, coffee and tobacco. Touch ups may be needed over time.'],
      ['What is composite bonding?', 'Tooth coloured composite is shaped directly on the tooth to repair chips, close small gaps or improve shape, usually in a single visit.']
    ],
    related: ['braces-and-clear-aligners', 'dental-checkup-and-cleaning', 'crowns-bridges-and-dentures']
  },
  {
    slug: 'childrens-dentistry',
    name: "Children's dentistry",
    short: 'Gentle, patient visits that help children feel safe and build healthy habits early.',
    icon: 'baby',
    image: 'kidCheck',
    chapter: 4,
    metaTitle: "Children's Dentist in CIDCO, Nashik",
    metaDesc: "Gentle children's dentistry, first dental visits, fillings for milk teeth and prevention advice at Dr. Mahajan's Advanced Dental Clinic, CIDCO, Nashik.",
    includes: ['First dental visits', 'Checkups and cleaning', 'Fillings for milk teeth', 'Brushing and diet advice', 'Habit guidance'],
    intro: [
      "Children's teeth need care from the very first tooth. Short, friendly visits help children get used to the dental chair before there is ever a problem.",
      'Milk teeth matter too. They help children chew and speak, and they hold space for the adult teeth that follow.'
    ],
    signsTitle: 'Bring your child in for',
    signs: ['A first dental visit', 'Dark spots, holes or pain in milk teeth', 'Questions about thumb sucking or crowding', 'Routine checkups every six months'],
    steps: [
      { t: 'A gentle start', d: 'A friendly introduction to the chair and the instruments.' },
      { t: 'Examination', d: 'Teeth, gums and bite are checked.' },
      { t: 'Cleaning and advice', d: 'A cleaning and brushing tips suited to your child\'s age.' },
      { t: 'Treatment if needed', d: 'Fillings or other care, always explained to you first.' },
      { t: 'Home habits', d: 'Simple advice on diet, brushing and habits at home.' }
    ],
    aftercare: ['Help your child brush twice a day until they can do it well on their own', 'Limit sugary snacks and drinks between meals', 'Avoid putting a child to sleep with a bottle of milk or juice'],
    faqs: [
      ['When should my child first see a dentist?', 'Many dentists recommend a first visit by the first birthday, or within six months of the first tooth. An early visit is mostly about comfort and prevention.'],
      ['Do milk teeth really need fillings?', 'Often, yes. Decay in milk teeth can cause pain and infection and can affect the adult teeth underneath. The doctor explains the options.'],
      ['How can I prepare my child for the visit?', 'Talk about the visit in simple, positive words and avoid words like hurt or injection. A favourite toy can help too.']
    ],
    related: ['dental-checkup-and-cleaning', 'tooth-fillings', 'braces-and-clear-aligners']
  }
];

export const CHAPTERS = [
  { n: '01', title: 'Check and clean', tone: 'iv2', image: 'checkup', text: 'The visits that keep treatment small.' },
  { n: '02', title: 'Save the tooth', tone: 'lime', image: 'xray', text: 'Treat pain, infection and gum problems early.' },
  { n: '03', title: 'Replace what is missing', tone: 'cobalt', image: 'implantModel', text: 'Fixed and removable options for missing teeth.' },
  { n: '04', title: 'Straighten and refine', tone: 'coral', image: 'alignersWear', text: 'Straighter, brighter, more even smiles.' },
  { n: '05', title: 'Little patients', tone: 'ink', image: 'kidCheck', text: 'Gentle first visits and healthy habits.' }
];

export const bySlug = Object.fromEntries(TREATMENTS.map((t) => [t.slug, t]));
