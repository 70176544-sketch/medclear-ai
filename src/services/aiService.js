import {
  buildGeneralDoctorPrompt,
  buildSystemPrompt,
} from '../prompts/systemPrompt';
import { SAMPLE_CARDS } from '../data/samples';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY?.trim();
const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

const DISCLAIMERS = {
  en: 'MedClear AI provides educational clarity only and does not replace a licensed doctor, pharmacist, or medical diagnosis. Always confirm medication changes or test interpretations with your healthcare provider.',
  'ur-roman':
    'MedClear AI sirf maloomat aur samajh ke liye hai—yeh doctor ka mashwara ya medical diagnosis nahi hai. Kisi bhi dawai ya test report ke faislay se pehle apne doctor ya pharmacist se zaroor mashwara karein.',
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const headerMatch = result.match(/^data:([^;]+);base64,/i);
      const mimeType = file?.type || headerMatch?.[1] || 'image/jpeg';
      const base64Data = result.replace(/^data:[^;]+;base64,/i, '').trim();
      resolve({ base64Data, mimeType });
    };
    reader.onerror = () => reject(new Error('Failed to read uploaded image file.'));
    reader.readAsDataURL(file);
  });
}

function getSampleResponse(sampleId, language) {
  const isUrdu = language === 'ur-roman';

  if (sampleId === 'sample-fever-rx') {
    return {
      mode: 'prescription',
      source: 'demo',
      title: isUrdu
        ? 'Bukhar aur Gale ke Dard ka Nuskha (Schedule)'
        : 'Fever & Throat Prescription Schedule',
      summary: isUrdu
        ? 'Is nuskhe mein bukhar kam karne, throat infection control karne, maiday (stomach) ki hifazat, aur allergy/pani ki kami poori karne ki dawaiyan shamil hain. Har dawai ka waqt aur khane se pehle/baad ka rule neeche table mein diya gaya hai.'
        : 'This prescription combines stomach protection, fever/pain relief, a short antibiotic course, optional bedtime allergy relief, and hydration support. Follow the mealtime schedule below carefully.',
      prescriptionSchedule: isUrdu
        ? [
            {
              medicine: 'Pantoprazole 40mg',
              shorthand: 'OD AC (5 din)',
              morning: '1 goli',
              afternoon: '—',
              evening: '—',
              night: '—',
              foodRule: 'Nashtay se 30 min pehle (Khali pait)',
              notes: 'Maiday mein tezabiyat aur dawaiyon ki jalan se bachao ke liye.',
            },
            {
              medicine: 'Paracetamol 500mg',
              shorthand: 'TID PC',
              morning: '1 goli',
              afternoon: '1 goli',
              evening: '—',
              night: '1 goli',
              foodRule: 'Khane ke baad (After food)',
              notes: 'Bukhar aur jism ke dard ke liye. Do khurakon mein kam az kam 6 ghante ka waqfa rakhein.',
            },
            {
              medicine: 'Azithromycin 500mg',
              shorthand: 'OD PC (3 din)',
              morning: '1 goli',
              afternoon: '—',
              evening: '—',
              night: '—',
              foodRule: 'Khane ke baad (Rozana ek hi waqt)',
              notes: 'Antibiotic course — agar tabiyat behtar ho jaye tab bhi 3 din ka course poora karein.',
            },
            {
              medicine: 'Cetirizine 10mg',
              shorthand: 'HS',
              morning: '—',
              afternoon: '—',
              evening: '—',
              night: '1 goli',
              foodRule: 'Raat sone se pehle',
              notes: 'Cheenk aur naak behne ke liye; is se halki neend aa sakti hai.',
            },
            {
              medicine: 'ORS Sachet',
              shorthand: 'SOS',
              morning: 'Zaroorat par',
              afternoon: 'Zaroorat par',
              evening: 'Zaroorat par',
              night: '—',
              foodRule: '1 liter saaf pani mein ghol kar piyein',
              notes: 'Sirf tab jab kamzori, paseena ya pani ki kami mehsoos ho.',
            },
          ]
        : [
            {
              medicine: 'Tab Pantoprazole 40mg',
              shorthand: 'OD AC (5 days)',
              morning: '1 tab',
              afternoon: '—',
              evening: '—',
              night: '—',
              foodRule: 'Before breakfast (30 min AC)',
              notes: 'Protects your stomach lining from acidity caused by fever/pain medicines.',
            },
            {
              medicine: 'Tab Paracetamol 500mg',
              shorthand: 'TID PC',
              morning: '1 tab',
              afternoon: '1 tab',
              evening: '—',
              night: '1 tab',
              foodRule: 'After meals (PC)',
              notes: 'Reduces fever and body aches. Keep at least 6 hours between doses.',
            },
            {
              medicine: 'Tab Azithromycin 500mg',
              shorthand: 'OD PC (3 days)',
              morning: '1 tab',
              afternoon: '—',
              evening: '—',
              night: '—',
              foodRule: 'After meals, same time daily',
              notes: 'Antibiotic course — complete all 3 days unless your doctor advises otherwise.',
            },
            {
              medicine: 'Tab Cetirizine 10mg',
              shorthand: 'HS',
              morning: '—',
              afternoon: '—',
              evening: '—',
              night: '1 tab',
              foodRule: 'At bedtime (HS)',
              notes: 'Eases sneezing/runny nose; may cause mild drowsiness.',
            },
            {
              medicine: 'ORS Sachet',
              shorthand: 'SOS',
              morning: 'As needed',
              afternoon: 'As needed',
              evening: 'As needed',
              night: '—',
              foodRule: 'Dissolve 1 sachet in 1L clean water',
              notes: 'Use only when feeling dehydrated, weak, or sweating heavily.',
            },
          ],
      labMarkers: [],
      labelAnalysis: null,
      followUpAnswer: '',
      excessEffects: isUrdu
        ? [
            'Paracetamol ki zyada miqdar (din mein 4,000mg se upar ya bar-bar double dose) jigar (liver) par bhari bojh daal sakti hai.',
            'Azithromycin zaroorat se zyada ya baghair mashware ke lene se pait kharab ho sakta hai aur antibiotic resistance barh sakti hai.',
            'Pantoprazole ya Cetirizine ki extra goliyan lene se susti, chakkar ya maiday ke hazme mein rukawat aa sakti hai.',
          ]
        : [
            'Taking Paracetamol too frequently or above daily limits can strain or injure the liver.',
            'Overusing Azithromycin without medical need can trigger stomach upset and build antibiotic resistance.',
            'Extra doses of Cetirizine or Pantoprazole can increase drowsiness, dizziness, or digestive discomfort.',
          ],
      questionsForDoctor: isUrdu
        ? [
            {
              question: 'Kya bukhar utarne par Paracetamol band kar sakte hain?',
              answer:
                'Aam taur par Paracetamol bukhar ya dard ke liye hoti hai, is liye bukhar bilkul theek hone par aksar sirf zaroorat par li jati hai.',
            },
            {
              question: 'Agar 3 din mein bukhar kam na ho toh kab dobara dikhana chahiye?',
              answer:
                'Agar 48–72 ghante baad bhi tez bukhar rahe ya saans lene/nigalne mein mushkil ho toh dobara doctor se checkup zaroori hota hai.',
            },
            {
              question: 'Kya Azithromycin ka 3 din ka course poora karna zaroori hai?',
              answer:
                'Haan, antibiotics ka poora course mukammal karna chahiye taake infection dobara wapas na aaye, chahe tabiyat pehle behtar lage.',
            },
            {
              question: 'Kya in dawaiyon ke darmiyan kisi aur dawai se interaction ho sakta hai?',
              answer:
                'Kuch painkillers ya cold syrups mein pehle se Paracetamol shamil hoti hai, is liye double dose se bachne ke liye har label check karein.',
            },
          ]
        : [
            {
              question: 'If my fever settles early, should I stop Paracetamol and only take it as needed?',
              answer:
                'Paracetamol is generally used for symptom relief, so once fever and body aches resolve, many doctors allow taking it only when needed.',
            },
            {
              question: 'When should I follow up if fever or throat pain lasts beyond 3 days?',
              answer:
                'If high fever persists past 48–72 hours or swallowing/breathing gets harder, a prompt re-evaluation helps rule out worsening infection.',
            },
            {
              question: 'Should I finish the full 3-day Azithromycin course even if I feel better on day 2?',
              answer:
                'Yes—antibiotic courses are usually completed in full as prescribed so lingering bacteria do not rebound.',
            },
            {
              question: 'Do any of these medicines interact with other painkillers or cold remedies?',
              answer:
                'Many multi-symptom cold syrups already contain Paracetamol, so avoid stacking them to prevent accidental overdose.',
            },
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  if (sampleId === 'sample-cbc-lab') {
    return {
      mode: 'lab',
      source: 'demo',
      title: isUrdu ? 'CBC Blood Report ka Khulasa' : 'Complete Blood Count (CBC) Breakdown',
      summary: isUrdu
        ? 'Aapke zyada tar blood markers (Platelets, RBC, aur MCV) bilkul normal range mein hain. Hemoglobin aur Hematocrit mamooli se kam hain jabke WBC aur Neutrophils thode barhe hue hain—jo aksar kisi haliya infection ya inflammation ki taraf ishara kar sakte hain.'
        : 'Most core blood markers (RBC, Platelets, and MCV) fall squarely within normal ranges. Hemoglobin and Hematocrit are mildly below range, while WBC and Neutrophils are mildly elevated—often seen when the body is responding to an infection or inflammation.',
      prescriptionSchedule: [],
      labMarkers: isUrdu
        ? [
            {
              marker: 'Hemoglobin (Hb)',
              value: '11.1 g/dL',
              referenceRange: '12.0 – 15.5 g/dL',
              status: 'Low',
              explanation:
                'Khoon mein oxygen le jane wala protein mamooli sa kam hai (mild anemia ho sakta hai).',
            },
            {
              marker: 'WBC Count',
              value: '12.4 x10^9/L',
              referenceRange: '4.0 – 11.0 x10^9/L',
              status: 'High',
              explanation:
                'Safed khuliye (immune cells) thode zyada hain, jo jism ke infection se larne ki nishani ho sakti hai.',
            },
            {
              marker: 'RBC Count',
              value: '4.35 million/uL',
              referenceRange: '4.0 – 5.2 million/uL',
              status: 'Normal',
              explanation: 'Surkh khuliyon ki ginti sehatmand range ke andar hai.',
            },
            {
              marker: 'Hematocrit (HCT)',
              value: '34.2 %',
              referenceRange: '36.0 – 46.0 %',
              status: 'Low',
              explanation:
                'Khoon mein red blood cells ka tanasub halka sa kam hai, jo low Hemoglobin se mutabiq rakhta hai.',
            },
            {
              marker: 'Platelet Count',
              value: '245 x10^9/L',
              referenceRange: '150 – 450 x10^9/L',
              status: 'Normal',
              explanation: 'Khoon jamane wale platelets bilkul normal aur balanced hain.',
            },
            {
              marker: 'MCV',
              value: '84.0 fL',
              referenceRange: '80.0 – 100.0 fL',
              status: 'Normal',
              explanation: 'Red blood cells ka size bilkul normal hai.',
            },
            {
              marker: 'Neutrophils',
              value: '76 %',
              referenceRange: '40 – 70 %',
              status: 'High',
              explanation:
                'Yeh white blood cells ki ek qism hai jo bacterial ya acute stress/infection mein barh sakti hai.',
            },
          ]
        : [
            {
              marker: 'Hemoglobin (Hb)',
              value: '11.1 g/dL',
              referenceRange: '12.0 – 15.5 g/dL',
              status: 'Low',
              explanation:
                'Slightly below the typical range for oxygen-carrying protein; can reflect mild anemia or hydration shifts.',
            },
            {
              marker: 'WBC Count',
              value: '12.4 x10^9/L',
              referenceRange: '4.0 – 11.0 x10^9/L',
              status: 'High',
              explanation:
                'Mildly elevated white blood cells, commonly seen when your immune system is fighting an infection.',
            },
            {
              marker: 'RBC Count',
              value: '4.35 million/uL',
              referenceRange: '4.0 – 5.2 million/uL',
              status: 'Normal',
              explanation: 'Total red blood cell count is healthy and within expected limits.',
            },
            {
              marker: 'Hematocrit (HCT)',
              value: '34.2 %',
              referenceRange: '36.0 – 46.0 %',
              status: 'Low',
              explanation:
                'Proportion of red blood cells in your blood is slightly low, consistent with the mildly lower Hemoglobin.',
            },
            {
              marker: 'Platelet Count',
              value: '245 x10^9/L',
              referenceRange: '150 – 450 x10^9/L',
              status: 'Normal',
              explanation: 'Clotting cells are right in the middle of the healthy range.',
            },
            {
              marker: 'MCV',
              value: '84.0 fL',
              referenceRange: '80.0 – 100.0 fL',
              status: 'Normal',
              explanation: 'Average size of your red blood cells is normal.',
            },
            {
              marker: 'Neutrophils',
              value: '76 %',
              referenceRange: '40 – 70 %',
              status: 'High',
              explanation:
                'First-responder white blood cells are mildly elevated, often accompanying an acute infection or inflammation.',
            },
          ],
      labelAnalysis: null,
      followUpAnswer: '',
      excessEffects: isUrdu
        ? [
            'Agar kam Hemoglobin aur HCT ko nazarandaz kiya jaye toh musalsal thakan, kamzori aur saans phoolne ki shikayat barh sakti hai.',
            'Barha hua WBC aur Neutrophils agar baghair ilaaj ke barhta rahe toh kisi chhupe hue infection ya sujan ke tezi se phailne ka khatra rehta hai.',
            'Khud se baghair test ke zyada Iron supplements lene se qabz, maiday mein dard ya jism mein iron ki zyadati ho sakti hai.',
          ]
        : [
            'Leaving low Hemoglobin and Hematocrit unchecked can worsen ongoing fatigue, dizziness, and shortness of breath.',
            'Persistently elevated WBC and Neutrophils without follow-up may allow an underlying infection or inflammation to linger.',
            'Taking high-dose iron supplements unnecessarily without testing can cause stomach upset, constipation, or excess iron buildup.',
          ],
      questionsForDoctor: isUrdu
        ? [
            {
              question: 'Kya kam Hemoglobin ke liye Iron ya Ferritin test karwana zaroori hai?',
              answer:
                'Haan, Ferritin aur Iron tests se pata chalta hai ke kam Hemoglobin ki wajah iron ki kami hai ya koi aur sabab.',
            },
            {
              question: 'WBC aur Neutrophils barhne ki kya wajah ho sakti hai?',
              answer:
                'Yeh aam taur par tab barhte hain jab jism kisi haliya infection, gale ki kharabi ya sujan ka muqabla kar raha ho.',
            },
            {
              question: 'Kya mujhe diet ya supplement mein koi tabdeeli karni chahiye?',
              answer:
                'Palak, daalein, anday aur Vitamin C wali ghiza madadgar hoti hain, lekin iron ki goli doctor ke mashware ke baad shuru karein.',
            },
            {
              question: 'Kitne hafton baad repeat CBC test karwana munasib hoga?',
              answer:
                'Aksar doctors infection theek hone ke 2 se 4 hafton baad repeat CBC dekhna pasand karte hain taake counts ki wapsi check ho sake.',
            },
          ]
        : [
            {
              question: 'Should we check Iron, Ferritin, or Vitamin B12 levels to clarify the mildly low Hemoglobin?',
              answer:
                'Yes—Iron, Ferritin, and B12 panels pinpoint whether low Hemoglobin comes from a simple nutrient deficiency or recovery from illness.',
            },
            {
              question: 'Do the slightly elevated WBC and Neutrophils fit with an active infection?',
              answer:
                'Mildly raised WBC and Neutrophils often reflect your immune system actively clearing a bacterial or acute inflammatory trigger.',
            },
            {
              question: 'Do I need dietary changes or iron supplements right now?',
              answer:
                'Iron-rich foods (beans, leafy greens, lean meats) paired with Vitamin C are safe daily steps, while targeted supplements work best once deficiency is confirmed.',
            },
            {
              question: 'When should we repeat the CBC to make sure counts return to baseline?',
              answer:
                'Clinicians commonly recheck a CBC in 2 to 4 weeks after symptoms settle to confirm white cells normalize and Hemoglobin recovers.',
            },
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  // Sample Food Nutrition Label
  return {
    mode: 'label',
    source: 'demo',
    title: isUrdu
      ? 'Choco-Crunch Oat Bar — Nutrition aur Allergen Jaiza'
      : 'Choco-Crunch Oat Bar — Label & Allergen Breakdown',
    summary: isUrdu
      ? 'Yeh snack bar oats aur peanuts se fori energy deta hai, lekin is mein Added Sugar (16g) aur Sodium (310mg) ek chote bar ke hisaab se kafi zyada hai. Is mein Milk, Soy, aur Peanuts mojood hain.'
      : 'While rolled oats and peanuts contribute quick energy and 5g of protein, a single 50g bar delivers a high dose of added sugar (16g) and moderately high sodium (310mg), plus multiple major allergens.',
    prescriptionSchedule: [],
    labMarkers: [],
    labelAnalysis: isUrdu
      ? {
          ingredientsSummary: [
            'Rolled Oats & Roasted Peanuts: Bunyadi anaj aur thoda sa protein (5g) dete hain.',
            'High-Fructose Corn Syrup + Sugar: Meethas ka main zariya, jo blood sugar ko tezi se barha sakta hai.',
            'Palm Kernel Oil: Saturated fat (3.5g) ka source hai.',
            'TBHQ & Artificial Caramel Flavor: Shelf life barhane wala preservative aur masnooi zaiqa.',
          ],
          allergens: ['Milk (Doodh)', 'Soy (Soy Lecithin)', 'Peanuts', 'Cross-contact: Tree Nuts & Wheat'],
          warnings: [
            {
              nutrient: 'Added Sugar',
              level: 'High',
              detail: '16g Added Sugar (rozana ki limit ka ~32% sirf ek 50g bar mein). Sugar ke mareezon ke liye ahtiyat zaroori hai.',
            },
            {
              nutrient: 'Sodium (Namak)',
              level: 'Moderate',
              detail: '310mg Sodium (13% DV) — snack bar ke liye thoda zyada hai; high BP wale log dhyan rakhein.',
            },
            {
              nutrient: 'Preservatives / Fats',
              level: 'Moderate',
              detail: 'Is mein Palm Kernel Oil (3.5g saturated fat) aur TBHQ preservative shamil hai.',
            },
          ],
          storageNotes:
            '25°C se kam thandi aur khushk jagah par seedhi dhoop se door rakhein. Packet kholne ke 24 ghante ke andar istemal karein.',
        }
      : {
          ingredientsSummary: [
            'Rolled Oats & Roasted Peanuts: Whole-grain base providing modest fiber (2g) and protein (5g).',
            'High-Fructose Corn Syrup & Sugar: Primary sweeteners contributing rapidly absorbed simple sugars.',
            'Palm Kernel Oil: Source of saturated fat (3.5g per bar) used for coating texture.',
            'TBHQ & Artificial Caramel Flavor: Synthetic antioxidant preservative and flavoring agent.',
          ],
          allergens: ['Milk', 'Soy (Soy Lecithin)', 'Peanuts', 'Possible trace: Tree Nuts & Wheat'],
          warnings: [
            {
              nutrient: 'Added Sugar',
              level: 'High',
              detail: '16g Added Sugars (32% Daily Value) in one small bar — roughly 4 teaspoons of added sugar.',
            },
            {
              nutrient: 'Sodium',
              level: 'Moderate',
              detail: '310mg Sodium (13% Daily Value) — relatively salty for a sweet snack bar.',
            },
            {
              nutrient: 'Saturated Fat & Additives',
              level: 'Moderate',
              detail: '3.5g saturated fat (from palm kernel oil & cocoa butter) plus TBHQ preservative.',
            },
          ],
          storageNotes:
            'Store in a cool, dry place below 25°C away from direct sunlight. Consume within 24 hours once opened.',
        },
    followUpAnswer: '',
    excessEffects: isUrdu
      ? [
          'Rozana 16g jaisi zyada added sugar lene se wazan barhne, blood sugar mein tezi se utar-charhao aur Type 2 diabetes ka khatra barh sakta hai.',
          '310mg sodium aur saturated fat ki musalsal zyadati blood pressure ko barha kar dil (heart) par izafi dabao daal sakti hai.',
          'Milk, Soy ya Peanuts se hassasiyat (allergy) hone par thori si miqdar bhi skin rash, soojan ya saans ki takleef paida kar sakti hai.',
        ]
      : [
          'Frequent intake of high added sugar (16g per small bar) can drive weight gain, energy crashes, and insulin resistance over time.',
          'Excess sodium (310mg) combined with saturated fat (3.5g) can gradually raise blood pressure and add cardiovascular strain.',
          'For anyone sensitive to Milk, Soy, or Peanuts, even small traces can trigger allergic reactions ranging from hives to breathing trouble.',
        ],
    questionsForDoctor: isUrdu
      ? [
          {
            question: 'Kya mere blood sugar ke hisaab se rozana itni added sugar lena theek hai?',
            answer:
              'Rozana ke istemal ke liye 16g added sugar kafi zyada hai—behtar hai ise sirf kabhi kabhar aadhi ya ek choti serving tak mehdood rakhein.',
          },
          {
            question: 'High blood pressure ke sath din bhar mein sodium ki limit kitni rakhni chahiye?',
            answer:
              'Aksar heart guidelines rozana total sodium 1,500–2,300mg se kam rakhne ka mashwara deti hain, is liye is bar ke baad baqi khane mein namak kam rakhein.',
          },
          {
            question: 'Kya shared-facility (Tree Nuts / Wheat) warning se parhez zaroori hai?',
            answer:
              'Agar aapko severe ya anaphylactic allergy hai toh shared-facility products se bachna zaroori hota hai; mild sensitivity par apne doctor se tasdeeq karein.',
          },
          {
            question: 'Is ke bajaye kaunsa low-sugar healthy snack behtar rahega?',
            answer:
              'Unsweetened dahi ke sath berries, bhunay hue chane ya muthi bhar sada badam/akhrot kam sugar aur behtar fiber dete hain.',
          },
        ]
      : [
          {
            question: 'Does 16g of added sugar fit safely within my daily blood-sugar or weight goals?',
            answer:
              'For everyday snacking, 16g of added sugar (~4 teaspoons) is high; keeping it as an occasional treat helps avoid blood-sugar spikes.',
          },
          {
            question: 'How should I balance 310mg of sodium if I watch my blood pressure?',
            answer:
              'Most heart-health guidelines aim under 1,500–2,300mg of sodium per day, so pair this snack with fresh, low-salt meals later in the day.',
          },
          {
            question: 'Should I avoid products made in shared tree-nut/wheat facilities?',
            answer:
              'If you have a severe allergy, cross-contact warnings matter—avoid shared-equipment snacks unless your allergist confirms otherwise.',
          },
          {
            question: 'What lower-sugar, higher-fiber snack alternatives work better?',
            answer:
              'Plain nuts with fresh fruit, roasted chickpeas, or plain Greek yogurt offer steady energy and protein without heavy added sugar.',
          },
        ],
    disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
  };
}

function parsePrescriptionLine(line, isUrdu) {
  const upper = line.toUpperCase();
  const cleanLine = line.replace(/^\d+[.)]\s*/, '').trim();
  const medMatch = cleanLine.split(/[-—–:]/)[0].trim();

  let morning = '—';
  let afternoon = '—';
  let evening = '—';
  let night = '—';
  const tags = [];

  if (/\bQID\b/.test(upper)) {
    morning = isUrdu ? '1 khurak' : '1 dose';
    afternoon = isUrdu ? '1 khurak' : '1 dose';
    evening = isUrdu ? '1 khurak' : '1 dose';
    night = isUrdu ? '1 khurak' : '1 dose';
    tags.push('QID');
  } else if (/\b(TID|TDS)\b/.test(upper)) {
    morning = isUrdu ? '1 khurak' : '1 dose';
    afternoon = isUrdu ? '1 khurak' : '1 dose';
    night = isUrdu ? '1 khurak' : '1 dose';
    tags.push('TID');
  } else if (/\b(BD|BID)\b/.test(upper)) {
    morning = isUrdu ? '1 khurak' : '1 dose';
    night = isUrdu ? '1 khurak' : '1 dose';
    tags.push('BD');
  } else if (/\bHS\b/.test(upper)) {
    night = isUrdu ? '1 khurak' : '1 dose';
    tags.push('HS');
  } else if (/\bOD\b/.test(upper)) {
    morning = isUrdu ? '1 khurak' : '1 dose';
    tags.push('OD');
  } else if (/\b(SOS|PRN)\b/.test(upper)) {
    morning = isUrdu ? 'Zaroorat par' : 'As needed';
    afternoon = isUrdu ? 'Zaroorat par' : 'As needed';
    evening = isUrdu ? 'Zaroorat par' : 'As needed';
    tags.push('SOS');
  } else {
    morning = isUrdu ? 'Nuskhe ke mutabiq' : 'Per label';
  }

  let foodRule = isUrdu ? 'Doctor ke mashware ke mutabiq' : 'As directed';
  if (/\bAC\b/.test(upper) || /BEFORE FOOD|EMPTY STOMACH/i.test(cleanLine)) {
    foodRule = isUrdu ? 'Khane se pehle (Before food)' : 'Before food (AC)';
    tags.push('AC');
  } else if (/\bPC\b/.test(upper) || /AFTER FOOD|WITH FOOD/i.test(cleanLine)) {
    foodRule = isUrdu ? 'Khane ke baad (After food)' : 'After food (PC)';
    tags.push('PC');
  } else if (/\bHS\b/.test(upper)) {
    foodRule = isUrdu ? 'Raat sone se pehle' : 'At bedtime (HS)';
  }

  return {
    medicine: medMatch || cleanLine,
    shorthand: tags.length ? tags.join(' ') : 'Custom',
    morning,
    afternoon,
    evening,
    night,
    foodRule,
    notes: cleanLine,
  };
}

const LAB_REFERENCE_DB = [
  { key: /hemoglobin|\bhb\b/i, name: 'Hemoglobin (Hb)', min: 12.0, max: 15.5, unit: 'g/dL', ref: '12.0 – 15.5 g/dL' },
  { key: /\bwbc\b|white blood/i, name: 'WBC Count', min: 4.0, max: 11.0, unit: 'x10^9/L', ref: '4.0 – 11.0 x10^9/L' },
  { key: /\brbc\b|red blood/i, name: 'RBC Count', min: 4.0, max: 5.2, unit: 'million/uL', ref: '4.0 – 5.2 million/uL' },
  { key: /platelet|\bplt\b/i, name: 'Platelet Count', min: 150, max: 450, unit: 'x10^9/L', ref: '150 – 450 x10^9/L' },
  { key: /hematocrit|\bhct\b/i, name: 'Hematocrit (HCT)', min: 36, max: 46, unit: '%', ref: '36.0 – 46.0 %' },
  { key: /\bmcv\b/i, name: 'MCV', min: 80, max: 100, unit: 'fL', ref: '80.0 – 100.0 fL' },
  { key: /neutrophil/i, name: 'Neutrophils', min: 40, max: 70, unit: '%', ref: '40 – 70 %' },
  { key: /glucose|fasting sugar|blood sugar/i, name: 'Fasting Glucose', min: 70, max: 99, unit: 'mg/dL', ref: '70 – 99 mg/dL' },
  { key: /hba1c|a1c/i, name: 'HbA1c', min: 4.0, max: 5.6, unit: '%', ref: '4.0 – 5.6 %' },
  { key: /creatinine/i, name: 'Serum Creatinine', min: 0.6, max: 1.2, unit: 'mg/dL', ref: '0.6 – 1.2 mg/dL' },
  { key: /cholesterol/i, name: 'Total Cholesterol', min: 0, max: 200, unit: 'mg/dL', ref: '< 200 mg/dL' },
  { key: /\btsh\b/i, name: 'TSH', min: 0.4, max: 4.0, unit: 'mIU/L', ref: '0.4 – 4.0 mIU/L' },
  { key: /vitamin\s*d/i, name: 'Vitamin D (25-OH)', min: 30, max: 100, unit: 'ng/mL', ref: '30 – 100 ng/mL' },
];

function parseCustomLabReport(text, isUrdu) {
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const markers = [];

  for (const line of lines) {
    const numMatch = line.match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) continue;
    const val = parseFloat(numMatch[1]);
    const refEntry = LAB_REFERENCE_DB.find((entry) => entry.key.test(line));
    if (refEntry) {
      let status = 'Normal';
      if (val < refEntry.min) status = 'Low';
      else if (val > refEntry.max) status = 'High';
      markers.push({
        marker: refEntry.name,
        value: `${val} ${refEntry.unit}`,
        referenceRange: refEntry.ref,
        status,
        explanation: isUrdu
          ? status === 'Normal'
            ? 'Yeh value aam adult range ke andar hai.'
            : status === 'Low'
            ? 'Yeh value aam range se kam hai; doctor se wajah aur zaroori test poochein.'
            : 'Yeh value aam range se zyada hai; apni alamat ke sath doctor ko dikhayein.'
          : status === 'Normal'
          ? 'Falls within the typical adult reference range.'
          : status === 'Low'
          ? 'Below the typical adult reference range; discuss with your doctor in context of symptoms.'
          : 'Above the typical adult reference range; review with your clinician alongside your health history.',
      });
    }
  }

  return markers;
}

const TOPICAL_KEYWORDS_RE =
  /moisturiz|ceramide|hyaluronic|niacinamide|salicylic|retinol|retinoid|glycolic|lactic|benzoyl|sunscreen|\bspf\b|cleanser|toner|serum|lotion|cream|ointment|balm|emollient|\bgel\b|shampoo|conditioner|body wash|face wash|skincare|skin care|cosmetic|topical|dermatolog|external use only|for external use|avoid contact with eyes|patch test|\bapply\b|fragrance[- ]free|paraben|non[- ]comedogenic|cetyl alcohol|cetearyl|glycerin|dimethicone|petrolatum|shea butter|panthenol|barrier/i;

function isTopicalProductContext({ text = '', imageFile = null, history = [] } = {}) {
  const pieces = [text, imageFile?.name || ''];
  for (const msg of history.slice(-6)) {
    if (msg.text) pieces.push(msg.text);
    if (msg.imageName) pieces.push(msg.imageName);
    if (msg.structured?.title) pieces.push(msg.structured.title);
    if (msg.structured?.summary) pieces.push(msg.structured.summary);
    if (msg.followUpText) pieces.push(msg.followUpText);
  }
  return TOPICAL_KEYWORDS_RE.test(pieces.filter(Boolean).join(' '));
}

function buildTopicalLabelAnalysis(text, isUrdu, imageFile) {
  const sensitizerKeywords = [
    { key: /fragrance|parfum|perfume/i, label: isUrdu ? 'Fragrance / Parfum (Khushboo)' : 'Fragrance / Parfum' },
    { key: /essential oil|lavender|tea tree|eucalyptus|peppermint|limonene|linalool/i, label: 'Essential Oils' },
    { key: /lanolin/i, label: 'Lanolin' },
    { key: /paraben/i, label: 'Parabens' },
    { key: /sulfate|sls|sles/i, label: 'Sulfates (SLS/SLES)' },
    { key: /alcohol denat|isopropyl alcohol|sd alcohol/i, label: 'Drying Alcohols' },
    { key: /soy|almond|oat|milk|nut|shea/i, label: 'Botanical / Nut / Oat Derivatives' },
  ];

  const detectedSensitizers = sensitizerKeywords
    .filter((item) => item.key.test(text))
    .map((item) => item.label);

  const isFragranceFree = /fragrance[- ]free|unscented/i.test(text);
  const hasActives = /retinol|retinoid|salicylic|glycolic|lactic|benzoyl|aha|bha|spf/i.test(text);

  const allergens = detectedSensitizers.length
    ? detectedSensitizers
    : isFragranceFree
    ? [isUrdu ? 'Fragrance-free formula (phir bhi patch test behtar hai)' : 'Fragrance-free noted; patch-test if ultra-sensitive']
    : [isUrdu ? 'Fragrance / preservatives ke liye ingredient list check karein' : 'Check full INCI list for Fragrance, Essential Oils, or Preservatives if reactive'];

  const warnings = [
    {
      nutrient: isUrdu ? 'External Use Only' : 'External Use Only',
      level: 'Moderate',
      detail: isUrdu
        ? 'Yeh product sirf jild (skin) ke bahari istemal ke liye hai—nigalne ya aankhon ke andar lagne se bachayein.'
        : 'For external skin use only—do not ingest and keep away from eyes, lips, and broken skin.',
    },
    hasActives
      ? {
          nutrient: isUrdu ? 'Active Ingredients' : 'Active Potency',
          level: 'Moderate',
          detail: isUrdu
            ? 'Exfoliating acids ya retinoids ke zyada istemal se khushki, jalan ya dhoop ki hassasiyat barh sakti hai.'
            : 'Contains active exfoliants/retinoids/SPF—over-layering can cause dryness, peeling, or sun sensitivity.',
        }
      : {
          nutrient: isUrdu ? 'Over-Application Risk' : 'Layering & Buildup',
          level: 'Low',
          detail: isUrdu
            ? 'Zyada moti teh lagane se masam (pores) band ho sakte hain ya makeup/sunscreen pilling kar sakta hai.'
            : 'Applying excessively thick layers can feel heavy, pill under sunscreen, or clog pores on acne-prone skin.',
        },
  ];

  const ingredientsLine = text
    .split(/\n+/)
    .find((l) => /ingredients?/i.test(l))
    ?.replace(/^ingredients?\s*[:\-]?\s*/i, '')
    .trim();

  const ingredientsSummary = ingredientsLine
    ? ingredientsLine
        .split(',')
        .slice(0, 6)
        .map((item) => item.trim())
        .filter(Boolean)
    : [
        imageFile?.name
          ? isUrdu
            ? `Uploaded topical product (${imageFile.name}): skin barrier support, hydration aur emollients ka aam jaiza.`
            : `Uploaded topical product (${imageFile.name}): skin barrier, humectant, and emollient review.`
          : isUrdu
          ? 'Skin barrier, hydration (ceramides/glycerin) aur mumkina skin sensitizers ka jaiza liya gaya hai.'
          : 'Reviewed provided topical label for barrier-supporting agents, active ingredients, and potential skin sensitizers.',
      ];

  const storageLine =
    text
      .split(/\n+/)
      .find((l) => /store|storage|cool|room temp|sunlight|cap|external/i.test(l))
      ?.trim() ||
    (isUrdu
      ? 'Sirf bahari istemal ke liye. Dhakkan mazbooti se band rakhein aur seedhi dhoop ya garmi se door thandi jagah rakhein.'
      : 'For external use only. Keep tightly capped at room temperature away from direct heat and sunlight.');

  return {
    ingredientsSummary,
    allergens,
    warnings,
    storageNotes: storageLine,
  };
}

function buildTopicalLabelResponse({ text, imageFile, language }) {
  const isUrdu = language === 'ur-roman';
  const labelAnalysis = buildTopicalLabelAnalysis(text || '', isUrdu, imageFile);
  const productRef = imageFile?.name ? ` (${imageFile.name})` : '';

  return {
    mode: 'label',
    source: 'demo',
    title: isUrdu
      ? `Skincare / Topical Product Tajziya${productRef}`
      : `Skincare / Topical Label Breakdown${productRef}`,
    summary: isUrdu
      ? `Yeh ek bahari (topical) skincare product hai${productRef}. Is mein jild ki nami aur barrier ki hifazat karne wale ajza ke sath external-use hidayat aur patch-test rehnumai neeche di gayi hai.`
      : `Identified this as an external-use skincare/topical product${productRef}. Below is a topical breakdown covering skin ingredients, sensitizer checks, application safety, and storage notes.`,
    prescriptionSchedule: [],
    labMarkers: [],
    labelAnalysis,
    followUpAnswer: '',
    excessEffects: isUrdu
      ? [
          'Zaroorat se zyada moti teh lagane se pores band (congestion/breakouts) ho sakte hain aur sunscreen ya makeup pilling kar sakta hai.',
          'Agar is mein active acids ya retinoids shamil hon toh zyada istemal se jild mein jalan, surkhi, khushki aur chhilka utar sakta hai.',
          'Aankhon ke qareeb ya kati-phati jild par lagne se tez chubhan ya contact irritation ho sakti hai (sirf bahari istemal ke liye).',
        ]
      : [
          'Over-applying heavy layers can lead to pore congestion/breakouts and product pilling under sunscreen or makeup.',
          'Excess use—especially if active acids or retinoids are present—can irritate the skin barrier, causing redness, dryness, or stinging.',
          'Contact near the eyes or on broken skin can cause eye sting or contact irritation. For external use only.',
        ],
    questionsForDoctor: isUrdu
      ? [
          {
            question: 'Kya yeh product meri skin type (dry, oily, acne-prone ya sensitive) ke liye theek hai?',
            answer:
              'Ceramides, glycerin aur panthenol wale barrier formulas zyada tar skin types ke liye safe hote hain, jabke bhari oils ya khushboo sensitive jild ko irritate kar sakte hain.',
          },
          {
            question: 'Din mein kitni baar aur kitni miqdar mein lagana chahiye?',
            answer:
              'Aam taur par subah aur raat chehre ya mutasira jagah par thori si (pea-sized) miqdar lagana kafi hota hai; shuru mein bazoo par patch test kar lein.',
          },
          {
            question: 'Kya is ke sath koi aur active serum ya cream istemal ki ja sakti hai?',
            answer:
              'Sada moisturizer actives ki khushki kam karta hai, lekin ek sath do tez acids ya retinoids lagane se jild mein jalan barh sakti hai.',
          },
        ]
      : [
          {
            question: 'Is this topical formula suitable for my skin type (dry, oily, acne-prone, or sensitive)?',
            answer:
              'Barrier-supporting formulas (such as ceramides, glycerin, or panthenol) suit most skin types, while fragrances or heavy occlusives can bother reactive or acne-prone skin.',
          },
          {
            question: 'How much should I apply, and should I patch-test first?',
            answer:
              'A thin, even pea-to-nickel-sized layer once or twice daily is usually enough; patch-testing on the inner forearm for 24–48 hours helps catch sensitivity early.',
          },
          {
            question: 'Can I layer it with retinoids, exfoliating acids, or prescription creams?',
            answer:
              'Gentle moisturizers generally pair well to buffer dryness, whereas stacking multiple exfoliating acids or strong actives increases irritation risk.',
          },
        ],
    disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
  };
}

function parseCustomLabel(text, isUrdu) {
  const lower = text.toLowerCase();
  const allergenKeywords = [
    { key: /milk|dairy|lactose|whey|casein/i, label: 'Milk / Dairy' },
    { key: /soy|soya|lecithin/i, label: 'Soy' },
    { key: /peanut/i, label: 'Peanuts' },
    { key: /tree nut|almond|cashew|walnut|hazelnut/i, label: 'Tree Nuts' },
    { key: /wheat|gluten/i, label: 'Wheat / Gluten' },
    { key: /\begg/i, label: 'Eggs' },
    { key: /shellfish|shrimp|crab/i, label: 'Shellfish' },
  ];

  const allergens = allergenKeywords.filter((a) => a.key.test(text)).map((a) => a.label);
  const warnings = [];

  const sugarMatch = text.match(/(?:added\s*)?sugars?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*g/i);
  if (sugarMatch) {
    const g = parseFloat(sugarMatch[1]);
    const level = g >= 12 ? 'High' : g >= 5 ? 'Moderate' : 'Low';
    warnings.push({
      nutrient: isUrdu ? 'Sugar (Cheeni)' : 'Sugar',
      level,
      detail: isUrdu
        ? `Har serving mein ${g}g sugar mojood hai (${level === 'High' ? 'kafi zyada' : level === 'Moderate' ? 'darmiyana' : 'kam'}).`
        : `${g}g sugar per serving (${level.toLowerCase()} level for a single serving).`,
    });
  }

  const sodiumMatch = text.match(/sodium\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*mg/i);
  if (sodiumMatch) {
    const mg = parseFloat(sodiumMatch[1]);
    const level = mg >= 400 ? 'High' : mg >= 140 ? 'Moderate' : 'Low';
    warnings.push({
      nutrient: isUrdu ? 'Sodium (Namak)' : 'Sodium',
      level,
      detail: isUrdu
        ? `Har serving mein ${mg}mg sodium mojood hai.`
        : `${mg}mg sodium per serving (${level.toLowerCase()} sodium load).`,
    });
  }

  if (warnings.length === 0) {
    warnings.push({
      nutrient: isUrdu ? 'Nutrition Check' : 'General Nutrition',
      level: 'Moderate',
      detail: isUrdu
        ? 'Sugar aur sodium ki exact miqdar dekhne ke liye label ki Nutrition Facts table check karein.'
        : 'Include exact grams of sugar and mg of sodium from the Nutrition Facts panel for finer flagging.',
    });
  }

  const storageLine =
    text
      .split(/\n+/)
      .find((l) => /store|storage|cool|refrigerat|freeze|sunlight/i.test(l))
      ?.trim() ||
    (isUrdu
      ? 'Thandi aur khushk jagah par dhoop se door mehfooz rakhein.'
      : 'Keep sealed in a cool, dry place away from direct heat or sunlight unless label specifies refrigeration.');

  const ingredientsLine = text
    .split(/\n+/)
    .find((l) => /ingredients?/i.test(l))
    ?.replace(/^ingredients?\s*[:\-]?\s*/i, '')
    .trim();

  const ingredientsSummary = ingredientsLine
    ? ingredientsLine
        .split(',')
        .slice(0, 6)
        .map((item) => item.trim())
        .filter(Boolean)
    : lower.length > 0
    ? [
        isUrdu
          ? 'Label text ke bunyadi ajza aur additives ka jaiza liya gaya hai.'
          : 'Analyzed provided product text for sweeteners, sodium, additives, and allergens.',
      ]
    : [];

  return {
    ingredientsSummary,
    allergens: allergens.length ? allergens : [isUrdu ? 'Koi aam allergen wazeh taur par nahi mila' : 'No common top allergens explicitly detected in pasted text'],
    warnings,
    storageNotes: storageLine,
  };
}

function buildFollowUpOrCustomLocalResponse({ text, imageFile, mode, language, history }) {
  const isUrdu = language === 'ur-roman';
  const trimmed = (text || '').trim();

  // Check if input matches one of the 3 sample payloads
  const matchedSample = SAMPLE_CARDS.find((s) => s.inputText.trim() === trimmed);
  if (matchedSample) {
    return getSampleResponse(matchedSample.id, language);
  }

  // Handle image-only upload without Gemini API key (or fallback after transient Gemini failure)
  if (imageFile && !trimmed) {
    if (mode === 'label' && isTopicalProductContext({ text: trimmed, imageFile, history })) {
      return buildTopicalLabelResponse({ text: trimmed, imageFile, language });
    }

    if (mode === 'label') {
      return {
        mode: 'label',
        source: 'demo',
        title: isUrdu
          ? `Product Label Tasveer (${imageFile.name})`
          : `Product Label Attached (${imageFile.name})`,
        summary: isUrdu
          ? `Aapne "${imageFile.name}" upload ki hai. Live image reading ke liye Gemini zaroori hai—abhi ke liye label ka ahem text (ingredients ya usage note) paste karein taake exact tajziya ho sake.`
          : `Attached "${imageFile.name}". Live image reading requires Gemini—meanwhile, paste key lines from the label (ingredients, usage directions, or nutrition facts) for an instant local breakdown.`,
        prescriptionSchedule: [],
        labMarkers: [],
        labelAnalysis: {
          ingredientsSummary: [
            isUrdu
              ? `File "${imageFile.name}" mojood hai; ingredients ya warnings paste karne par tafseeli jaiza milega.`
              : `Image "${imageFile.name}" attached; paste key label lines to inspect exact ingredients and warnings.`,
          ],
          allergens: [
            isUrdu
              ? 'Label par mojood allergens ya skin sensitizers check karein'
              : 'Review the back label for common allergens or skin sensitizers',
          ],
          warnings: [
            {
              nutrient: isUrdu ? 'Label Verification' : 'Label Verification',
              level: 'Moderate',
              detail: isUrdu
                ? 'Istemal se pehle product par di gayi hidayat (usage / serving / external use) zaroor parhein.'
                : 'Check product directions carefully before use (serving size for foods, external-use rules for topicals).',
            },
          ],
          storageNotes: isUrdu
            ? 'Thandi aur khushk jagah par seedhi dhoop se door rakhein.'
            : 'Store in a cool, dry place away from direct sunlight as directed on the packaging.',
        },
        followUpAnswer: '',
        excessEffects: isUrdu
          ? [
              'Kisi bhi product ke muqarrar tareeqe se zyada istemal karne se side effects ya irritation ho sakti hai.',
              'Label par mojood warning ya allergen hidayat nazarandaz karne se hassasiyat ka khatra barh sakta hai.',
            ]
          : [
              'Using more than the recommended amount of any product can increase irritation or unwanted side effects.',
              'Overlooking allergen or usage warnings on the back panel raises the risk of adverse reactions.',
            ],
        questionsForDoctor: isUrdu
          ? [
              {
                question: 'Kya yeh product meri mojooda sehat ya hassasiyat ke liye munasib hai?',
                answer:
                  'Apne doctor ya pharmacist ko poori ingredient list dikha kar allergen ya interaction check karwana mehfooz rehta hai.',
              },
              {
                question: 'Is ke rozana istemal ki mehfooz miqdar kya hai?',
                answer:
                  'Packaging par likhi daily guideline ke andar rehna aur kisi nayi reaction par istemal rok dena behtar hai.',
              },
            ]
          : [
              {
                question: 'Is this product safe given my allergies or sensitivities?',
                answer:
                  'Sharing the ingredient panel with a doctor or pharmacist helps confirm there are no hidden allergens or interactions.',
              },
              {
                question: 'How often is it safe to use this product?',
                answer:
                  'Follow the labeled usage directions and stop immediately if you notice any rash, discomfort, or reaction.',
              },
            ],
        disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
      };
    }

    return {
      mode,
      source: 'demo',
      title: isUrdu ? 'Tasveer Masool Hui (Demo Mode)' : 'Image Attached (Demo Mode)',
      summary: isUrdu
        ? `Aapne "${imageFile.name}" upload ki hai. Live image OCR/vision analysis ke liye .env file mein VITE_GEMINI_API_KEY shamil karein—ya abhi fori tajziye ke liye text paste karein ya neeche diye gaye sample cards try karein.`
        : `Attached "${imageFile.name}". To run live vision OCR directly on uploaded photos, add your VITE_GEMINI_API_KEY in .env—or paste the text from your document below for instant local parsing.`,
      prescriptionSchedule: [],
      labMarkers: [],
      labelAnalysis: null,
      followUpAnswer: isUrdu
        ? 'Tip: Aap tasveer ka text likh kar bhej sakte hain (maslan "Tab Paracetamol 500mg BD PC") toh main foran schedule bana doonga.'
        : 'Tip: You can type or paste key lines from the photo (for example, medicine names with OD/BD/TID or lab values) and I will structure them immediately.',
      excessEffects: isUrdu
        ? [
            'Baghair tasdeeq ke zyada miqdar mein dawaiyan lene se maiday, jigar ya gurdon par izafi bojh par sakta hai.',
            'Food labels mein chhupi sugar aur namak ka musalsal zyada istemal blood pressure aur wazan barha sakta hai.',
          ]
        : [
            'Taking unverified or extra medication doses can strain your stomach, liver, or kidneys.',
            'Regularly overlooking hidden sodium or added sugars on labels can elevate blood pressure and blood sugar over time.',
          ],
      questionsForDoctor: isUrdu
        ? [
            {
              question: 'Kya har dawai ka naam aur khane se pehle/baad ka waqt confirm karna zaroori hai?',
              answer:
                'Haan, kuch dawaiyan khali pait behtar asar karti hain jabke kuch khane ke baad maiday ko mehfooz rakhti hain.',
            },
            {
              question: 'Course kitne din tak jari rakhna hota hai?',
              answer:
                'Antibiotics aksar poore din mukammal karne hote hain jabke dard/bukhar ki dawaiyan alamat kam hone par band ki ja sakti hain.',
            },
            {
              question: 'Agar koi side effect mehsoos ho toh kya karein?',
              answer:
                'Halki susti ya pait kharab ho toh pharmacist se mashwara karein, aur rash ya saans ki takleef par foran clinic jayein.',
            },
          ]
        : [
            {
              question: 'Should I confirm exact strength and mealtime timing for each item?',
              answer:
                'Yes—some medicines absorb best on an empty stomach while others need food to prevent stomach irritation.',
            },
            {
              question: 'How long should this plan be followed before a review?',
              answer:
                'Antibiotics usually require finishing the full course, whereas symptom-relief items are often paused once you recover.',
            },
            {
              question: 'What warning signs mean I should contact the clinic sooner?',
              answer:
                'Seek prompt care for allergic rashes, swelling, persistent vomiting, or worsening symptoms after 48–72 hours.',
            },
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  // Handle "Explain in Roman Urdu" quick chip or explicit Roman Urdu follow-up
  if (/explain in roman urdu/i.test(trimmed) && history.length > 0) {
    const firstUserMsg = history.find((m) => m.role === 'user' && m.text?.trim());
    if (firstUserMsg) {
      return buildFollowUpOrCustomLocalResponse({
        text: firstUserMsg.text,
        imageFile: null,
        mode,
        language: 'ur-roman',
        history: [],
      });
    }
  }

  // Detect follow-up question or quick chip in an existing conversation
  const isQuestion =
    history.length > 0 &&
    (/\?$/.test(trimmed) ||
      /^(what|why|how|can|should|is|are|when|kya|kab|kaise|kyun|kitna|kitni|explain|any|foods)/i.test(
        trimmed
      ));

  if (isQuestion) {
    const topicalContext =
      mode === 'label' && isTopicalProductContext({ text: trimmed, imageFile, history });
    const lastUserImage = [...history].reverse().find((m) => m.imageName)?.imageName;
    const productContextName = lastUserImage ? ` (${lastUserImage})` : '';

    let answer = isUrdu
      ? `Aapne poocha: "${trimmed}". Aam taur par dawaiyon mein AC ka matlab khane se 30 minute pehle aur PC ka matlab khane ke baad hota hai, jabke lab values ko hamesha aapki umar aur alamat ke sath dekha jata hai.`
      : `Regarding "${trimmed}": In general, AC means before meals (to aid absorption or protect the stomach), PC means after meals (to reduce stomach upset), and mild lab shifts are always interpreted alongside your symptoms and trend over time.`;

    if (topicalContext && /good|safe|worth|daily|use|recommend|ok|theek|sahi/i.test(trimmed)) {
      answer = isUrdu
        ? `Aapke uploaded skincare product${productContextName} ke liye: agar is mein ceramides, glycerin ya hyaluronic acid jaise soothing ajza hain toh yeh aam taur par skin barrier ke liye acha hota hai. Rozana 1–2 baar halki teh lagayein, aankhon se bachayein, aur sensitive jild par pehle 24 ghante ka patch test karein.`
        : `For your uploaded topical skincare product${productContextName}: formulas focused on barrier-supporting ingredients (like ceramides, glycerin, or panthenol) are generally gentle and helpful for dryness and barrier repair. Apply a thin layer 1–2 times daily for external use only, avoid the eye area, and patch-test first if your skin is sensitive or acne-prone.`;
    } else if (/miss a dose/i.test(trimmed)) {
      answer = isUrdu
        ? 'Agar koi dose miss ho jaye toh yaad aane par foran lein—lekin agar agli dose ka waqt qareeb ho toh pichli chhor dein aur kabhi bhi double dose na lein. Antibiotics (jaise Azithromycin) ka course waqt par poora karna ahem hota hai.'
        : 'If you miss a dose, take it as soon as you remember—unless it is almost time for your next scheduled dose, in which case skip the missed one. Never double up two doses at once, and ask your pharmacist if an antibiotic schedule needs adjusting.';
    } else if (/foods to avoid/i.test(trimmed)) {
      answer = isUrdu
        ? 'Dawaiyon ke sath bohat zyada mirch-masalay wala ya talay hue khane se parhez karein taake maiday mein jalan na ho. Cetirizine ke sath neend barhane wali cheezon (alcohol/sedatives) se bachein, aur Pantoprazole khali pait nashtay se pehle lein.'
        : 'With fever and stomach-sensitive medicines, avoid very spicy, greasy, or acidic foods that irritate the stomach, and avoid alcohol (especially with Paracetamol or Cetirizine). Take AC medicines like Pantoprazole on an empty stomach with plain water, and PC medicines after a light meal.';
    } else if (/high\/low values mean/i.test(trimmed)) {
      answer = isUrdu
        ? 'Low Hemoglobin aur HCT halka sa khoon ya iron ki kami (mild anemia) ki taraf ishara kar sakte hain, jabke thoda barha hua WBC aur Neutrophils aksar is baat ki nishani hota hai ke jism kisi haliya infection ya sujan se lar raha hai.'
        : 'Mildly low Hemoglobin and Hematocrit can point toward mild anemia or hydration shifts, while mildly elevated WBC and Neutrophils commonly show your immune system is actively responding to a recent infection or inflammation. Normal platelets and MCV are reassuring signs.';
    } else if (/questions for my doctor/i.test(trimmed)) {
      answer = isUrdu
        ? 'Apne doctor se poochein: (1) Kya kam Hemoglobin ke liye Iron/Ferritin test zaroori hai? (2) Kya barha hua WBC kisi infection ki wajah se hai? (3) Repeat test kab karwana hoga?'
        : 'Top questions to focus on with your clinician: (1) Do these mildly out-of-range values match my current symptoms? (2) Should we check follow-up markers like Iron/Ferritin or repeat the test? (3) Are any diet or medication adjustments needed in the meantime?';
    } else if (/safe for daily use/i.test(trimmed)) {
      answer = topicalContext
        ? isUrdu
          ? `Aam taur par gentle barrier creams/lotions${productContextName} rozana 1–2 baar bahari istemal ke liye safe hoti hain—lekin agar is mein retinol ya tez acids hon toh hafte mein 2–3 baar se shuru karein aur din mein sunscreen lagayein.`
          : `Gentle barrier moisturizers/cleansers${productContextName} are typically safe for daily external use once or twice a day. If the formula contains retinoids or exfoliating acids, start 2–3 nights a week and pair with daytime sunscreen.`
        : isUrdu
        ? 'Is product mein added sugar (16g) aur sodium (310mg) ki miqdar kafi zyada hai, is liye rozana ke bajaye kabhi kabhar choti serving mein lena behtar rahega—khaas taur par agar aapko diabetes ya high BP ho.'
        : 'Because of its elevated added sugar and sodium per serving, this product is best enjoyed occasionally rather than as an everyday staple—especially if you manage blood sugar, blood pressure, or heart health.';
    } else if (/hidden allergens/i.test(trimmed)) {
      answer = topicalContext
        ? isUrdu
          ? 'Skincare labels par "Parfum/Fragrance", essential oils (lavender, tea tree, citrus), lanolin, parabens aur drying alcohols (Alcohol Denat) check karein—yeh sensitive jild mein irritation kar sakte hain.'
          : 'On skincare labels, watch for Fragrance/Parfum, essential oils (tea tree, lavender, citrus limonene/linalool), lanolin, certain preservatives, and Alcohol Denat—common triggers for sensitive skin.'
        : isUrdu
        ? 'Label ke mutabiq is mein Milk, Soy (Soy Lecithin) aur Peanuts shamil hain, jabke shared facility ki wajah se Tree Nuts aur Wheat ke traces bhi ho sakte hain. Agar aapko shadeed allergy hai toh is se parhez karein.'
        : 'Check carefully for Milk/Dairy, Soy (often listed as soy lecithin), Peanuts, and advisory statements like "Processed in a facility that handles Tree Nuts and Wheat" which matter for severe allergies.';
    }

    return {
      mode,
      source: 'demo',
      title: isUrdu ? 'Aapke Sawal ka Jawab' : 'Follow-Up Guidance',
      summary: isUrdu
        ? 'Aapke pichle record aur sawal ke mutabiq aam maloomat neeche di gayi hai.'
        : 'Here is plain-language guidance based on your question and current conversation context.',
      prescriptionSchedule: [],
      labMarkers: [],
      labelAnalysis: null,
      followUpAnswer: answer,
      excessEffects: isUrdu
        ? [
            'Kisi bhi dawai ki double dose lene ya had se zyada istemal karne se side effects aur organ strain ka khatra barh jata hai.',
            'Abnormal lab markers ya high sugar/sodium products ko lambe arse tak ignore karne se blood pressure ya metabolic masail barh sakte hain.',
          ]
        : [
            'Doubling doses or exceeding recommended medicine limits increases the risk of stomach, liver, or kidney side effects.',
            'Leaving out-of-range lab values or excess sugar/sodium habits unchecked can gradually strain heart and metabolic health.',
          ],
      questionsForDoctor: isUrdu
        ? [
            {
              question: 'Kya meri mojooda alamat ke hisaab se is schedule mein koi tabdeeli zaroori hai?',
              answer:
                'Aam taur par schedule sirf tab badla jata hai jab koi side effect aaye ya alamat mukammal tor par badal jayein.',
            },
            {
              question: 'Kya koi aisi khurak ya dawai hai jis se parhez karna chahiye?',
              answer:
                'Alcohol, zyada mirch-masalay wala khana aur bina mashware ke extra painkillers se parhez karna mehfooz rehta hai.',
            },
            {
              question: 'Agla follow-up kab rakhna chahiye?',
              answer:
                'Agar tabiyat 2–3 din mein behtar na ho ya koi nayi alamat zahir ho toh foran rabta karna behtar hai.',
            },
          ]
        : [
            {
              question: 'Given my specific symptoms, does this change what I should do next?',
              answer:
                'Your clinician adjusts plans based on symptom progression, so share any changes at your next check-in.',
            },
            {
              question: 'Are there foods, drinks, or other medicines I should space apart?',
              answer:
                'Spacing stomach-protecting medicines before meals and avoiding duplicate over-the-counter pain relievers keeps treatment safe.',
            },
            {
              question: 'What warning signs mean I should seek care sooner?',
              answer:
                'High persistent fever, allergic skin rash, breathing trouble, or severe dizziness warrant prompt medical attention.',
            },
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  // Mode-specific smart local parser for custom pasted text
  if (mode === 'prescription') {
    const lines = trimmed
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l && !/^rx\b/i.test(l));
    const schedule = (lines.length ? lines : [trimmed]).map((l) => parsePrescriptionLine(l, isUrdu));

    return {
      mode: 'prescription',
      source: 'demo',
      title: isUrdu ? 'Parsed Prescription Schedule' : 'Parsed Prescription Schedule',
      summary: isUrdu
        ? `Aapke paste kiye gaye nuskhe se ${schedule.length} item(s) ka rozana schedule aur food rules tarteeb diye gaye hain.`
        : `Decoded ${schedule.length} medication line(s) into a Morning / Afternoon / Evening / Night schedule based on standard shorthand.`,
      prescriptionSchedule: schedule,
      labMarkers: [],
      labelAnalysis: null,
      followUpAnswer: '',
      excessEffects: isUrdu
        ? [
            'Muqarrar miqdar se zyada goliyan lene se maiday mein jalan, chakkar ya jigar/gurdon par izafi dabao par sakta hai.',
            'Antibiotic ya regular dawai ko waqt se pehle band karne ya double dose lene se asar kam ya side effects zyada ho sakte hain.',
          ]
        : [
            'Taking more than the prescribed daily doses can cause stomach irritation, drowsiness, or strain on the liver and kidneys.',
            'Doubling missed doses or taking duplicate medicines with the same active ingredient raises overdose risk.',
          ],
      questionsForDoctor: isUrdu
        ? [
            {
              question: 'Kya in dawaiyon ko ek sath liya ja sakta hai ya waqfa rakhna zaroori hai?',
              answer:
                'Aksar AC (khane se pehle) dawaiyan nashtay se 30 minute pehle aur PC dawaiyan khane ke baad alag li jati hain.',
            },
            {
              question: 'Agar koi khurak miss ho jaye toh kya karna chahiye?',
              answer:
                'Yaad aane par ek dose lein, lekin agar agli dose ka waqt qareeb ho toh chhor dein—kabhi double dose na lein.',
            },
            {
              question: 'Har dawai ka course kitne din tak poora karna hai?',
              answer:
                'Antibiotics ka poora course mukammal karein, jabke fever/pain medicines aksar alamat theek hone par band ki ja sakti hain.',
            },
          ]
        : [
            {
              question: 'Can these medicines be taken together, or should any be spaced apart?',
              answer:
                'Before-meal (AC) medicines are typically taken 30 minutes prior to eating, while after-meal (PC) medicines follow food.',
            },
            {
              question: 'What should I do if I miss a scheduled dose?',
              answer:
                'Take it when remembered unless your next dose is near; skip the missed one and never take two doses together.',
            },
            {
              question: 'Which medicines should be completed fully vs. stopped once symptoms resolve?',
              answer:
                'Complete prescribed antibiotic courses in full, while symptom-relief tablets are generally stopped once you recover.',
            },
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  if (mode === 'lab') {
    const markers = parseCustomLabReport(trimmed, isUrdu);
    return {
      mode: 'lab',
      source: 'demo',
      title: isUrdu ? 'Lab Report Tajziya' : 'Lab Report Breakdown',
      summary: markers.length
        ? isUrdu
          ? `${markers.length} lab marker(s) ko aam adult reference ranges ke mutabiq Low / Normal / High flag kiya gaya hai.`
          : `Evaluated ${markers.length} recognized lab marker(s) against general adult reference ranges.`
        : isUrdu
        ? 'Diye gaye text mein standard lab numbers wazeh nahi mile. Behtar natijay ke liye "Hemoglobin 11.2" jaisa format paste karein ya Gemini API key connect karein.'
        : 'No standard numeric lab markers matched locally. Try pasting lines like "Hemoglobin: 11.2 g/dL" or connect a Gemini API key for full report parsing.',
      prescriptionSchedule: [],
      labMarkers: markers,
      labelAnalysis: null,
      followUpAnswer: markers.length
        ? ''
        : isUrdu
        ? 'Sample format: Hemoglobin 11.1, WBC 12.4, Platelets 245, HbA1c 6.1'
        : 'Example format: Hemoglobin 11.1 g/dL, WBC 12.4, Platelets 245, HbA1c 6.1%',
      excessEffects: isUrdu
        ? [
            'High ya low lab markers ko lambe arse tak baghair follow-up chhorne se thakan, blood sugar ya heart/kidney strain barh sakta hai.',
            'Sirf ek report dekh kar khud se high-dose supplements ya dawai shuru karne se naye side effects ho sakte hain.',
          ]
        : [
            'Leaving persistently high or low lab values unaddressed can allow fatigue, metabolic shifts, or organ strain to progress silently.',
            'Self-treating an abnormal result with high-dose supplements without medical review can mask symptoms or cause toxicity.',
          ],
      questionsForDoctor: isUrdu
        ? [
            {
              question: 'Mere lab ki apni reference range ke mutabiq kaunse numbers ahem hain?',
              answer:
                'Har lab ki machine aur umar ke hisaab se range thori mukhtalif hoti hai, is liye doctor aapki report ke printed ranges se mawazna karte hain.',
            },
            {
              question: 'Kya in nataij ko meri mojooda alamat ya pichli reports se mila kar dekha ja sakta hai?',
              answer:
                'Haan, ek single test se zyada zaroori yeh hota hai ke waqt ke sath values upar ja rahi hain ya behtar ho rahi hain.',
            },
            {
              question: 'Kya koi mazeed confirmatory test karwana hoga?',
              answer:
                'Mamooli farq par aksar kuch hafton baad sirf repeat test ya ek targeted check (jaise Iron ya HbA1c) kafi hota hai.',
            },
          ]
        : [
            {
              question: 'How do these numbers compare with my lab’s exact reference range and previous results?',
              answer:
                'Each laboratory calibrates slightly different limits, and your multi-month trend often matters more than one isolated reading.',
            },
            {
              question: 'Do any out-of-range values explain how I have been feeling recently?',
              answer:
                'Mildly low oxygen-carrying or elevated immune markers often align with fatigue or recent infections.',
            },
            {
              question: 'Should we repeat any test or order a follow-up panel?',
              answer:
                'Mild borderline changes are commonly rechecked in a few weeks or paired with a focused follow-up test.',
            },
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  // Product Label mode (detect topical/skincare vs food/nutrition)
  if (isTopicalProductContext({ text: trimmed, imageFile, history })) {
    return buildTopicalLabelResponse({ text: trimmed, imageFile, language });
  }

  const labelAnalysis = parseCustomLabel(trimmed, isUrdu);
  return {
    mode: 'label',
    source: 'demo',
    title: isUrdu ? 'Product Label Tajziya' : 'Product Label Breakdown',
    summary: isUrdu
      ? 'Product label ke ajza, mumkinah allergens, sugar/sodium warnings aur storage hidayat ka khulasa neeche diya gaya hai.'
      : 'Reviewed your pasted label for key ingredients, common allergens, sugar/sodium levels, and storage instructions.',
    prescriptionSchedule: [],
    labMarkers: [],
    labelAnalysis,
    followUpAnswer: '',
    excessEffects: isUrdu
      ? [
          'Zyada sugar aur refined fats ka rozana istemal wazan barhne, susti aur blood sugar ke masail ka bais ban sakta hai.',
          'Izafi sodium (namak) blood pressure barha kar dil aur gurdon par bojh daal sakta hai.',
          'Mojood allergens se hassasiyat wale afraad mein choti miqdar bhi allergic reaction kar sakti hai.',
        ]
      : [
          'Regular excess intake of added sugars and saturated fats can contribute to weight gain, energy crashes, and elevated blood sugar.',
          'High sodium intake over time can raise blood pressure and place extra strain on the heart and kidneys.',
          'Even small amounts of listed allergens can trigger reactions in sensitive individuals.',
        ],
    questionsForDoctor: isUrdu
      ? [
          {
            question: 'Kya meri sehat (sugar, BP ya allergy) ke hisaab se yeh product munasib hai?',
            answer:
              'High sugar ya high sodium wali cheezein rozana ke bajaye sirf kabhi kabhar thori miqdar mein lena mehfooz rehta hai.',
          },
          {
            question: 'Is product ki din bhar mein kitni serving safe rahegi?',
            answer:
              'Ek single labeled serving ke andar rehna aur baqi din sada, kam namak aur kam cheeni wali ghiza lena behtar hai.',
          },
          {
            question: 'Is ke bajaye koi kam sugar ya kam namak wala mutabadil kya ho sakta hai?',
            answer:
              'Taza phal, unsweetened nuts, ya ghar ki bani sada snacks behtar fiber aur kam sodium deti hain.',
          },
        ]
      : [
          {
            question: 'Does this product fit safely with my blood sugar, blood pressure, or allergy profile?',
            answer:
              'Products flagged for high sugar, sodium, or allergens are best kept occasional and avoided if you react to any listed ingredient.',
          },
          {
            question: 'What portion size makes sense if I include it occasionally?',
            answer:
              'Sticking to one labeled serving and balancing the rest of your day with low-salt, low-sugar whole foods keeps intake in check.',
          },
          {
            question: 'What lower-sugar or lower-sodium alternatives would you suggest?',
            answer:
              'Whole fruit, unsalted nuts, or minimally processed snacks deliver nutrients without heavy added sweeteners or sodium.',
          },
        ],
    disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
  };
}

function normalizeQuestions(rawQuestions) {
  if (!Array.isArray(rawQuestions)) return [];
  return rawQuestions
    .map((item) => {
      if (typeof item === 'string') {
        const q = item.trim();
        return q ? { question: q, answer: '' } : null;
      }
      if (item && typeof item === 'object') {
        const question = String(item.question || item.q || '').trim();
        const answer = String(item.answer || item.a || '').trim();
        return question ? { question, answer } : null;
      }
      return null;
    })
    .filter(Boolean);
}

function buildValidGeminiHistory(history = []) {
  const mapped = [];
  for (const msg of history.slice(-6)) {
    if (msg.isLoading) continue;
    const role = msg.role === 'user' ? 'user' : 'model';
    const contentText =
      msg.role === 'user'
        ? msg.text?.trim() || (msg.imageName ? `[Uploaded product/document image: ${msg.imageName}]` : '')
        : msg.followUpText?.trim()
        ? msg.followUpText.trim()
        : msg.structured
        ? JSON.stringify({
            title: msg.structured.title,
            summary: msg.structured.summary,
            prescriptionSchedule: msg.structured.prescriptionSchedule,
            labMarkers: msg.structured.labMarkers,
            labelAnalysis: msg.structured.labelAnalysis,
            excessEffects: msg.structured.excessEffects,
            followUpAnswer: msg.structured.followUpAnswer,
          })
        : msg.text?.trim() || '';

    if (!contentText) continue;
    if (mapped.length === 0 && role !== 'user') continue;
    if (mapped.length > 0 && mapped[mapped.length - 1].role === role) continue;

    mapped.push({
      role,
      parts: [{ text: contentText }],
    });
  }

  // Ensure the history ends on a 'model' turn so the next appended turn is 'user'
  if (mapped.length > 0 && mapped[mapped.length - 1].role === 'user') {
    mapped.pop();
  }
  return mapped;
}

function parseGeminiJson(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Gemini returned non-JSON output.');
  }
}

const RETRYABLE_HTTP_STATUSES = new Set([429, 503]);

async function fetchGeminiWithRetry(endpoint, requestBody, maxRetries = 2) {
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (response.ok) {
      return response.json();
    }

    const errBody = await response.json().catch(() => null);
    const apiMessage =
      errBody?.error?.message || response.statusText || 'Unknown Gemini API error';
    lastError = new Error(`HTTP ${response.status} — ${apiMessage}`);

    if (RETRYABLE_HTTP_STATUSES.has(response.status) && attempt < maxRetries) {
      const backoffMs = 900 * (attempt + 1);
      console.warn(
        `Gemini API transient HTTP ${response.status}; retrying in ${backoffMs}ms (attempt ${
          attempt + 1
        }/${maxRetries})...`
      );
      await delay(backoffMs);
      continue;
    }

    console.error(`Gemini API HTTP ${response.status}: ${apiMessage}`, errBody);
    throw lastError;
  }

  throw lastError || new Error('Gemini API request failed.');
}

export async function analyzeMedicalInput({ text, imageFile, mode, language, history = [] }) {
  if (!GEMINI_API_KEY) {
    await delay(650);
    return buildFollowUpOrCustomLocalResponse({ text, imageFile, mode, language, history });
  }

  try {
    const parts = [];
    const promptText = text?.trim()
      ? text.trim()
      : 'Please analyze the attached medical or product image carefully and return the structured JSON response.';
    parts.push({ text: promptText });

    if (imageFile) {
      const { base64Data, mimeType } = await fileToBase64(imageFile);
      if (!base64Data) {
        throw new Error('Image conversion produced empty base64 data.');
      }
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64Data,
        },
      });
    }

    const recentHistory = buildValidGeminiHistory(history);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      GEMINI_MODEL
    )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

    const payload = await fetchGeminiWithRetry(endpoint, {
      system_instruction: {
        parts: [{ text: buildSystemPrompt(mode, language) }],
      },
      contents: [...recentHistory, { role: 'user', parts }],
      generation_config: {
        temperature: 0.25,
        response_mime_type: 'application/json',
      },
    });
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      const blockReason =
        payload?.promptFeedback?.blockReason ||
        payload?.candidates?.[0]?.finishReason ||
        'Empty response from Gemini';
      throw new Error(`Gemini returned no text (${blockReason})`);
    }

    const parsed = parseGeminiJson(rawText);

    return {
      mode: parsed.mode || mode,
      source: 'gemini',
      title: parsed.title || 'MedClear AI Analysis',
      summary: parsed.summary || '',
      prescriptionSchedule: Array.isArray(parsed.prescriptionSchedule)
        ? parsed.prescriptionSchedule
        : [],
      labMarkers: Array.isArray(parsed.labMarkers) ? parsed.labMarkers : [],
      labelAnalysis: parsed.labelAnalysis || null,
      followUpAnswer: parsed.followUpAnswer || '',
      excessEffects: Array.isArray(parsed.excessEffects)
        ? parsed.excessEffects.map((item) => String(item || '').trim()).filter(Boolean)
        : [],
      questionsForDoctor: normalizeQuestions(parsed.questionsForDoctor),
      disclaimer: parsed.disclaimer || DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  } catch (error) {
    const detailedMessage = error?.message || String(error);
    console.error('Gemini API request failed:', detailedMessage, error);
    const fallback = buildFollowUpOrCustomLocalResponse({ text, imageFile, mode, language, history });
    return {
      ...fallback,
      fallbackNotice: `Gemini API failed (${detailedMessage}). Showing local fallback below.`,
    };
  }
}

function buildFollowUpSystemPrompt(mode, language) {
  const isUrdu = language === 'ur-roman';
  const modeLabel =
    mode === 'lab'
      ? 'Lab Report Reader'
      : mode === 'label'
      ? 'Product Label Reader'
      : 'Prescription Reader';

  return `You are MedClear AI (${modeLabel}), a calm, empathetic, plain-language health literacy assistant.
You are continuing a conversation about a medical document, lab report, or product label already decoded earlier in this chat history.

INSTRUCTIONS:
- Answer the user's follow-up question directly in natural, conversational ${
    isUrdu
      ? 'Roman Urdu (everyday Urdu written in English letters, keeping medicine/test names accurate)'
      : 'plain English'
  }.
- Refer directly to the specific medicines, lab markers, values, or ingredients from the prior conversation when relevant.
- Do NOT return JSON, code fences, or raw schema objects—respond with clean, readable paragraphs or short bullet points.
- Keep it practical, reassuring, and educational (not a medical diagnosis). Remind the user to confirm any medication changes with their doctor or pharmacist.`;
}

function buildLocalFollowUpText({ question, mode, language, history, contextImageFile }) {
  const res = buildFollowUpOrCustomLocalResponse({
    text: question,
    imageFile: contextImageFile || null,
    mode,
    language,
    history,
  });

  if (res.followUpAnswer) {
    return res.followUpAnswer;
  }

  const lines = [res.summary];
  if (res.prescriptionSchedule?.length) {
    lines.push(
      res.prescriptionSchedule
        .map(
          (r) =>
            `• ${r.medicine} (${r.shorthand}): Subah ${r.morning}, Dopahar ${r.afternoon}, Shaam ${r.evening}, Raat ${r.night} — ${r.foodRule}`
        )
        .join('\n')
    );
  }
  if (res.labMarkers?.length) {
    lines.push(
      res.labMarkers.map((m) => `• ${m.marker}: ${m.value} [${m.status}] — ${m.explanation}`).join('\n')
    );
  }
  if (res.labelAnalysis?.warnings?.length) {
    lines.push(res.labelAnalysis.warnings.map((w) => `• ${w.nutrient} (${w.level}): ${w.detail}`).join('\n'));
  }
  return lines.filter(Boolean).join('\n\n');
}

export async function sendChatFollowUp({
  question,
  mode,
  language,
  history = [],
  contextImageFile = null,
}) {
  const trimmed = (question || '').trim();
  if (!trimmed) {
    throw new Error('Follow-up question cannot be empty.');
  }

  if (!GEMINI_API_KEY) {
    await delay(500);
    return {
      mode,
      source: 'demo',
      text: buildLocalFollowUpText({
        question: trimmed,
        mode,
        language,
        history,
        contextImageFile,
      }),
    };
  }

  const recentHistory = buildValidGeminiHistory(history);
  const priorTurnUsedFallback = history.some(
    (m) => m.role === 'assistant' && m.structured?.fallbackNotice
  );

  const userParts = [{ text: trimmed }];
  // If the original image turn fell back due to a transient API error, re-attach the uploaded
  // image so Gemini can inspect the actual product/document to answer follow-ups like "is this good?"
  if (contextImageFile && priorTurnUsedFallback) {
    const { base64Data, mimeType } = await fileToBase64(contextImageFile);
    if (base64Data) {
      userParts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64Data,
        },
      });
    }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const payload = await fetchGeminiWithRetry(endpoint, {
    system_instruction: {
      parts: [{ text: buildFollowUpSystemPrompt(mode, language) }],
    },
    contents: [...recentHistory, { role: 'user', parts: userParts }],
    generation_config: {
      temperature: 0.4,
    },
  });
  const replyText = payload?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!replyText) {
    const blockReason =
      payload?.promptFeedback?.blockReason ||
      payload?.candidates?.[0]?.finishReason ||
      'Empty response from Gemini';
    throw new Error(`Gemini returned no text (${blockReason})`);
  }

  return {
    mode,
    source: 'gemini',
    text: replyText,
  };
}

function buildLocalGeneralDoctorReply({ question, imageFile, language, history }) {
  const isUrdu = language === 'ur-roman';
  const q = (question || '').trim();
  const lower = q.toLowerCase();

  if (imageFile && !q) {
    return isUrdu
      ? `Aapne "${imageFile.name}" share ki hai. Live tasveer par General Doctor mashware ke liye .env mein VITE_GEMINI_API_KEY add karein, ya neeche apni alamat likh kar bhejein.\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
      : `Attached "${imageFile.name}". Add VITE_GEMINI_API_KEY in .env for live image inspection, or describe your symptoms below for general physician guidance.\n\nNote: This is general health information and not a formal medical diagnosis.`;
  }

  if (/fever|bukhar|body ache|dard/.test(lower)) {
    return isUrdu
      ? `Mumkinah Aam Wajoohaat:\n• Halka viral infection (jaise nazla, flu ya mausami bukhar)\n• Jism mein pani ki kami (dehydration) ya zyada thakawat\n• Gale ya sinus ki mamooli sujan\n\nMehfooz Gharailu Hifazat:\n• Pani, yakhni ya ORS ke zariye jism mein pani ki kami poori rakhein.\n• Poora aaram karein aur halka, saaf khana khayein.\n• Garam patti ki bajaye neem-garam/saada pani se mathe par patti karein aur halka libas pehnein.\n\nKab Foran Doctor Ko Dikhayein (Red Flags):\n• Bukhar 102°F (38.9°C) se upar jaye ya 3 din se zyada rahe\n• Saans lene mein dushwari, seene mein dard, gardan mein akrao, ya shadeed behoshi/chakkar aayein\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
      : `Possible Common Causes:\n• Common viral infections (seasonal flu, upper respiratory virus)\n• Mild dehydration, poor sleep, or physical exhaustion\n• Early throat, sinus, or ear inflammation\n\nPractical Safe Home-Care Tips:\n• Sip water, clear broths, or oral rehydration fluids regularly to stay hydrated.\n• Prioritize rest and wear light, breathable clothing.\n• Use a lukewarm damp cloth on your forehead if uncomfortable, and avoid heavy exertion.\n\nWhen to Seek Urgent Medical Care (Red Flags):\n• Fever climbs above 102°F (38.9°C) or lasts longer than 3 days\n• Shortness of breath, chest pain, stiff neck, severe confusion, or persistent vomiting\n\nNote: This is general health information and not a formal medical diagnosis.`;
  }

  if (/acidity|heartburn|acid|gas|stomach|maida|jalan/.test(lower)) {
    return isUrdu
      ? `Mumkinah Aam Wajoohaat:\n• Masalay-dar, talay hue khane ya caffeine (chai/coffee) ka zyada istemal\n• Khane ke foran baad let jana ya dair raat bhari khana khana\n• Pait par dabao ya stress ki wajah se tezabiyat barhna\n\nMehfooz Gharailu Hifazat:\n• Ek sath bhari khane ke bajaye chote aur halke hisson mein khayein.\n• Khane ke baad kam az kam 2–3 ghante tak seedhe na letein.\n• Chhaach, saaf pani, kela ya oats jaisi halka cheezein madadgar hoti hain; mirch aur soda se parhez karein.\n\nKab Foran Doctor Ko Dikhayein (Red Flags):\n• Seene mein dard jo baazu, jabray ya peeth ki taraf phailay, ya saans phoolay\n• Nigalne mein rukawat, khoon ki ulti, ya kala (black) stool aana\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
      : `Possible Common Causes:\n• Spicy, fried, acidic foods, or excess caffeine/carbonated drinks\n• Lying down too soon after eating or large late-night meals\n• Temporary acid reflux (GERD) or stress-related stomach sensitivity\n\nPractical Safe Home-Care Tips:\n• Eat smaller, lighter meals and stay upright for 2–3 hours after eating.\n• Elevate your head slightly while sleeping if nighttime reflux bothers you.\n• Sip plain water and limit triggers like fried foods, citrus, mint, and coffee.\n\nWhen to Seek Urgent Medical Care (Red Flags):\n• Chest pain or pressure spreading to your arm, jaw, or back, or shortness of breath\n• Difficulty swallowing, persistent vomiting, black stools, or unexplained weight loss\n\nNote: This is general health information and not a formal medical diagnosis.`;
  }

  if (/headache|screen|migraine|sar dard/.test(lower)) {
    return isUrdu
      ? `Mumkinah Aam Wajoohaat:\n• Musalsal screen dekhne se aankhon par dabao (digital eye strain)\n• Gardan aur kandhon ki thakawat (tension headache)\n• Pani ki kami, kam neend ya kamzor roshni mein kaam karna\n\nMehfooz Gharailu Hifazat:\n• 20-20-20 rule apnayein: har 20 minute baad 20 second ke liye 20 feet door dekhein.\n• Screen ki brightness kam karein aur pani ka ek bada glass piyein.\n• Aankhein band kar ke 10–15 minute pur-sukoon jagah par aaram karein.\n\nKab Foran Doctor Ko Dikhayein (Red Flags):\n• Achanak behad shadeed sar dard ("thunderclap"), dhundla dikhai dena ya bolne mein mushkil\n• Sar dard ke sath tez bukhar, gardan ki sakhti, ya chot lagne ke baad dard shuru hona\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
      : `Possible Common Causes:\n• Digital eye strain from prolonged screen focus and reduced blinking\n• Tension in neck and shoulder muscles from desk posture\n• Mild dehydration, skipped meals, or inadequate sleep\n\nPractical Safe Home-Care Tips:\n• Follow the 20-20-20 rule: every 20 minutes, look 20 feet away for 20 seconds.\n• Drink a full glass of water, dim harsh screen glare, and gently stretch your neck/shoulders.\n• Rest your eyes in a quiet, softly lit room for 15–20 minutes.\n\nWhen to Seek Urgent Medical Care (Red Flags):\n• Sudden, severe "worst-ever" headache, vision loss, weakness/numbness, or slurred speech\n• Headache accompanied by high fever, stiff neck, confusion, or following a head injury\n\nNote: This is general health information and not a formal medical diagnosis.`;
  }

  if (/cold|cough|nazla|zukam|flu|sore throat/.test(lower)) {
    return isUrdu
      ? `Mumkinah Aam Wajoohaat:\n• Mausami viral nazla/zukam (common cold)\n• Khushk hawa ya dhool/pollen se allergy\n• Gale mein halka viral infection\n\nMehfooz Gharailu Hifazat:\n• Neem-garam namak wale pani ke ghararay (salt-water gargles) gale ko aaram dete hain.\n• Garam pani/herbal tea aur shehad (adults aur 1 saal se bare bachon ke liye) khansi kam karte hain.\n• Bhaap (steam inhalation) aur poori neend naak kholne mein madadgar hain.\n\nKab Foran Doctor Ko Dikhayein (Red Flags):\n• Saans lene mein takleef, seene mein khichao ya tez seeti jaisi aawaz (wheezing)\n• Tez bukhar jo 3–4 din se zyada rahe ya alamat behtar hone ke bajaye bigarti jayein\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
      : `Possible Common Causes:\n• Mild upper-respiratory viral infection (common cold)\n• Seasonal allergies or dry indoor air irritation\n• Early throat irritation from post-nasal drip\n\nPractical Safe Home-Care Tips:\n• Gargle with warm salt water to soothe a scratchy throat.\n• Stay well hydrated with warm fluids, broths, or honey in warm tea (for adults and children over age 1).\n• Try gentle steam inhalation or a cool-mist humidifier and get extra rest.\n\nWhen to Seek Urgent Medical Care (Red Flags):\n• Shortness of breath, wheezing, chest pain, or trouble swallowing fluids\n• High fever lasting more than 3–4 days or symptoms that sharply worsen after initially improving\n\nNote: This is general health information and not a formal medical diagnosis.`;
  }

  if (history.length > 0) {
    return isUrdu
      ? `Aapke sawal "${q}" ke mutabiq:\n• Yeh alamat aksar halka viral stress, pani ki kami, neend ki kami ya ghiza ki tabdeeli se judi ho sakti hain.\n• Pani piyein, aaram karein aur alamat par nazar rakhein.\n• Agar bukhar tezi se barhe, saans phoolay, shadeed dard ho ya 2–3 din mein behtari na aaye toh foran doctor se checkup karwayein.\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
      : `Regarding "${q}":\n• Everyday symptoms like this often relate to mild viral triggers, hydration/sleep shifts, or routine strain, though persistent symptoms deserve a closer check.\n• Focus on steady hydration, rest, and avoiding obvious irritants while monitoring how you feel over the next 24–48 hours.\n• Seek prompt medical care if you develop high fever, breathing difficulty, chest pain, severe weakness, or worsening symptoms.\n\nNote: This is general health information and not a formal medical diagnosis.`;
  }

  return isUrdu
    ? `Mumkinah Aam Wajoohaat:\n• Aam mausami tabdeeli, halka infection, pani ki kami ya thakawat\n• Ghiza, neend ya stress se maiday aur sar par asar\n\nMehfooz Gharailu Hifazat:\n• Saaf pani aur halka poshak khana jari rakhein aur poora aaram karein.\n• Baghair doctor ke mashware ke nayi prescription dawaiyan ya antibiotics shuru na karein.\n\nKab Foran Doctor Ko Dikhayein (Red Flags):\n• Tez bukhar, saans ki takleef, seene mein dard, chakkar ya alamat ka 3 din se zyada rehna\n\nNote: Yeh sirf aam maloomat hai aur formal medical diagnosis nahi hai.`
    : `Possible Common Causes:\n• Everyday triggers such as mild viral illness, dehydration, fatigue, stress, or dietary irritation\n\nPractical Safe Home-Care Tips:\n• Stay hydrated, get adequate rest, and keep meals light and balanced while tracking your symptoms.\n• Avoid starting leftover prescription medicines or antibiotics without a clinician's guidance.\n\nWhen to Seek Urgent Medical Care (Red Flags):\n• High persistent fever, chest pain, shortness of breath, severe dizziness, or symptoms lasting beyond a few days\n\nNote: This is general health information and not a formal medical diagnosis.`;
}

export async function askGeneralDoctor({ question, imageFile, language, history = [] }) {
  const trimmed = (question || '').trim();
  if (!trimmed && !imageFile) {
    throw new Error('Please enter a health question or attach a photo.');
  }

  if (!GEMINI_API_KEY) {
    await delay(550);
    return {
      mode: 'doctor',
      source: 'demo',
      text: buildLocalGeneralDoctorReply({ question: trimmed, imageFile, language, history }),
    };
  }

  const parts = [];
  const promptText = trimmed
    ? trimmed
    : 'Please look at the attached health photo and share calm general physician information (possible common causes, safe home-care tips, red-flag warning signs, and a reminder note).';
  parts.push({ text: promptText });

  if (imageFile) {
    const { base64Data, mimeType } = await fileToBase64(imageFile);
    if (!base64Data) {
      throw new Error('Image conversion produced empty base64 data.');
    }
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: base64Data,
      },
    });
  }

  const recentHistory = buildValidGeminiHistory(history);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const payload = await fetchGeminiWithRetry(endpoint, {
    system_instruction: {
      parts: [{ text: buildGeneralDoctorPrompt(language) }],
    },
    contents: [...recentHistory, { role: 'user', parts }],
    generation_config: {
      temperature: 0.4,
    },
  });
  const replyText = payload?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!replyText) {
    const blockReason =
      payload?.promptFeedback?.blockReason ||
      payload?.candidates?.[0]?.finishReason ||
      'Empty response from Gemini';
    throw new Error(`Gemini returned no text (${blockReason})`);
  }

  return {
    mode: 'doctor',
    source: 'gemini',
    text: replyText,
  };
}
