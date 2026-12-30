// Hindi for copy that exists only in the app (reminders, camera, offline
// planner, connection states). Website copy comes from src/web/i18n and is
// never redefined here. Keys are the exact English strings. Check coverage
// with: npm run hindi-coverage
export const mobileHindi: Record<string, string> = {
  // Navigation and frame
  Analysis: 'विश्लेषण',
  More: 'और देखें',
  Loading: 'लोड हो रहा है',
  Connection: 'कनेक्शन',
  Server: 'सर्वर',
  'App version': 'ऐप संस्करण',
  Reminders: 'रिमाइंडर',
  Notifications: 'सूचनाएँ',
  Today: 'आज',
  Tomorrow: 'कल',
  Delete: 'हटाएँ',
  'Try again': 'फिर कोशिश करें',
  'Try again in {0}s': '{0} सेकंड बाद फिर कोशिश करें',
  'Updating…': 'अपडेट हो रहा है…',
  'Not available': 'उपलब्ध नहीं',
  'Open settings': 'सेटिंग्स खोलें',
  'e.g. 500 mg': 'जैसे 500 mg',
  'Not medical advice': 'चिकित्सकीय सलाह नहीं',
  'Reminder and information tool, not medical advice. Use fictional data in this demo.':
    'यह रिमाइंडर और जानकारी का साधन है, चिकित्सकीय सलाह नहीं। इस डेमो में काल्पनिक डेटा का उपयोग करें।',
  'Information, not medical advice': 'जानकारी, चिकित्सकीय सलाह नहीं',
  'General facts from reviewed sources. They are not your diagnosis or a treatment recommendation, and do not replace your doctor or pharmacist.':
    'समीक्षित स्रोतों से सामान्य तथ्य। यह आपका निदान या उपचार की सिफ़ारिश नहीं है, और डॉक्टर या फ़ार्मासिस्ट की जगह नहीं लेता।',

  // Server and session
  'Waking up the server…': 'सर्वर चालू हो रहा है…',
  'The free server sleeps when idle. This can take up to a minute; please keep the app open.':
    'मुफ़्त सर्वर खाली रहने पर सो जाता है। इसमें एक मिनट तक लग सकता है; कृपया ऐप खुला रखें।',
  "Can't reach the server": 'सर्वर तक नहीं पहुँच पा रहे',
  'Connected to MediSaathi': 'MediSaathi से जुड़े हैं',
  'Scanning and medicine information are available.': 'स्कैनिंग और दवा की जानकारी उपलब्ध है।',
  'Connected, but AI reading is off': 'जुड़े हैं, पर AI पढ़ाई बंद है',
  'The server is up, but prescription reading is not configured on it.':
    'सर्वर चालू है, पर उस पर पर्चा पढ़ने की सुविधा सेट नहीं है।',
  'Sign in again to use the server': 'सर्वर उपयोग करने के लिए फिर साइन इन करें',
  'Your planner and reminders still work. Scanning and medicine information need you to sign in again.':
    'आपका प्लानर और रिमाइंडर अब भी काम करते हैं। स्कैनिंग और दवा की जानकारी के लिए फिर साइन इन करें।',
  'Sign in again': 'फिर साइन इन करें',
  'Check connection security': 'कनेक्शन सुरक्षा जाँचें',
  'The server accepts requests from this app.': 'सर्वर इस ऐप के अनुरोध स्वीकार करता है।',
  'This session': 'यह सत्र',
  'Did the demo server forget your account?': 'क्या डेमो सर्वर आपका खाता भूल गया?',
  'The demo server keeps accounts on temporary storage, so they can disappear when it restarts. If your password is right, create the account again with the same name and email. Your plans on this phone stay.':
    'डेमो सर्वर खाते अस्थायी स्टोरेज में रखता है, इसलिए सर्वर फिर चालू होने पर वे हट सकते हैं। अगर पासवर्ड सही है, तो उसी नाम और ईमेल से खाता फिर बनाएँ। इस फ़ोन पर आपकी योजनाएँ बनी रहेंगी।',
  'Create the account again': 'खाता फिर बनाएँ',
  'Use a different account': 'दूसरा खाता उपयोग करें',
  'Your uploaded prescription is no longer on the server. The server keeps it for at most 30 minutes. Please upload it again.':
    'आपका अपलोड किया गया पर्चा अब सर्वर पर नहीं है। सर्वर उसे अधिकतम 30 मिनट रखता है। कृपया उसे फिर अपलोड करें।',

  // Fixed error messages (src/api/errors.ts), shown via translate(userMessage(e))
  'No connection to MediSaathi. Check your internet and try again.':
    'MediSaathi से कनेक्शन नहीं है। इंटरनेट जाँचकर फिर कोशिश करें।',
  'The server took too long to respond. Please try again.': 'सर्वर ने जवाब देने में बहुत समय लिया। कृपया फिर कोशिश करें।',
  'The MediSaathi server is starting up. This can take up to a minute.':
    'MediSaathi सर्वर चालू हो रहा है। इसमें एक मिनट तक लग सकता है।',
  'Too many sign-in attempts. The server has paused sign-ins for a short while. Please wait up to 15 minutes, then try again.':
    'बहुत अधिक साइन-इन प्रयास हुए। सर्वर ने थोड़ी देर के लिए साइन-इन रोक दिए हैं। 15 मिनट तक रुककर फिर कोशिश करें।',
  'Your session has ended. Please sign in again.': 'आपका सत्र समाप्त हो गया है। कृपया फिर साइन इन करें।',
  'Email or password is incorrect. If you signed up earlier, the demo server may have restarted and cleared accounts: try signing up again.':
    'ईमेल या पासवर्ड गलत है। अगर आपने पहले साइन अप किया था, तो डेमो सर्वर फिर चालू होकर खाते हटा चुका हो सकता है: फिर से साइन अप करें।',
  'This app version is not allowed by the server (origin rejected). Check the app configuration.':
    'सर्वर इस ऐप संस्करण की अनुमति नहीं देता (origin अस्वीकार)। ऐप की सेटिंग जाँचें।',
  'The server sent an unexpected response. Please try again.': 'सर्वर ने अप्रत्याशित जवाब भेजा। कृपया फिर कोशिश करें।',
  'Something went wrong. Please try again.': 'कुछ गलत हुआ। कृपया फिर कोशिश करें।',
  'Reading did not finish.': 'पढ़ाई पूरी नहीं हुई।',
  'The plan could not be saved.': 'योजना सहेजी नहीं जा सकी।',

  // Prescription analysis and review
  'PNG · JPG photo · Gemini extraction stays on Python.': 'PNG · JPG फ़ोटो · Gemini निष्कर्षण Python सर्वर पर ही होता है।',
  'Take a photo or choose one from your gallery.': 'फ़ोटो लें या गैलरी से चुनें।',
  'Choose from gallery': 'गैलरी से चुनें',
  'PNG OR JPEG · RESIZED BEFORE UPLOAD': 'PNG या JPEG · अपलोड से पहले आकार छोटा किया जाता है',
  'Image selected. Server validation is still required.': 'छवि चुनी गई। सर्वर पर जाँच अभी बाकी है।',
  'Camera permission needed': 'कैमरे की अनुमति चाहिए',
  'Allow camera access in Settings, or choose a photo from your gallery instead.':
    'सेटिंग्स में कैमरे की अनुमति दें, या गैलरी से फ़ोटो चुनें।',
  'Kept on the server for up to {0} more minutes.': 'सर्वर पर अधिकतम {0} मिनट और रहेगा।',
  '{0} medicine(s) found.': '{0} दवा/दवाएँ मिलीं।',
  'Scan a different prescription': 'दूसरा पर्चा स्कैन करें',
  'Please upload your prescription again': 'कृपया अपना पर्चा फिर अपलोड करें',
  'The server keeps an uploaded prescription for at most 30 minutes, and loses it if it restarts. Your previous one is no longer there.':
    'सर्वर अपलोड किया गया पर्चा अधिकतम 30 मिनट रखता है, और फिर चालू होने पर उसे खो देता है। आपका पिछला पर्चा अब वहाँ नहीं है।',
  'Review medicines': 'दवाओं की समीक्षा',
  'Medicines confirmed': 'दवाओं की पुष्टि हो गई',
  'Add them to your planner to get reminders. You will choose the dose and times for each one.':
    'रिमाइंडर पाने के लिए इन्हें प्लानर में जोड़ें। हर दवा की खुराक और समय आप चुनेंगे।',
  'Add medicines to planner': 'दवाएँ प्लानर में जोड़ें',
  'Enter whole days, e.g. 5': 'पूरे दिन लिखें, जैसे 5',
  'DOSAGE INSTRUCTIONS · INDEPENDENT CONFIRMATION SCOPE': 'खुराक निर्देश · अलग पुष्टि का दायरा',
  'Extraction succeeded with zero records. No records were invented.':
    'निष्कर्षण सफल रहा, पर कोई रिकॉर्ड नहीं मिला। कोई रिकॉर्ड गढ़ा नहीं गया।',
  'Instructions are shown exactly as read. The app never turns written patterns into times or doses.':
    'निर्देश ठीक वैसे ही दिखाए जाते हैं जैसे पढ़े गए। ऐप लिखे गए पैटर्न को कभी समय या खुराक में नहीं बदलता।',
  'Confirm a prescription first': 'पहले पर्चे की पुष्टि करें',

  // Planner and reminders
  'Your entries create a calendar and reminders on this phone. You choose every dose and time.':
    'आपकी प्रविष्टियों से इस फ़ोन पर कैलेंडर और रिमाइंडर बनते हैं। हर खुराक और समय आप चुनते हैं।',
  'Plans are saved only on this phone for your account. This is not a secure medical record. Use fictional data. Reminders are sent as notifications on this phone.':
    'योजनाएँ केवल इस फ़ोन पर आपके खाते के लिए सहेजी जाती हैं। यह सुरक्षित चिकित्सा रिकॉर्ड नहीं है। काल्पनिक डेटा का उपयोग करें। रिमाइंडर इस फ़ोन पर सूचना के रूप में आते हैं।',
  'Loading your planner…': 'आपका प्लानर लोड हो रहा है…',
  'Due in the last 2 hours': 'पिछले 2 घंटों में देय',
  'Turn on reminders': 'रिमाइंडर चालू करें',
  'MediSaathi needs permission to show a notification when each dose is due.':
    'हर खुराक के समय सूचना दिखाने के लिए MediSaathi को अनुमति चाहिए।',
  'Allow notifications': 'सूचनाओं की अनुमति दें',
  'Reminders may arrive a few minutes late': 'रिमाइंडर कुछ मिनट देर से आ सकते हैं',
  'Android needs the "Alarms & reminders" permission to deliver reminders exactly on time.':
    'रिमाइंडर ठीक समय पर देने के लिए Android को "अलार्म और रिमाइंडर" अनुमति चाहिए।',
  'Allow exact timing': 'सटीक समय की अनुमति दें',
  'Updating reminders…': 'रिमाइंडर अपडेट हो रहे हैं…',
  'Course finished.': 'कोर्स पूरा हुआ।',
  'Reminders are off.': 'रिमाइंडर बंद हैं।',
  'All reminders scheduled, until the course ends on {0}.': 'सभी रिमाइंडर तय हैं, कोर्स {0} को समाप्त होने तक।',
  'Open MediSaathi again soon so it can schedule these reminders.':
    'ये रिमाइंडर तय करने के लिए जल्द ही MediSaathi फिर खोलें।',
  'Reminders scheduled until {0}. Open the app before then to schedule more.':
    'रिमाइंडर {0} तक तय हैं। और रिमाइंडर तय करने के लिए उससे पहले ऐप खोलें।',
  'Android limits how many reminders an app can set, so reminders are scheduled until {0}. You will get a reminder then to open MediSaathi and schedule more.':
    'Android एक ऐप के रिमाइंडर की संख्या सीमित करता है, इसलिए रिमाइंडर {0} तक तय हैं। तब आपको MediSaathi खोलकर और रिमाइंडर तय करने की याद दिलाई जाएगी।',
  'Next dose: {0}': 'अगली खुराक: {0}',
  '{0} and its reminders will be removed.': '{0} और इसके रिमाइंडर हटा दिए जाएँगे।',
  'From your confirmed prescription': 'आपके पुष्टि किए गए पर्चे से',
  'From your prescription': 'आपके पर्चे से',
  'Name, strength and duration are filled in from your prescription, and the dose too when it is written in the direction you linked. You check each one and choose the start date and times; the written pattern is shown as written and never turned into times.':
    'नाम, ताकत और अवधि आपके पर्चे से भरी जाती हैं, और खुराक भी, अगर वह आपके जोड़े गए निर्देश में लिखी हो। आप हर एक को जाँचते हैं और शुरू होने की तारीख और समय चुनते हैं; लिखा हुआ पैटर्न जैसा लिखा है वैसा ही दिखाया जाता है और कभी समय में नहीं बदला जाता।',
  'Name, strength and duration are copied from your confirmed prescription. Check each one. You choose the dose and reminder times.':
    'नाम, ताकत और अवधि आपके पुष्टि किए गए पर्चे से ली गई है। हर एक जाँचें। खुराक और रिमाइंडर का समय आप चुनते हैं।',
  'As written:': 'जैसा लिखा है:',
  'As written on your prescription': 'जैसा आपके पर्चे पर लिखा है',
  'MediSaathi does not turn this into times. Choose the times your doctor or pharmacist told you.':
    'MediSaathi इसे समय में नहीं बदलता। वही समय चुनें जो आपके डॉक्टर या फ़ार्मासिस्ट ने बताया है।',
  'No medicines planned yet': 'अभी कोई दवा योजना में नहीं है',
  'Add medicines from a confirmed prescription, or add one yourself. You choose the dose and the reminder times.':
    'पुष्टि किए गए पर्चे से दवाएँ जोड़ें, या खुद जोड़ें। खुराक और रिमाइंडर का समय आप चुनते हैं।',
  'Strength (optional)': 'ताकत (वैकल्पिक)',
  'No start date chosen': 'शुरू होने की तारीख नहीं चुनी गई',
  'Pick a date': 'तारीख चुनें',
  'Still needed': 'अभी चाहिए',
  '{0} reminders: {1} at {2}, from {3} to {4}.': '{0} रिमाइंडर: {1}, {2} पर, {3} से {4} तक।',
  'This plan no longer exists.': 'यह योजना अब मौजूद नहीं है।',
  'This medicine is no longer available. Confirm your prescription again, or add the medicine manually.':
    'यह दवा अब उपलब्ध नहीं है। पर्चे की फिर पुष्टि करें, या दवा खुद जोड़ें।',
  'Back to planner': 'प्लानर पर वापस',

  // Settings (mobile sections)
  'Choose a look for the entire app. Your preference is saved on this phone.':
    'पूरे ऐप के लिए रूप चुनें। आपकी पसंद इस फ़ोन पर सहेजी जाती है।',
  'Hide medicine names on the lock screen': 'लॉक स्क्रीन पर दवाओं के नाम छिपाएँ',
  'Exact timing (Alarms & reminders)': 'सटीक समय (अलार्म और रिमाइंडर)',
  'Medicines in planner': 'प्लानर में दवाएँ',
  'Scheduled reminders': 'तय रिमाइंडर',
  '{0}, until {1}': '{0}, {1} तक',
  '{0} (all remaining doses)': '{0} (सभी बची हुई खुराकें)',
  'The server stores your name, email, password hash and hashed session tokens. Passwords are never stored as plaintext.':
    'सर्वर आपका नाम, ईमेल, पासवर्ड हैश और हैश किए गए सत्र टोकन रखता है। पासवर्ड कभी सादे पाठ में नहीं रखे जाते।',
  'Medicine plans and reminders are saved only on this phone, for your account.':
    'दवा योजनाएँ और रिमाइंडर केवल इस फ़ोन पर, आपके खाते के लिए सहेजे जाते हैं।',
  'Your medicine plans on this phone are removed too, and their reminders are cancelled.':
    'इस फ़ोन पर आपकी दवा योजनाएँ भी हट जाएँगी, और उनके रिमाइंडर रद्द हो जाएँगे।',
  'Sign out?': 'साइन आउट करें?',
  'Sign out': 'साइन आउट',
  'Medicine reminders on this phone will stop. Your plans stay on this phone and come back when you sign in with the same email.':
    'इस फ़ोन पर दवा के रिमाइंडर बंद हो जाएँगे। आपकी योजनाएँ इस फ़ोन पर रहेंगी और उसी ईमेल से साइन इन करने पर वापस आ जाएँगी।',
  'Keep reminders on time': 'रिमाइंडर समय पर पाएँ',
  'Keep reminders on time on your {0} phone': 'अपने {0} फ़ोन पर रिमाइंडर समय पर पाएँ',
  '{0} phones can delay reminders to save battery.': '{0} फ़ोन बैटरी बचाने के लिए रिमाइंडर में देरी कर सकते हैं।',
  'Menu names differ between phone models and Android versions. Look for similar wording.':
    'मेनू के नाम फ़ोन मॉडल और Android संस्करण के अनुसार अलग होते हैं। मिलते-जुलते शब्द देखें।',
  // Phone-maker steps (src/lib/oem.ts). Settings names stay in English as most phones show them.
  'In App info, turn on Autostart.': 'App info में Autostart चालू करें।',
  'In App info → Battery saver, choose No restrictions.': 'App info → Battery saver में No restrictions चुनें।',
  'In App info → Battery, choose Unrestricted.': 'App info → Battery में Unrestricted चुनें।',
  'In Settings → Battery → Background usage limits, make sure MediSaathi is not in Sleeping or Deep sleeping apps.':
    'Settings → Battery → Background usage limits में देखें कि MediSaathi, Sleeping या Deep sleeping apps में न हो।',
  'In App info → Battery usage, turn on Allow background activity and Allow auto launch.':
    'App info → Battery usage में Allow background activity और Allow auto launch चालू करें।',
  'In App info → Battery, allow high background power consumption.':
    'App info → Battery में high background power consumption की अनुमति दें।',
  'If your phone has i Manager → App manager → Autostart, turn it on for MediSaathi.':
    'अगर आपके फ़ोन में i Manager → App manager → Autostart है, तो MediSaathi के लिए उसे चालू करें।',
  'Battery optimisation list': 'बैटरी ऑप्टिमाइज़ेशन सूची',
  'Open MediSaathi app info': 'MediSaathi ऐप की जानकारी खोलें',

  // Expiry
  'Photograph the side with the printed dates. Hold the strip flat and avoid glare on the foil.':
    'छपी तारीखों वाले हिस्से की फ़ोटो लें। स्ट्रिप सीधी रखें और फ़ॉइल पर चमक से बचें।',
  '{0} s elapsed': '{0} सेकंड बीते',
  'Selected strip photo': 'चुनी गई स्ट्रिप फ़ोटो',
  'Check each detail against the strip and correct anything that is wrong. Type dates exactly as printed.':
    'हर जानकारी को स्ट्रिप से मिलाएँ और जो गलत हो उसे सुधारें। तारीखें ठीक वैसे लिखें जैसे छपी हैं।',
  'Medicine name (as printed)': 'दवा का नाम (जैसा छपा है)',
  'Batch number': 'बैच नंबर',
  'This strip shows': 'यह स्ट्रिप दिखाती है',
  'Belongs to': 'किससे संबंधित',
  'Label as printed (e.g. EXP.)': 'लेबल जैसा छपा है (जैसे EXP.)',
  'Date as printed (e.g. 12/2027)': 'तारीख जैसी छपी है (जैसे 12/2027)',
  'The reader was not sure about this date. Check it carefully.': 'पढ़ने वाला इस तारीख को लेकर पक्का नहीं था। ध्यान से जाँचें।',
  'I checked these details against the strip.': 'मैंने ये जानकारी स्ट्रिप से मिला ली है।',
  'Confirm and check expiry': 'पुष्टि करें और समाप्ति जाँचें',
  'Correct the details': 'जानकारी सुधारें',
  'Check another strip': 'दूसरी स्ट्रिप जाँचें',
  'The strip could not be read': 'स्ट्रिप पढ़ी नहीं जा सकी',
  'Try reading again': 'फिर पढ़ने की कोशिश करें',
  'Take a new photo': 'नई फ़ोटो लें',

  // Anatomy (touch wording; the website says "Move your pointer to rotate")
  'Drag to explore.': 'अधिक देखने के लिए खींचें।',
  'Drag sideways to turn the model. Tap an organ to select it.': 'मॉडल घुमाने के लिए बगल में खींचें। किसी अंग को चुनने के लिए उस पर टैप करें।',

  // Pricing
  'Link not shown: not an approved pharmacy website.': 'लिंक नहीं दिखाया गया: यह स्वीकृत फ़ार्मेसी वेबसाइट नहीं है।',
  'Opens {0}. The price there may be different.': '{0} खुलेगा। वहाँ कीमत अलग हो सकती है।',
  // Strings shown through variables or expressions (not seen by the coverage script)
  'Welcome to MediSaathi!':
    'MediSaathi में आपका स्वागत है!',
  'Confirmed medicines':
    'पुष्टि की गई दवाएँ',
  'Medicines with reminders on this phone':
    'इस फ़ोन पर रिमाइंडर वाली दवाएँ',
  'Review and confirm your medicines':
    'अपनी दवाओं की समीक्षा और पुष्टि करें',
  'Exact timing can be turned on in the installed app (APK), not inside Expo Go.':
    'सटीक समय इंस्टॉल किए गए ऐप (APK) में चालू हो सकता है, Expo Go में नहीं।',
  'Exact timing is still off. Reminders will still arrive, possibly a little late.':
    'सटीक समय अभी बंद है। रिमाइंडर फिर भी आएँगे, शायद थोड़ी देर से।',
  'Test reminder coming in 10 seconds…':
    'परीक्षण रिमाइंडर 10 सेकंड में आएगा…',
  'Send a test reminder':
    'एक परीक्षण रिमाइंडर भेजें',
  'Time for your medicine':
    'दवा का समय',
  'Enter your full name (2–100 characters).':
    'अपना पूरा नाम लिखें (2–100 अक्षर)।',
  'Passwords must match.':
    'पासवर्ड मेल खाने चाहिए।',
  'Reminders say "Time for your medicine". Open the app to see which one.':
    'रिमाइंडर में "दवा का समय" लिखा आता है। कौन-सी दवा है, यह देखने के लिए ऐप खोलें।',
  'Reminders show the medicine name and dose, even on the lock screen.':
    'रिमाइंडर में दवा का नाम और खुराक दिखती है, लॉक स्क्रीन पर भी।',
  'Off (turn on in Schedule)':
    'बंद (समय-सारणी में चालू करें)',
  'Off: reminders may be a few minutes late':
    'बंद: रिमाइंडर कुछ मिनट देर से आ सकते हैं',
  'Restored automatically when the app opened (saved sign-in)':
    'ऐप खुलने पर अपने-आप बहाल हुआ (सहेजा गया साइन-इन)',
  'Signed in on this launch':
    'इस बार ऐप खोलने पर साइन इन किया',
  'Ended. Sign in again to scan (planner still works).':
    'समाप्त। स्कैन के लिए फिर साइन इन करें (प्लानर अब भी काम करता है)।',
  'Server can\'t be reached (planner still works).':
    'सर्वर तक नहीं पहुँच पा रहे (प्लानर अब भी काम करता है)।',
  'Checking with the server…':
    'सर्वर से जाँच हो रही है…',
  'Your account is saved on the MediSaathi server. Email ownership is not verified.':
    'आपका खाता MediSaathi सर्वर पर सहेजा जाता है। ईमेल का सत्यापन नहीं होता।',
  'Preparing your photo…':
    'आपकी फ़ोटो तैयार हो रही है…',
  'Expiry date':
    'समाप्ति तिथि',
  'Manufacturing date':
    'निर्माण तिथि',
  'Use before':
    'इससे पहले उपयोग करें',
  'Other date':
    'अन्य तारीख',
  'One medicine':
    'एक दवा',
  'Several medicines':
    'कई दवाएँ',
  'Not sure':
    'पक्का नहीं',
  'This medicine':
    'यह दवा',
  'By the date you confirmed, this medicine is past its expiry. Do not use it; ask a pharmacist how to dispose of it.':
    'आपकी पुष्टि की गई तारीख के अनुसार यह दवा समाप्त हो चुकी है। इसका उपयोग न करें; इसे कैसे नष्ट करें, यह फ़ार्मासिस्ट से पूछें।',
  'Not expired by date':
    'तारीख के अनुसार समाप्त नहीं',
  'By the date you confirmed, the expiry has not passed. This only compares dates: it does not show whether the medicine was stored properly.':
    'आपकी पुष्टि की गई तारीख के अनुसार समाप्ति तिथि नहीं निकली है। यह केवल तारीखों की तुलना है: इससे यह पता नहीं चलता कि दवा ठीक से रखी गई थी या नहीं।',
  'The server could not decide from the confirmed details (for example, the expiry is this month, or a date was marked "Not sure"). Check the pack or ask a pharmacist.':
    'पुष्टि की गई जानकारी से सर्वर तय नहीं कर सका (जैसे समाप्ति इसी महीने है, या किसी तारीख को "पक्का नहीं" चुना गया)। पैक देखें या फ़ार्मासिस्ट से पूछें।',
  'No expiry text found':
    'समाप्ति का कोई पाठ नहीं मिला',
  'This strip photo is no longer on the server (it keeps it for at most 30 minutes). Please take the photo again.':
    'यह स्ट्रिप फ़ोटो अब सर्वर पर नहीं है (सर्वर इसे अधिकतम 30 मिनट रखता है)। कृपया फ़ोटो फिर लें।',
  'Expiry as read from the photo':
    'फ़ोटो से पढ़ी गई समाप्ति',
  'Read by the server as {0}':
    'सर्वर ने इसे {0} पढ़ा',
  'Notes from the reader: {0}':
    'पढ़ने वाले की टिप्पणियाँ: {0}',
  'Expiry you confirmed: {0}':
    'आपकी पुष्टि की गई समाप्ति: {0}',
  'none found':
    'कोई नहीं मिली',
  'Batch {0}':
    'बैच {0}',
  'Checked by the server against {0}.':
    'सर्वर ने {0} से मिलाकर जाँचा।',
  'Retake photo':
    'फ़ोटो फिर लें',
  'Enter your password.':
    'अपना पासवर्ड लिखें।',
  'The server still has this account, so the password must be wrong. Try signing in again.':
    'सर्वर पर यह खाता अब भी है, इसलिए पासवर्ड गलत होगा। फिर से साइन इन करें।',
  'Enter a valid email and password.':
    'सही ईमेल और पासवर्ड लिखें।',
  'An account with this email already exists. Sign in instead.':
    'इस ईमेल से खाता पहले से है। इसके बजाय साइन इन करें।',
  'Email or password is incorrect.':
    'ईमेल या पासवर्ड गलत है।',
  'Too many attempts. Please try again later.':
    'बहुत अधिक प्रयास हुए। कृपया बाद में फिर कोशिश करें।',
  'Waking up the server… The free server sleeps when idle, so this can take up to a minute.':
    'सर्वर चालू हो रहा है… मुफ़्त सर्वर खाली रहने पर सो जाता है, इसलिए इसमें एक मिनट तक लग सकता है।',
  'Check your internet connection.':
    'अपना इंटरनेट कनेक्शन जाँचें।',
  'Connecting to the server…':
    'सर्वर से जुड़ रहे हैं…',
  'The free server sleeps when idle, so the first start can take up to a minute. Your planner works meanwhile.':
    'मुफ़्त सर्वर खाली रहने पर सो जाता है, इसलिए पहली बार चालू होने में एक मिनट तक लग सकता है। तब तक आपका प्लानर काम करता है।',
  'Your planner works meanwhile.':
    'तब तक आपका प्लानर काम करता है।',
  // Cold-start screen (same copy as the website's ServerWaking panel).
  'STARTING UP': 'शुरू हो रहा है',
  'Waking up MediSaathi': 'MediSaathi को जगाया जा रहा है',
  'Connecting to MediSaathi': 'MediSaathi से जुड़ रहे हैं',
  'The free demo server sleeps when nobody is using it. The first visit can take up to a minute. Your planner and reminders work meanwhile.':
    'मुफ़्त डेमो सर्वर इस्तेमाल न होने पर सो जाता है। पहली बार खुलने में एक मिनट तक लग सकता है। तब तक आपका प्लानर और रिमाइंडर काम करते रहेंगे।',
  '{0} s': '{0} सेकंड',
  'SERVER NOT ANSWERING': 'सर्वर जवाब नहीं दे रहा',
  'The server is not answering': 'सर्वर जवाब नहीं दे रहा है',
  'Check your internet connection, then try again.': 'अपना इंटरनेट कनेक्शन जाँचें, फिर दोबारा कोशिश करें।',
  'Check again': 'फिर जाँचें',
  // Linking each medicine to its written direction.
  'Direction for this medicine': 'इस दवा का निर्देश',
  'Not linked': 'जोड़ा नहीं गया',
  'Direction for medicine {0}': 'दवा {0} का निर्देश',
  // Photo quality advice before upload.
  'This photo may be hard to read': 'यह फ़ोटो पढ़ने में मुश्किल हो सकती है',
  'The photo looks blurry. Hold the phone steady and tap the screen to focus.': 'फ़ोटो धुंधली लग रही है। फ़ोन स्थिर रखें और फ़ोकस के लिए स्क्रीन पर टैप करें।',
  'Part of the page looks washed out by light or flash. Tilt the page or move away from the lamp.': 'पेज का कुछ हिस्सा रोशनी या फ़्लैश से धुल गया लगता है। पेज को थोड़ा झुकाएँ या लैंप से दूर हटें।',
  'A clearer photo helps the AI read the handwriting. You will still review every field.': 'साफ़ फ़ोटो से AI लिखावट बेहतर पढ़ पाता है। आप फिर भी हर फ़ील्ड की जाँच करेंगे।',
  'Use anyway': 'फिर भी इस्तेमाल करें',
  // Reminder notifications (medicine names stay as written).
  'Time for {0}': '{0} लेने का समय',
  'Open MediSaathi to see which medicine and how much.': 'कौन-सी दवा और कितनी लेनी है, यह देखने के लिए MediSaathi खोलें।',
  'Keep your medicine reminders going': 'अपने दवा रिमाइंडर जारी रखें',
  'Open MediSaathi so it can schedule your next reminders.': 'MediSaathi खोलें ताकि वह आपके अगले रिमाइंडर तय कर सके।',
  'MediSaathi test reminder': 'MediSaathi परीक्षण रिमाइंडर',
  'Reminders are working on this phone.': 'इस फ़ोन पर रिमाइंडर काम कर रहे हैं।',
  'The shared demo account cannot be renamed, changed or deleted. Create your own fictional account to try these settings.':
    'साझा डेमो खाते का नाम, पासवर्ड नहीं बदला जा सकता और न ही उसे हटाया जा सकता है। ये सेटिंग आज़माने के लिए अपना काल्पनिक खाता बनाएँ।',
  'Pick the line written for this medicine. MediSaathi does not guess this link. A dose, unit and duration written in that line can then fill in your planner for you to check.':
    'इस दवा के लिए लिखी पंक्ति चुनें। MediSaathi यह जोड़ खुद अनुमान से नहीं बनाता। उस पंक्ति में लिखी खुराक, इकाई और अवधि फिर आपके प्लानर में भर सकती है, जिसे आप जाँचेंगे।',
  'Some directions could not be linked': 'कुछ निर्देश जोड़े नहीं जा सके',
  'Your medicines are confirmed. For the unlinked ones, enter the dose and duration yourself in the planner.':
    'आपकी दवाएँ पुष्टि हो गई हैं। जिनका निर्देश नहीं जुड़ा, उनकी खुराक और अवधि प्लानर में खुद भरें।',
  'The reader flagged this direction': 'पढ़ने वाले ने इस निर्देश पर ध्यान देने का निशान लगाया है',
  '{0}. Check it against your paper prescription.': '{0}। इसे अपने कागज़ के पर्चे से मिलाकर जाँचें।',
  'Two different durations': 'दो अलग-अलग अवधियाँ',
  'Your confirmed medicine and its direction give different durations, so neither was copied. Enter the duration from your prescription.':
    'आपकी पुष्टि की गई दवा और उसके निर्देश में अलग-अलग अवधि लिखी है, इसलिए कोई भी कॉपी नहीं की गई। अपने पर्चे से अवधि भरें।',
  'Name, strength, dose and duration are copied from your confirmed prescription and the direction you linked. Check each one. You choose the reminder times.':
    'नाम, ताकत, खुराक और अवधि आपके पुष्टि किए गए पर्चे और आपके जोड़े गए निर्देश से कॉपी की गई हैं। हर एक को जाँचें। रिमाइंडर के समय आप चुनें।',
  'This medicine name matches my prescription': 'यह दवा का नाम मेरे पर्चे से मेल खाता है',
  'This strength matches my prescription': 'यह ताकत मेरे पर्चे से मेल खाती है',
  'This duration matches my prescription': 'यह अवधि मेरे पर्चे से मेल खाती है',
  'This dose amount matches my prescription': 'यह खुराक की मात्रा मेरे पर्चे से मेल खाती है',
  'This unit matches my prescription': 'यह इकाई मेरे पर्चे से मेल खाती है',
  // Planner "Still needed" items.
  'medicine name': 'दवा का नाम',
  'dose amount': 'खुराक की मात्रा',
  unit: 'इकाई',
  'at least one reminder time': 'कम से कम एक रिमाइंडर समय',
  'start date': 'शुरू होने की तारीख',
  'duration (1 to 366 days)': 'अवधि (1 से 366 दिन)',
  'confirm the medicine name': 'दवा के नाम की पुष्टि करें',
  'confirm the strength': 'ताकत की पुष्टि करें',
  'confirm the duration': 'अवधि की पुष्टि करें',
  'confirm the dose amount': 'खुराक की मात्रा की पुष्टि करें',
  'confirm the unit': 'इकाई की पुष्टि करें',
};
