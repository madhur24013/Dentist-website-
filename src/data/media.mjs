// Media map. Clinic photos come from the clinic's own website and Google Maps
// listing. Stock photos come from Unsplash (free licence) and the hero video from
// Mixkit (free licence). Run `npm run localize` before launch to download every
// file into the site so nothing depends on third party servers.

const LH3 = 'https://lh3.googleusercontent.com/gps-cs-s/';
const SITE_IMG = 'https://advancedentalclinicnashik.com/';

export const MEDIA = {
  // Clinic photos (real)
  storefront: { type: 'site', src: SITE_IMG + 'clinic%20pic.jpeg', w: 1448, h: 1086, alt: "The entrance and blue signboard of Dr. Mahajan's Advanced Dental Clinic at Janta Bazar, CIDCO", fallback: 'waiting' },
  doctorDesk: { type: 'site', src: SITE_IMG + 'slider2%20(1).jpeg', w: 900, h: 1600, alt: 'Dr. Mandar Mahajan at his consultation desk', fallback: 'treating' },
  doctorSmile: { type: 'site', src: SITE_IMG + 'slider2%20(2).jpeg', w: 900, h: 1600, alt: 'Dr. Mandar Mahajan smiling in the consultation room', fallback: 'treating' },
  treating: { type: 'lh3', base: LH3 + 'ANWiy9QYY8n0_eKkIyBjYeAG4HjJOR_xGKqpemVEURHDqXSmXRf0XZcl8EX6HFfgweIiBdFeNR050Hd16dphHd3Y9_Gx2vB1OaezsZ255DRaAZ7g6_fqKjb02XV8-z7RlYiqdXf1dj-zgxHXl20D', w: 675, h: 1200, alt: 'Dr. Mahajan and his assistant treating a patient', fallback: 'teamCare' },
  room: { type: 'lh3', base: LH3 + 'ANWiy9RKfH_JvkyRcajsSMGSPBAEp1gBiIo7n3p0dYgOIs3hxlsO43C2lIp3l8NO9o8bWXghp0hU_7AipFLLMoy4slE8pLYXqO_05sWwrGMc6sAw5i89LkUH49SIX7UdqcmxieSUu974', w: 1200, h: 900, alt: 'The treatment room with a modern dental chair beside the staircase', fallback: 'office' },
  waiting: { type: 'lh3', base: LH3 + 'ANWiy9Ruu1bxAhgwgz9mqXL7rkzSxwPwtcepdGd0bXvZF73q3zoWGC-So2XNYUMJqkIBkouI7ocWBxvodzNjD6a-UFXY8YTVk3wACaeny-9LjqL1b3z05UswkOvnsEW90P9PyPk67Eds', w: 1200, h: 900, alt: 'The waiting area behind frosted glass', fallback: 'office' },
  chair: { type: 'lh3', base: LH3 + 'ANWiy9T45cGM7_znNMT5nW6AixkRuVURR2zhJpJhtI-w6o6YjXe4_GYCodBUcRwP963eae4OKpTHKnF6Fy4_9dk7Wy3sG0JKEqH5-0jE4Qnjzb1L4Q4ZGKTNynpR4taL4kWw0deGK-yeLL_eT12Y', w: 675, h: 1200, alt: 'Dental chair facing a wall mounted patient screen', fallback: 'office' },
  glass: { type: 'lh3', base: LH3 + 'ANWiy9QUX6xF9RA6EVPFUt5tCkA1ropbZk3qneQZNft3xmnDNcotk6_2iobateD04CJe35VFcetp4ayX2ULMTjdAbEbG2c5q3yc0lmxVSmEQV_hZhYIKSIA8-9WMXL_3EaCDB0Obv-bUzA', w: 803, h: 1200, alt: 'Glass partition leading to the operatory', fallback: 'office' },
  storage: { type: 'lh3', base: LH3 + 'ANWiy9RYHN5GwxkU_b0jaII2Koec8UVHbWMijUiP80upmKGAxYQB3fQCO2qTZa-wJtdbUPdoL6sZF3ZnXX0Z2Lxpg83tiG0WBjurOSkebjcgcjgDj9h0u6dJ8nuVqS4nbraXEY9nN-eIPs2jKnyi', w: 1200, h: 900, alt: 'Sterile storage cabinets and sink in the operatory', fallback: 'office' },
  reception: { type: 'lh3', base: LH3 + 'ANWiy9SaDYlKzU7909KDmlh5-81pKxJrrsojppybLS3naMy8SkH9wWVHkXDtvzugiZDROQM8dNS3PP6Fx8yoIh54f_GfIryoPucEwStsHp_SRe0b2XDQkzzMtEe18RyYib38qAwAi-MW', w: 900, h: 1200, alt: 'The reception desk', fallback: 'office' },
  stairs: { type: 'lh3', base: LH3 + 'ANWiy9R8XSaDRr39w_Yf2s83t3dFXHJ7_apO8dldNoZJzwFGf4x62ZP7nvJ_C0CS97tKFvJRTaZk9zzFAEm7WEw12HMsW09Zm4KmE4YBeya_Vqmp_j9POErGTsbzPOc_b-rCseOXuEyz6Q', w: 1200, h: 900, alt: 'Staircase with black rails inside the clinic', fallback: 'office' },
  cert: { type: 'lh3', base: LH3 + 'ANWiy9San3nNKHEhdUDpQqucUOdh0qYoIr11u4hEsdF-Dqpo7a1SA0qYfryVy3urp6EGuNNxPAhq90VBO6wqu5lBe0YlBto_DVbJQUNWmOeg7-8CRcRigsV_FvLPj3s2qMuVOCS1bwOBn05ImTU', w: 1200, h: 740, alt: "Dr. Mahajan's certificate from a hands on clear aligner workshop, Nashik 2024", fallback: 'aligners' },

  // Stock photos (Unsplash, free licence)
  office: { type: 'unsplash', id: 'photo-1629909613654-28e377c37b09', alt: 'A bright, modern dental operatory' },
  exam: { type: 'unsplash', id: 'photo-1606811971618-4486d14f3f99', alt: 'A dental examination with a mirror and probe' },
  checkup: { type: 'unsplash', id: 'photo-1681939282781-341ac4f61996', alt: 'A patient having a routine dental checkup' },
  xray: { type: 'unsplash', id: 'photo-1588776814546-1ffcf47267a5', alt: 'A dentist studying dental X‑rays on a light box' },
  implantModel: { type: 'unsplash', id: 'photo-1593022356769-11f762e25ed9', alt: 'A model of a dental implant between natural teeth' },
  aligners: { type: 'unsplash', id: 'photo-1564420228450-d9a5bc8d6565', alt: 'Clear aligners and their case held in two hands' },
  alignersWear: { type: 'unsplash', id: 'photo-1777793636393-a0fec488f3fb', alt: 'A person fitting clear aligners onto their teeth' },
  bracesModel: { type: 'unsplash', id: 'photo-1720685193964-4529228a33c1', alt: 'Dental models showing teeth with braces' },
  kidCheck: { type: 'unsplash', id: 'photo-1653508310895-62141575a3a9', alt: 'A young boy relaxed in the dental chair during a checkup' },
  smileClose: { type: 'unsplash', id: 'photo-1677026010083-78ec7f1b84ed', alt: 'A close up of a healthy, natural smile' },
  smileRed: { type: 'unsplash', id: 'photo-1769559893692-c6d0623bf8e4', alt: 'A bright, even smile after cosmetic treatment' },
  consult: { type: 'unsplash', id: 'photo-1777331903190-341a3dd0441b', alt: 'A dentist explaining a treatment plan to a patient' },
  procedure: { type: 'unsplash', id: 'photo-1588776814546-daab30f310ce', alt: 'Two dental professionals carrying out a procedure' },
  tools: { type: 'unsplash', id: 'photo-1606811856475-5e6fcdc6e509', alt: 'A dental mirror and explorer on a white surface' },
  teamCare: { type: 'unsplash', id: 'photo-1758205308106-5760d0227cc7', alt: 'A dental team providing gentle care to a patient' },
  dentures: { type: 'unsplash', id: 'photo-1562330743-fbc6ef07ca78', alt: 'A full set of dentures on a stand' },
  gumExam: { type: 'unsplash', id: 'photo-1663755489920-5e09f66d011a', alt: "A dentist in blue gloves examining a patient's gums" }
};

export const VIDEO = {
  hero: {
    hd: 'https://assets.mixkit.co/videos/12139/12139-1080.mp4',
    sd: 'https://assets.mixkit.co/videos/12139/12139-720.mp4',
    poster: 'office'
  }
};

// Hosts used by remote media. Kept in one place so the security policy and the
// localize tool stay in sync with the media map.
export const MEDIA_HOSTS = {
  img: ['https://images.unsplash.com', 'https://lh3.googleusercontent.com', 'https://advancedentalclinicnashik.com'],
  media: ['https://assets.mixkit.co']
};
