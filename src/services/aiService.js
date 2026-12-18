import { buildSystemPrompt } from '../prompts/systemPrompt';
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
      questionsForDoctor: isUrdu
        ? [
            'Kya bukhar utarne par Paracetamol band kar sakte hain ya 5 din jari rakhni hai?',
            'Agar 3 din mein bukhar ya gale ka dard kam na ho toh kab dobara dikhana chahiye?',
            'Kya Azithromycin ke sath dahi ya probiotic lena behtar rahega?',
            'Kya in dawaiyon ke darmiyan kisi aur dawai se interaction toh nahi hai?',
          ]
        : [
            'If my fever settles early, should I stop Paracetamol and only take it as needed?',
            'When should I follow up if fever or throat pain lasts beyond 3 days?',
            'Should I finish the full 3-day Azithromycin course even if I feel better on day 2?',
            'Do any of these medicines interact with supplements or regular medications I already take?',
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
      questionsForDoctor: isUrdu
        ? [
            'Kya mere halka sa kam Hemoglobin ke liye Iron ya Ferritin test karwana zaroori hai?',
            'WBC aur Neutrophils barhne ki wajah kya koi haliya bukhar ya bacterial infection ho sakta hai?',
            'Kya mujhe diet ya iron supplement mein koi tabdeeli karni chahiye?',
            'Kitne hafton baad repeat CBC test karwana munasib hoga?',
          ]
        : [
            'Should we check Iron, Ferritin, or Vitamin B12 levels to clarify the mildly low Hemoglobin?',
            'Do the slightly elevated WBC and Neutrophils fit with my recent symptoms or an active infection?',
            'Do I need any dietary changes or supplements right now, or just monitoring?',
            'When would you recommend repeating the CBC to make sure counts return to baseline?',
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
    questionsForDoctor: isUrdu
      ? [
          'Kya mere blood sugar ya diabetes ke hisaab se rozana itni added sugar lena theek hai?',
          'High blood pressure ke sath din bhar mein total sodium ki limit kitni rakhni chahiye?',
          'Agar mujhe mild nut ya dairy sensitivity ho toh kya trace-facility warning se parhez zaroori hai?',
          'Is ke bajaye kaunsa low-sugar healthy snack behtar rahega?',
        ]
      : [
          'Does 16g of added sugar fit safely within my daily blood-sugar or weight goals?',
          'Given the 310mg sodium, how should I balance sodium in my other meals if I watch my blood pressure?',
          'If I have a food allergy, should I avoid products made in shared tree-nut/wheat facilities?',
          'What lower-sugar, higher-fiber snack alternatives would you recommend?',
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

  // Handle image-only upload without Gemini API key
  if (imageFile && !trimmed) {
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
      questionsForDoctor: isUrdu
        ? [
            'Kya aap har dawai ka naam aur khane se pehle/baad ka waqt saaf likh sakte hain?',
            'Yeh dawaiyan kitne din tak leni hain?',
            'Agar koi side effect mehsoos ho toh kya karna chahiye?',
          ]
        : [
            'Could you confirm the exact strength and mealtime timing for each item on this document?',
            'How long should this plan be followed before a review?',
            'Are there any warning signs that mean I should contact the clinic sooner?',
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
    let answer = isUrdu
      ? `Aapne poocha: "${trimmed}". Aam taur par dawaiyon mein AC ka matlab khane se 30 minute pehle aur PC ka matlab khane ke baad hota hai, jabke lab values ko hamesha aapki umar aur alamat ke sath dekha jata hai.`
      : `Regarding "${trimmed}": In general, AC means before meals (to aid absorption or protect the stomach), PC means after meals (to reduce stomach upset), and mild lab shifts are always interpreted alongside your symptoms and trend over time.`;

    if (/miss a dose/i.test(trimmed)) {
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
      answer = isUrdu
        ? 'Is product mein added sugar (16g) aur sodium (310mg) ki miqdar kafi zyada hai, is liye rozana ke bajaye kabhi kabhar choti serving mein lena behtar rahega—khaas taur par agar aapko diabetes ya high BP ho.'
        : 'Because of its elevated added sugar and sodium per serving, this product is best enjoyed occasionally rather than as an everyday staple—especially if you manage blood sugar, blood pressure, or heart health.';
    } else if (/hidden allergens/i.test(trimmed)) {
      answer = isUrdu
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
      questionsForDoctor: isUrdu
        ? [
            'Kya meri mojooda alamat ke hisaab se is schedule ya report mein koi tabdeeli zaroori hai?',
            'Kya koi aisi khurak ya dawai hai jis se parhez karna chahiye?',
            'Agla follow-up kab rakhna chahiye?',
          ]
        : [
            'Given my specific symptoms, does this change what I should do next?',
            'Are there foods, drinks, or other medicines I should space apart?',
            'What warning signs mean I should seek care sooner than my scheduled follow-up?',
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
      questionsForDoctor: isUrdu
        ? [
            'Kya in dawaiyon ko ek sath liya ja sakta hai ya waqfa rakhna zaroori hai?',
            'Agar koi khurak miss ho jaye toh kya karna chahiye?',
            'Har dawai ka course kitne din tak poora karna hai?',
          ]
        : [
            'Can these medicines be taken together, or should any be spaced apart?',
            'What should I do if I miss a scheduled dose?',
            'Which medicines should be completed fully vs. stopped once symptoms resolve?',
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
      questionsForDoctor: isUrdu
        ? [
            'Mere lab ki apni reference range ke mutabiq kaunse numbers ahem hain?',
            'Kya in nataij ko meri mojooda alamat ya pichli reports se mila kar dekha ja sakta hai?',
            'Kya koi mazeed confirmatory test karwana hoga?',
          ]
        : [
            'How do these numbers compare with my lab’s exact reference range and my previous results?',
            'Do any out-of-range values explain how I have been feeling recently?',
            'Should we repeat any test or order a follow-up panel?',
          ],
      disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
    };
  }

  // Product Label mode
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
    questionsForDoctor: isUrdu
      ? [
          'Kya meri sehat (sugar, BP ya allergy) ke hisaab se yeh product munasib hai?',
          'Is product ki din bhar mein kitni serving safe rahegi?',
          'Is ke bajaye koi kam sugar ya kam namak wala mutabadil kya ho sakta hai?',
        ]
      : [
          'Does this product fit safely with my blood sugar, blood pressure, or allergy profile?',
          'What portion size makes sense if I include it occasionally?',
          'What lower-sugar or lower-sodium alternatives would you suggest?',
        ],
    disclaimer: DISCLAIMERS[language] || DISCLAIMERS.en,
  };
}

function buildValidGeminiHistory(history = []) {
  const mapped = [];
  for (const msg of history.slice(-6)) {
    if (msg.isLoading) continue;
    const role = msg.role === 'user' ? 'user' : 'model';
    const contentText =
      msg.role === 'user'
        ? msg.text?.trim() || (msg.imageName ? `[Uploaded image: ${msg.imageName}]` : '')
        : msg.followUpText?.trim()
        ? msg.followUpText.trim()
        : msg.structured
        ? JSON.stringify({
            title: msg.structured.title,
            summary: msg.structured.summary,
            prescriptionSchedule: msg.structured.prescriptionSchedule,
            labMarkers: msg.structured.labMarkers,
            labelAnalysis: msg.structured.labelAnalysis,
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

export async function analyzeMedicalInput({ text, imageFile, mode, language, history = [] }) {
  if (!GEMINI_API_KEY) {
    await delay(650);
    return buildFollowUpOrCustomLocalResponse({ text, imageFile, mode, language, history });
  }

  try {
    const parts = [];
    const promptText = text?.trim()
      ? text.trim()
      : 'Please analyze the attached medical image carefully and return the structured JSON response.';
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

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: buildSystemPrompt(mode, language) }],
        },
        contents: [...recentHistory, { role: 'user', parts }],
        generation_config: {
          temperature: 0.25,
          response_mime_type: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      const apiMessage =
        errBody?.error?.message || response.statusText || 'Unknown Gemini API error';
      console.error(`Gemini API HTTP ${response.status}: ${apiMessage}`, errBody);
      throw new Error(`HTTP ${response.status} — ${apiMessage}`);
    }

    const payload = await response.json();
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
      questionsForDoctor: Array.isArray(parsed.questionsForDoctor)
        ? parsed.questionsForDoctor
        : [],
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

function buildLocalFollowUpText({ question, mode, language, history }) {
  const res = buildFollowUpOrCustomLocalResponse({
    text: question,
    imageFile: null,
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

export async function sendChatFollowUp({ question, mode, language, history = [] }) {
  const trimmed = (question || '').trim();
  if (!trimmed) {
    throw new Error('Follow-up question cannot be empty.');
  }

  if (!GEMINI_API_KEY) {
    await delay(500);
    return {
      mode,
      source: 'demo',
      text: buildLocalFollowUpText({ question: trimmed, mode, language, history }),
    };
  }

  const recentHistory = buildValidGeminiHistory(history);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: buildFollowUpSystemPrompt(mode, language) }],
      },
      contents: [...recentHistory, { role: 'user', parts: [{ text: trimmed }] }],
      generation_config: {
        temperature: 0.4,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    const apiMessage =
      errBody?.error?.message || response.statusText || 'Unknown Gemini API error';
    console.error(`Gemini follow-up HTTP ${response.status}: ${apiMessage}`, errBody);
    throw new Error(`Gemini API Error (HTTP ${response.status}): ${apiMessage}`);
  }

  const payload = await response.json();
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
