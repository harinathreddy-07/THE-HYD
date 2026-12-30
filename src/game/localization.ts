import type { DistrictId, LanguageCode } from './types';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  rtl: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', rtl: false },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', rtl: false },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', rtl: false },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', rtl: false },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', rtl: false },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', rtl: false },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', rtl: true },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', rtl: false },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', rtl: false },
];

export type StringKey =
  | 'appTitle'
  | 'designedBy'
  | 'enterCity'
  | 'resume'
  | 'pause'
  | 'restart'
  | 'returnTitle'
  | 'graphicsPreset'
  | 'language'
  | 'weather'
  | 'clear'
  | 'monsoon'
  | 'timeOfDay'
  | 'day'
  | 'dusk'
  | 'night'
  | 'hp'
  | 'stamina'
  | 'reputation'
  | 'ammo'
  | 'reload'
  | 'fight'
  | 'shoot'
  | 'aim'
  | 'block'
  | 'dodge'
  | 'run'
  | 'interact'
  | 'weapon'
  | 'gas'
  | 'brake'
  | 'handbrake'
  | 'horn'
  | 'lights'
  | 'exitVehicle'
  | 'enterVehicle'
  | 'mapTitle'
  | 'close'
  | 'fastTravel'
  | 'district_secunderabad'
  | 'district_hussain_sagar'
  | 'district_hitec_city'
  | 'district_old_city'
  | 'legend_home'
  | 'legend_hotel'
  | 'legend_cinema'
  | 'legend_hospital'
  | 'legend_railway'
  | 'legend_cafe'
  | 'legend_pub'
  | 'legend_amusement'
  | 'legend_stage'
  | 'legend_govt'
  | 'legend_crime'
  | 'legend_park'
  | 'legend_water'
  | 'legend_road'
  | 'houseTitle'
  | 'houseRest'
  | 'houseWardrobe'
  | 'houseIntel'
  | 'houseParking'
  | 'venueCafeChai'
  | 'venueCafeMeal'
  | 'venuePubIntel'
  | 'venueRideWheel'
  | 'venueListenSpeech'
  | 'deescalateTitle'
  | 'deescalateCalm'
  | 'deescalateOutsmart'
  | 'deescalateAlert'
  | 'deescalateFight'
  | 'crimeAlert'
  | 'crimeResolvedPeace'
  | 'crimeResolvedForce'
  | 'fallenBanner'
  | 'fallenSubtitle'
  | 'continueCitizen'
  | 'generation'
  | 'resolvedCount'
  | 'civicTrust'
  | 'controlsHint'
  | 'scrollHint'
  | 'stopSkyline'
  | 'stopCharminar'
  | 'stopTankBund'
  | 'stopHouse';

type Dictionary = Record<StringKey, string>;

const EN: Dictionary = {
  appTitle: 'THE HYD',
  designedBy: 'Designed by HARINATH REDDY ALGUVELLY',
  enterCity: 'Enter City',
  resume: 'Resume',
  pause: 'Paused',
  restart: 'Reset Citizen',
  returnTitle: 'Title Showcase',
  graphicsPreset: 'Graphics',
  language: 'Language',
  weather: 'Weather',
  clear: 'Clear',
  monsoon: 'Monsoon',
  timeOfDay: 'Clock',
  day: 'Morning',
  dusk: 'Dusk',
  night: 'Night',
  hp: 'HP',
  stamina: 'STM',
  reputation: 'TRUST',
  ammo: 'AMMO',
  reload: 'Reload',
  fight: 'Fight',
  shoot: 'Shoot',
  aim: 'Aim',
  block: 'Block',
  dodge: 'Dodge',
  run: 'Run',
  interact: 'Act',
  weapon: 'Swap',
  gas: 'Gas',
  brake: 'Brake',
  handbrake: 'Drift',
  horn: 'Horn',
  lights: 'Lights',
  exitVehicle: 'Exit',
  enterVehicle: 'Drive',
  mapTitle: 'Hyderabad City Map',
  close: 'Close',
  fastTravel: 'Go Here',
  district_secunderabad: 'Secunderabad · Home Lane',
  district_hussain_sagar: 'Hussain Sagar & Tank Bund',
  district_hitec_city: 'HITEC City & Event Grounds',
  district_old_city: 'Old City · Charminar',
  legend_home: 'Home House',
  legend_hotel: 'Hotels',
  legend_cinema: 'Cinemas',
  legend_hospital: 'Hospitals',
  legend_railway: 'Railways',
  legend_cafe: 'Irani Cafés',
  legend_pub: 'Lounges',
  legend_amusement: 'Amusement',
  legend_stage: 'Live Stage',
  legend_govt: 'Civic / Govt',
  legend_crime: 'Crime Alert',
  legend_park: 'Parks',
  legend_water: 'Lakes / River',
  legend_road: 'Major Roads',
  houseTitle: 'Hyderabadi Courtyard House',
  houseRest: 'Rest & Advance Clock',
  houseWardrobe: 'Switch Outfit',
  houseIntel: 'Read Intel Desk',
  houseParking: 'Retrieve Saved Vehicle',
  venueCafeChai: 'Irani Chai & Osmania (+25 HP)',
  venueCafeMeal: 'Hyderabadi Biryani (+60 HP)',
  venuePubIntel: 'Ask Bartender for Crime Lead',
  venueRideWheel: 'View City from Ferris Wheel',
  venueListenSpeech: 'Listen to Public Address',
  deescalateTitle: 'Tactical De-escalation',
  deescalateCalm: 'Use Calm Authority',
  deescalateOutsmart: 'Bluff Security Patrol',
  deescalateAlert: 'Alert Nearby Citizens',
  deescalateFight: 'Subdue in Combat',
  crimeAlert: 'Disturbance reported nearby. Check your map.',
  crimeResolvedPeace: 'Threat defused peacefully. Citizens thank you.',
  crimeResolvedForce: 'Suspect stopped. Neighborhood secured.',
  fallenBanner: 'A Citizen Has Fallen. Another Steps Up.',
  fallenSubtitle: 'Hyderabad endures. A new ordinary citizen inherits your courtyard house.',
  continueCitizen: 'Step Into Hyderabad',
  generation: 'Citizen #',
  resolvedCount: 'Resolved',
  civicTrust: 'Civic Trust',
  controlsHint: 'WASD Move · Shift Run · Space Dodge · LMB Fight/Shoot · RMB Block/Aim · R Reload · E Act · M Map · Esc Pause',
  scrollHint: 'Scroll to tour Hyderabad',
  stopSkyline: 'Hussain Sagar Vista',
  stopCharminar: 'Charminar Bazaar',
  stopTankBund: 'Tank Bund Promenade',
  stopHouse: 'Your Courtyard House',
};

const HI: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'शहर में प्रवेश करें',
  resume: 'जारी रखें',
  pause: 'विराम',
  restart: 'नया नागरिक',
  returnTitle: 'शीर्षक दृश्य',
  graphicsPreset: 'ग्राफ़िक्स',
  language: 'भाषा',
  weather: 'मौसम',
  clear: 'साफ़',
  monsoon: 'मानसून',
  timeOfDay: 'समय',
  day: 'सुबह',
  dusk: 'शाम',
  night: 'रात',
  reload: 'रीलोड',
  fight: 'लड़ें',
  shoot: 'गोली',
  aim: 'निशाना',
  block: 'रोकें',
  dodge: 'बचें',
  run: 'दौड़ें',
  interact: 'कार्य',
  weapon: 'बदलें',
  gas: 'रेस',
  brake: 'ब्रेक',
  handbrake: 'ड्रिफ्ट',
  horn: 'हॉर्न',
  lights: 'लाइट',
  exitVehicle: 'उतरें',
  enterVehicle: 'चलाएँ',
  mapTitle: 'हैदराबाद शहर मानचित्र',
  close: 'बंद करें',
  district_secunderabad: 'सिकंदराबाद · घर गली',
  district_hussain_sagar: 'हुसैन सागर और टैंक बंड',
  district_hitec_city: 'हाइटेक सिटी और मेला मैदान',
  district_old_city: 'पुराना शहर · चारमीनार',
  houseTitle: 'हैदराबादी आंगन वाला घर',
  houseRest: 'आराम करें और समय आगे बढ़ाएँ',
  houseWardrobe: 'पोशाक बदलें',
  houseIntel: 'शहर की ख़बरें पढ़ें',
  houseParking: 'वाहन बाहर निकालें',
  deescalateTitle: 'शांतिपूर्ण नियंत्रण',
  deescalateCalm: 'शांत संवाद से रोकें',
  deescalateOutsmart: 'गश्ती दल का संकेत दें',
  deescalateAlert: 'नागरिकों को सतर्क करें',
  deescalateFight: 'मुकाबला करें',
  crimeAlert: 'पास में घटना की सूचना है। मानचित्र देखें।',
  crimeResolvedPeace: 'स्थिति शांति से संभल गई। नागरिकों ने धन्यवाद दिया।',
  crimeResolvedForce: 'संदिग्ध रोका गया। क्षेत्र सुरक्षित है।',
  fallenBanner: 'एक नागरिक गिर गया। दूसरा आगे आता है।',
  fallenSubtitle: 'हैदराबाद जीवित रहता है। एक नया नागरिक इस घर की जिम्मेदारी संभालता है।',
  continueCitizen: 'हैदराबाद में कदम रखें',
  stopSkyline: 'हुसैन सागर दृश्य',
  stopCharminar: 'चारमीनार बाज़ार',
  stopTankBund: 'टैंक बंड मार्ग',
  stopHouse: 'आपका आंगन घर',
};

const TE: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'నగరంలోకి ప్రవేశించండి',
  resume: 'కొనసాగించండి',
  pause: 'విరామం',
  restart: 'కొత్త పౌరుడు',
  returnTitle: 'ప్రారంభ దృశ్యం',
  graphicsPreset: 'గ్రాఫిక్స్',
  language: 'భాష',
  weather: 'వాతావరణం',
  clear: 'నిర్మలం',
  monsoon: 'వర్షం',
  timeOfDay: 'సమయం',
  day: 'ఉదయం',
  dusk: 'సాయంత్రం',
  night: 'రాత్రి',
  reload: 'రీలోడ్',
  fight: 'పోరాటం',
  shoot: 'కాల్పు',
  aim: 'గురి',
  block: 'అడ్డుకో',
  dodge: 'తప్పించుకో',
  run: 'పరుగు',
  interact: 'చర్య',
  weapon: 'మార్చు',
  gas: 'గ్యాస్',
  brake: 'బ్రేక్',
  handbrake: 'డ్రిఫ్ట్',
  horn: 'హార్న్',
  lights: 'లైట్లు',
  exitVehicle: 'దిగు',
  enterVehicle: 'నడుపు',
  mapTitle: 'హైదరాబాద్ నగర మ్యాప్',
  close: 'మూసివేయి',
  district_secunderabad: 'సికింద్రాబాద్ · ఇంటి వీధి',
  district_hussain_sagar: 'హుస్సేన్ సాగర్ & ట్యాంక్ బండ్',
  district_hitec_city: 'హైటెక్ సిటీ & జాతర మైదానం',
  district_old_city: 'పాతబస్తీ · చార్మినార్',
  houseTitle: 'హైదరాబాదీ వాకిలి ఇల్లు',
  houseRest: 'విశ్రాంతి తీసుకోండి',
  houseWardrobe: 'దుస్తులు మార్చండి',
  houseIntel: 'నగర సమాచారం చదవండి',
  houseParking: 'వాహనం తీయండి',
  deescalateTitle: 'శాంతియుత పరిష్కారం',
  deescalateCalm: 'శాంతంగా మాట్లాడండి',
  deescalateOutsmart: 'పోలీసుల గురించి చెప్పండి',
  deescalateAlert: 'ప్రజలను అప్రమత్తం చేయండి',
  deescalateFight: 'నేరుగా అడ్డుకోండి',
  crimeAlert: 'సమీపంలో అవాంఛనీయ ఘటన. మ్యాప్ చూడండి.',
  crimeResolvedPeace: 'శాంతియుతంగా పరిష్కరించారు. ప్రజల ధన్యవాదాలు.',
  crimeResolvedForce: 'నిందితుడిని ఆపారు. ప్రాంతం సురక్షితం.',
  fallenBanner: 'ఒక పౌరుడు నేలకొరిగాడు. మరొకరు ముందుకు వస్తారు.',
  fallenSubtitle: 'హైదరాబాద్ నిరంతరం సాగుతుంది. కొత్త పౌరుడు ఈ ఇంటిని వారసత్వంగా పొందుతాడు.',
  continueCitizen: 'హైదరాబాద్‌లోకి అడుగుపెట్టండి',
  stopSkyline: 'హుస్సేన్ సాగర్ దృశ్యం',
  stopCharminar: 'చార్మినార్ బజార్',
  stopTankBund: 'ట్యాంక్ బండ్',
  stopHouse: 'మీ హైదరాబాదీ ఇల్లు',
};

const TA: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'நகருக்குள் நுழைக',
  resume: 'தொடர்க',
  pause: 'இடைநிறுத்தம்',
  graphicsPreset: 'கிராபிக்ஸ்',
  language: 'மொழி',
  weather: 'வானிலை',
  clear: 'தெளிவு',
  monsoon: 'மழை',
  fight: 'சண்டை',
  shoot: 'சுடு',
  aim: 'குறி',
  block: 'தடு',
  dodge: 'விலகு',
  run: 'ஓடு',
  interact: 'செயல்',
  mapTitle: 'ஹைதராபாத் நகர வரைபடம்',
  close: 'மூடு',
  district_secunderabad: 'செகந்தராபாத் · வீட்டுத் தெரு',
  district_hussain_sagar: 'ஹுசைன் சாகர் & டேங்க் பண்ட்',
  district_hitec_city: 'ஹைடெக் சிட்டி',
  district_old_city: 'பழைய நகரம் · சார்மினார்',
  fallenBanner: 'ஒரு குடிமகன் வீழ்ந்தார். மற்றொருவர் எழுகிறார்.',
  continueCitizen: 'ஹைதராபாத்திற்குள் செல்லுங்கள்',
};

const KN: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'ನಗರ ಪ್ರವೇಶಿಸಿ',
  resume: 'ಮುಂದುವರಿಸಿ',
  pause: 'ವಿರಾಮ',
  graphicsPreset: 'ಗ್ರಾಫಿಕ್ಸ್',
  language: 'ಭಾಷೆ',
  weather: 'ಹವಾಮಾನ',
  clear: 'ಸ್ಪಷ್ಟ',
  monsoon: 'ಮಳೆಗಾಲ',
  fight: 'ಹೋರಾಟ',
  shoot: 'ಗುಂಡು',
  run: 'ಓಡು',
  interact: 'ಕ್ರಿಯೆ',
  mapTitle: 'ಹೈದರಾಬಾದ್ ನಗರ ನಕ್ಷೆ',
  close: 'ಮುಚ್ಚಿ',
  district_secunderabad: 'ಸಿಕಂದರಾಬಾದ್ · ಮನೆ ಬೀದಿ',
  district_hussain_sagar: 'ಹುಸೇನ್ ಸಾಗರ್ & ಟ್ಯಾಂಕ್ ಬಂಡ್',
  district_hitec_city: 'ಹೈಟೆಕ್ ಸಿಟಿ',
  district_old_city: 'ಹಳೆಯ ನಗರ · ಚಾರ್ಮಿನಾರ್',
  fallenBanner: 'ಒಬ್ಬ ನಾಗರಿಕ ಬಿದ್ದಿದ್ದಾನೆ. ಇನ್ನೊಬ್ಬನು ಮುಂದೆ ಬರುತ್ತಾನೆ.',
  continueCitizen: 'ಹೈದರಾಬಾದ್ ಪ್ರವೇಶಿಸಿ',
};

const MR: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'शहरात प्रवेश करा',
  resume: 'पुढे चालू ठेवा',
  pause: 'विराम',
  graphicsPreset: 'ग्राफिक्स',
  language: 'भाषा',
  weather: 'हवामान',
  clear: 'स्वच्छ',
  monsoon: 'पाऊस',
  fight: 'लढा',
  shoot: 'गोळीबार',
  run: 'धावा',
  interact: 'कृती',
  mapTitle: 'हैदराबाद शहर नकाशा',
  close: 'बंद करा',
  district_secunderabad: 'सिकंदराबाद · घराची गल्ली',
  district_hussain_sagar: 'हुसेन सागर आणि टँक बंड',
  district_hitec_city: 'हायटेक सिटी',
  district_old_city: 'जुने शहर · चारमिनार',
  fallenBanner: 'एक नागरिक कोसळला. दुसरा पुढे येतो.',
  continueCitizen: 'हैदराबादमध्ये पाऊल ठेवा',
};

const UR: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'شہر میں داخل ہوں',
  resume: 'جاری رکھیں',
  pause: 'توقف',
  restart: 'نیا شہری',
  returnTitle: 'تعارفی منظر',
  graphicsPreset: 'گرافکس',
  language: 'زبان',
  weather: 'موسم',
  clear: 'صاف',
  monsoon: 'مون سون',
  timeOfDay: 'وقت',
  day: 'صبح',
  dusk: 'شام',
  night: 'رات',
  reload: 'ری لوڈ',
  fight: 'مقابلہ',
  shoot: 'فائر',
  aim: 'نشانہ',
  block: 'روکیں',
  dodge: 'بچیں',
  run: 'دوڑیں',
  interact: 'عمل',
  weapon: 'تبدیل',
  gas: 'تیز',
  brake: 'بریک',
  handbrake: 'ڈرفٹ',
  horn: 'ہارن',
  lights: 'لائٹ',
  exitVehicle: 'باہر',
  enterVehicle: 'ڈرائیو',
  mapTitle: 'حیدرآباد شہر کا نقشہ',
  close: 'بند کریں',
  district_secunderabad: 'سکندرآباد · گھر کی گلی',
  district_hussain_sagar: 'حسین ساگر اور ٹینک بنڈ',
  district_hitec_city: 'ہائی ٹیک سٹی',
  district_old_city: 'پرانا شہر · چارمینار',
  houseTitle: 'حیدرآبادی آنگن والا گھر',
  houseRest: 'آرام کریں',
  houseWardrobe: 'لباس بدلیں',
  houseIntel: 'شہری خبریں پڑھیں',
  houseParking: 'گاڑی نکالیں',
  deescalateTitle: 'پرامن حل',
  deescalateCalm: 'پرسکون گفتگو کریں',
  deescalateOutsmart: 'گشت کا اشارہ دیں',
  deescalateAlert: 'شہریوں کو آگاہ کریں',
  deescalateFight: 'مقابلہ کریں',
  crimeAlert: 'قریب میں واقعہ پیش آیا ہے۔ نقشہ دیکھیں۔',
  crimeResolvedPeace: 'معاملہ پرامن طور پر حل ہو گیا۔',
  crimeResolvedForce: 'ملزم روک لیا گیا۔ علاقہ محفوظ ہے۔',
  fallenBanner: 'ایک شہری گر گیا۔ دوسرا آگے بڑھتا ہے۔',
  fallenSubtitle: 'حیدرآباد ہمیشہ زندہ ہے۔ ایک نیا شہری اس گھر کا وارث بنتا ہے۔',
  continueCitizen: 'حیدرآباد میں قدم رکھیں',
  stopSkyline: 'حسین ساگر کا نظارہ',
  stopCharminar: 'چارمینار بازار',
  stopTankBund: 'ٹینک بنڈ شاہراہ',
  stopHouse: 'آپ کا آنگن والا گھر',
};

const ML: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'നഗരത്തിലേക്ക് കടക്കുക',
  resume: 'തുടരുക',
  pause: 'വിരാമം',
  graphicsPreset: 'ഗ്രാഫിക്സ്',
  language: 'ഭാഷ',
  weather: 'കാലാവസ്ഥ',
  clear: 'തെളിഞ്ഞത്',
  monsoon: 'മഴക്കാലം',
  fight: 'പോരാട്ടം',
  shoot: 'വെടിവെപ്പ്',
  run: 'ഓടുക',
  interact: 'ചെയ്യുക',
  mapTitle: 'ഹൈദരാബാദ് നഗര ഭൂപടം',
  close: 'അടയ്ക്കുക',
  district_secunderabad: 'സെക്കന്തരാബാദ് · വീട്',
  district_hussain_sagar: 'ഹുസൈൻ സാഗർ & ടാങ്ക് ബണ്ട്',
  district_hitec_city: 'ഹൈടെക് സിറ്റി',
  district_old_city: 'പഴയ നഗരം · ചാർമിനാർ',
  fallenBanner: 'ഒരു പൗരൻ വീണു. മറ്റൊരാൾ മുന്നോട്ട് വരുന്നു.',
  continueCitizen: 'ഹൈദരാബാദിലേക്ക് കടക്കുക',
};

const BN: Dictionary = {
  ...EN,
  appTitle: 'THE HYD',
  enterCity: 'শহরে প্রবেশ করুন',
  resume: 'চালিয়ে যান',
  pause: 'বিরতি',
  graphicsPreset: 'গ্রাফিক্স',
  language: 'ভাষা',
  weather: 'আবহাওয়া',
  clear: 'পরিষ্কার',
  monsoon: 'বর্ষা',
  fight: 'লড়াই',
  shoot: 'গুলি',
  run: 'দৌড়',
  interact: 'কাজ',
  mapTitle: 'হায়দরাবাদ শহরের মানচিত্র',
  close: 'বন্ধ করুন',
  district_secunderabad: 'সেকেন্দ্রাবাদ · বাড়ির গলি',
  district_hussain_sagar: 'হুসেন সাগর ও ট্যাঙ্ক বান্ড',
  district_hitec_city: 'হাইটেক সিটি',
  district_old_city: 'পুরাতন শহর · চারমিনার',
  fallenBanner: 'একজন নাগরিকের পতন হলো। আরেকজন এগিয়ে আসে।',
  continueCitizen: 'হায়দরাবাদে প্রবেশ করুন',
};

export const DICTIONARIES: Record<LanguageCode, Dictionary> = {
  en: EN,
  hi: HI,
  te: TE,
  ta: TA,
  kn: KN,
  mr: MR,
  ur: UR,
  ml: ML,
  bn: BN,
};

export function t(lang: LanguageCode, key: StringKey): string {
  return DICTIONARIES[lang]?.[key] ?? EN[key];
}

export function isRtl(lang: LanguageCode): boolean {
  return lang === 'ur';
}

export function getDistrictLabel(lang: LanguageCode, district: DistrictId): string {
  const key: StringKey = `district_${district}`;
  return t(lang, key);
}
