import React, { useState } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  ShieldAlert,
  Utensils,
  PackageCheck,
  Sparkles,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  ShieldCheck,
  Activity,
  Volume2,
  Square,
  Copy,
  Check,
  MessageSquarePlus,
  AlertOctagon,
} from 'lucide-react';

const FOLLOW_UP_CHIPS = {
  prescription: ['Explain in Roman Urdu', 'What if I miss a dose?', 'Foods to avoid?'],
  lab: [
    'What do the high/low values mean?',
    'Explain in Roman Urdu',
    'Questions for my doctor?',
  ],
  label: [
    'Is this safe for daily use?',
    'Explain in Roman Urdu',
    'Any hidden allergens?',
  ],
};

function getFoodBadgeVariant(foodRule = '') {
  const lower = foodRule.toLowerCase();
  if (/before|empty|\bac\b|pehle|khali/.test(lower)) return { label: 'Before Meal', tone: 'before' };
  if (/bedtime|sleep|\bhs\b|sone|raat/.test(lower)) return { label: 'Before Sleep', tone: 'sleep' };
  if (/water|needed|sos|zaroorat/.test(lower)) return { label: 'As Needed', tone: 'sos' };
  if (/after|with meal|\bpc\b|baad|nashtay/.test(lower)) return { label: 'After Meal', tone: 'after' };
  return { label: foodRule || 'As Directed', tone: 'after' };
}

function computeLabBar(valueStr = '', refStr = '', status = 'Normal') {
  const valMatch = String(valueStr).match(/-?\d+(?:\.\d+)?/);
  const nums = String(refStr).match(/-?\d+(?:\.\d+)?/g);
  const val = valMatch ? parseFloat(valMatch[0]) : null;
  const normalizedStatus = (status || 'Normal').toLowerCase();

  let positionPct = 50;
  let zone = 'normal'; // 'normal' | 'borderline' | 'alert'
  let zoneLabel = status || 'Normal';

  if (val !== null && nums && nums.length >= 2) {
    const min = parseFloat(nums[0]);
    const max = parseFloat(nums[1]);
    const span = Math.max(max - min, 0.001);
    const rawPct = 28 + ((val - min) / span) * 44;
    positionPct = Math.max(5, Math.min(95, rawPct));

    if (val >= min && val <= max) {
      const edgeDist = Math.min(val - min, max - val) / span;
      if (edgeDist < 0.06 && normalizedStatus !== 'normal') {
        zone = 'borderline';
        zoneLabel = 'Borderline';
      } else {
        zone = 'normal';
        zoneLabel = 'Normal';
      }
    } else {
      const overRatio = val < min ? (min - val) / span : (val - max) / span;
      if (overRatio <= 0.18) {
        zone = 'borderline';
        zoneLabel = `${status} (Mild)`;
      } else {
        zone = 'alert';
        zoneLabel = status;
      }
    }
  } else if (val !== null && nums && nums.length === 1 && /</.test(refStr)) {
    const max = parseFloat(nums[0]);
    positionPct = Math.max(8, Math.min(94, (val / Math.max(max * 1.4, 1)) * 100));
    if (val <= max) {
      zone = 'normal';
      zoneLabel = 'Normal';
    } else if (val <= max * 1.15) {
      zone = 'borderline';
      zoneLabel = 'Borderline';
    } else {
      zone = 'alert';
      zoneLabel = 'High';
    }
  } else {
    if (normalizedStatus === 'normal') {
      positionPct = 50;
      zone = 'normal';
    } else if (normalizedStatus === 'low') {
      positionPct = 14;
      zone = 'alert';
    } else {
      positionPct = 86;
      zone = 'alert';
    }
  }

  return { positionPct, zone, zoneLabel };
}

function isTopicalLabelAnalysis(labelAnalysis) {
  if (!labelAnalysis) return false;
  const blob = [
    ...(labelAnalysis.warnings || []).map((w) => `${w.nutrient} ${w.detail}`),
    ...(labelAnalysis.ingredientsSummary || []),
    ...(labelAnalysis.allergens || []),
    labelAnalysis.storageNotes || '',
  ]
    .join(' ')
    .toLowerCase();

  const hasFoodMetrics = /\b(sugar|sodium|calorie|serving|saturated fat)\b/.test(blob);
  const hasTopicalCues = /\b(external|skin|topical|pore|patch|fragrance|barrier|eye|sunscreen|serum|lotion|moisturiz)\b/.test(
    blob
  );
  return hasTopicalCues && !hasFoodMetrics;
}

function computeSafetyMeter(labelAnalysis, isUrdu) {
  if (!labelAnalysis) return null;
  const warnings = labelAnalysis.warnings || [];
  const allergens = labelAnalysis.allergens || [];
  const highCount = warnings.filter((w) => (w.level || '').toLowerCase() === 'high').length;
  const modCount = warnings.filter((w) => (w.level || '').toLowerCase() === 'moderate').length;
  const hasRealAllergens = allergens.some((a) => !/no common|nahi mila|fragrance-free/i.test(a));
  const isTopical = isTopicalLabelAnalysis(labelAnalysis);

  if (highCount >= 2 || (highCount >= 1 && modCount >= 2)) {
    return {
      score: 2,
      tone: 'alert',
      label: isTopical
        ? isUrdu
          ? 'Ahtiyat Zaroori (Tez Ajza / Sensitizers)'
          : 'High Caution — Patch Test First'
        : isUrdu
        ? 'Ahtiyat Zaroori (High Sugar/Sodium)'
        : 'High Caution — Limit Portions',
      caption: isTopical
        ? isUrdu
          ? 'Is topical formula mein tez actives ya sensitizers ho sakte hain; aankhon se bachayein aur pehle patch test karein.'
          : 'Strong actives or skin sensitizers flagged. Patch-test first and avoid broken skin or eyes.'
        : isUrdu
        ? 'Is product mein sugar ya sodium ki miqdar zyada hai; rozana istemal se parhez karein.'
        : 'Elevated sugar/sodium flags detected. Best kept as an occasional portion-controlled treat.',
    };
  }
  if (highCount === 1 || modCount >= 1 || hasRealAllergens) {
    return {
      score: 3,
      tone: 'borderline',
      label: isUrdu ? 'Darmiyani Satah (Moderate Caution)' : 'Moderate Caution',
      caption: isTopical
        ? isUrdu
          ? 'Sirf bahari istemal ke liye; sensitive jild par fragrance ya active ingredients check kar lein.'
          : 'For external use only—check listed skin sensitizers or actives and apply a thin layer.'
        : isUrdu
        ? 'Kuch ajza (sugar, sodium ya allergens) par nazar rakhna zaroori hai.'
        : 'Watch serving size for sugar, sodium, or listed allergens before regular use.',
    };
  }
  return {
    score: 5,
    tone: 'normal',
    label: isUrdu ? 'Mutawazun (Clean Profile)' : 'Balanced Label Profile',
    caption: isTopical
      ? isUrdu
        ? 'Is skincare label mein koi tez irritation flag nazar nahi aaya; mamooli patch test hamesha mufeed hai.'
        : 'Gentle topical profile with no harsh irritant flags noted; follow external-use directions.'
      : isUrdu
      ? 'Is label mein koi bara high-sugar ya high-sodium khatra nazar nahi aaya.'
      : 'No high sugar or sodium flags detected in the analyzed label details.',
  };
}

function StatusBadge({ status, toneOverride }) {
  const normalized = (status || 'Normal').toLowerCase();
  const variant =
    toneOverride ||
    (normalized === 'high' ? 'alert' : normalized === 'low' ? 'borderline' : 'normal');
  return <span className={`status-pill status-pill--${variant}`}>{status}</span>;
}

const TIMELINE_SLOTS = [
  { key: 'morning', labelEn: 'Morning', labelUr: 'Subah', Icon: Sunrise, accent: 'morning' },
  { key: 'afternoon', labelEn: 'Afternoon', labelUr: 'Dopahar', Icon: Sun, accent: 'afternoon' },
  { key: 'evening', labelEn: 'Evening', labelUr: 'Shaam', Icon: Sunset, accent: 'evening' },
  { key: 'night', labelEn: 'Night', labelUr: 'Raat', Icon: Moon, accent: 'night' },
];

export function StructuredResponse({
  data,
  language,
  isSpeaking,
  onToggleSpeak,
  onCopySummary,
  onFollowUpChip,
  isBusy,
}) {
  const [copiedCard, setCopiedCard] = useState(false);

  if (!data) return null;

  const isUrdu = language === 'ur-roman';
  const hasSchedule =
    Array.isArray(data.prescriptionSchedule) && data.prescriptionSchedule.length > 0;
  const hasLabs = Array.isArray(data.labMarkers) && data.labMarkers.length > 0;
  const hasLabel = Boolean(data.labelAnalysis);
  const safetyMeter = hasLabel ? computeSafetyMeter(data.labelAnalysis, isUrdu) : null;
  const isTopicalLabel = hasLabel ? isTopicalLabelAnalysis(data.labelAnalysis) : false;
  const chips = FOLLOW_UP_CHIPS[data.mode] || FOLLOW_UP_CHIPS.prescription;
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleCardCopy = async () => {
    const ok = await onCopySummary?.(data);
    if (ok !== false) {
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 1800);
    }
  };

  return (
    <div className="assistant-response-group">
      <div className="structured-card">
        <div className="structured-header">
          <div>
            <span className="structured-mode-tag">
              <Sparkles size={12} />
              {data.mode === 'prescription'
                ? 'Prescription Reader'
                : data.mode === 'lab'
                ? 'Lab Report Reader'
                : 'Product Label Reader'}
            </span>
            <h3 className="structured-title">{data.title}</h3>
          </div>

          <div className="card-header-actions">
            <span className="source-tag">
              {data.source === 'gemini' ? 'Gemini AI' : 'Smart Local Demo'}
            </span>

            <button
              type="button"
              onClick={handleCardCopy}
              className={`card-action-btn ${copiedCard ? 'card-action-btn--success' : ''}`}
              title="Copy this summary to clipboard"
            >
              {copiedCard ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedCard ? 'Copied' : 'Copy Summary'}</span>
            </button>

            {speechSupported && (
              <button
                type="button"
                onClick={onToggleSpeak}
                className={`card-action-btn ${isSpeaking ? 'card-action-btn--speaking' : ''}`}
                title={isSpeaking ? 'Stop reading aloud' : 'Listen to response summary'}
              >
                {isSpeaking ? <Square size={12} /> : <Volume2 size={14} />}
                <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
              </button>
            )}
          </div>
        </div>

        {data.fallbackNotice && <div className="notice-banner">{data.fallbackNotice}</div>}

        {data.summary && <p className="structured-summary">{data.summary}</p>}

        {data.followUpAnswer && <div className="followup-box">{data.followUpAnswer}</div>}

        {/* Prescription 4-Column Visual Day Timeline + Detailed Table */}
        {hasSchedule && (
          <div className="section-block">
            <div className="section-heading">
              <Utensils size={15} />
              <span>
                {isUrdu
                  ? 'Din Bhar ka Timeline Card (Subah • Dopahar • Shaam • Raat)'
                  : 'Daily Medication Timeline'}
              </span>
            </div>

            <div className="timeline-grid">
              {TIMELINE_SLOTS.map(({ key, labelEn, labelUr, Icon, accent }) => {
                const items = data.prescriptionSchedule.filter((row) => {
                  const val = String(row[key] || '').trim();
                  return val && val !== '—' && val !== '-';
                });

                return (
                  <div key={key} className={`timeline-col timeline-col--${accent}`}>
                    <div className="timeline-col-head">
                      <span className="timeline-icon">
                        <Icon size={16} />
                      </span>
                      <span className="timeline-slot-name">{isUrdu ? labelUr : labelEn}</span>
                      <span className="timeline-count">{items.length}</span>
                    </div>

                    {items.length === 0 ? (
                      <div className="timeline-empty">
                        {isUrdu ? 'Koi dawai nahi' : 'No dose scheduled'}
                      </div>
                    ) : (
                      <div className="timeline-items">
                        {items.map((med, idx) => {
                          const badge = getFoodBadgeVariant(med.foodRule);
                          return (
                            <div key={idx} className="timeline-med-pill">
                              <div className="timeline-med-top">
                                <span className="timeline-med-name">{med.medicine}</span>
                                <span className="timeline-dose-tag">{med[key]}</span>
                              </div>
                              <div className="timeline-med-badges">
                                <span className={`food-badge food-badge--${badge.tone}`}>
                                  {badge.label}
                                </span>
                                <span className="shorthand-mini">{med.shorthand}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="table-scroll">
              <table className="rx-table">
                <thead>
                  <tr>
                    <th>{isUrdu ? 'Dawai aur Shorthand' : 'Medicine & Shorthand'}</th>
                    <th>{isUrdu ? 'Khana / Waqt Rule' : 'Food & Timing Rule'}</th>
                    <th>{isUrdu ? 'Maqsad aur Hidayat' : 'Plain-Language Notes'}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.prescriptionSchedule.map((row, idx) => {
                    const badge = getFoodBadgeVariant(row.foodRule);
                    return (
                      <tr key={idx}>
                        <td>
                          <div className="med-name">{row.medicine}</div>
                          <span className="shorthand-badge">{row.shorthand}</span>
                        </td>
                        <td>
                          <div className="food-rule-stack">
                            <span className={`food-badge food-badge--${badge.tone}`}>
                              {badge.label}
                            </span>
                            <span className="food-cell">{row.foodRule}</span>
                          </div>
                        </td>
                        <td className="med-note-cell">{row.notes}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Lab Report Markers with Horizontal Range Bars */}
        {hasLabs && (
          <div className="section-block">
            <div className="section-heading-row">
              <div className="section-heading">
                <Activity size={15} />
                <span>
                  {isUrdu
                    ? 'Lab Markers aur Visual Range Bars'
                    : 'Lab Markers & Reference Range Bars'}
                </span>
              </div>
              <div className="range-legend">
                <span className="legend-dot legend-dot--normal">Normal</span>
                <span className="legend-dot legend-dot--borderline">Borderline</span>
                <span className="legend-dot legend-dot--alert">High / Low</span>
              </div>
            </div>

            <div className="lab-grid">
              {data.labMarkers.map((item, idx) => {
                const bar = computeLabBar(item.value, item.referenceRange, item.status);
                return (
                  <div key={idx} className={`lab-item lab-item--${bar.zone}`}>
                    <div className="lab-item-top">
                      <div>
                        <div className="lab-name">{item.marker}</div>
                        <div className="lab-ref">Ref: {item.referenceRange}</div>
                      </div>
                      <div className="lab-val-group">
                        <span className="lab-value">{item.value}</span>
                        <StatusBadge status={bar.zoneLabel} toneOverride={bar.zone} />
                      </div>
                    </div>

                    <div
                      className="range-bar-wrap"
                      aria-label={`${item.marker} range indicator: ${bar.zoneLabel}`}
                    >
                      <div className="range-track">
                        <span className="range-seg range-seg--low" />
                        <span className="range-seg range-seg--normal" />
                        <span className="range-seg range-seg--high" />
                        <span
                          className={`range-marker range-marker--${bar.zone}`}
                          style={{ left: `${bar.positionPct}%` }}
                        />
                      </div>
                      <div className="range-axis-labels">
                        <span>Low</span>
                        <span>Normal Zone</span>
                        <span>High</span>
                      </div>
                    </div>

                    <p className="lab-explanation">{item.explanation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Product Label Analysis + Safety Summary Meter */}
        {hasLabel && (
          <div className="section-block">
            {safetyMeter && (
              <div className={`safety-meter-card safety-meter-card--${safetyMeter.tone}`}>
                <div className="safety-meter-head">
                  <div className="safety-meter-title">
                    <ShieldCheck size={17} />
                    <span>Quick Safety Summary Meter</span>
                  </div>
                  <StatusBadge status={safetyMeter.label} toneOverride={safetyMeter.tone} />
                </div>

                <div className="safety-segments" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <span
                      key={step}
                      className={`safety-seg ${
                        step <= safetyMeter.score ? `safety-seg--filled-${safetyMeter.tone}` : ''
                      }`}
                    />
                  ))}
                </div>
                <p className="safety-meter-caption">{safetyMeter.caption}</p>
              </div>
            )}

            <div className="label-grid">
              {data.labelAnalysis.warnings?.length > 0 && (
                <div className="label-subcard">
                  <div className="section-heading">
                    <AlertTriangle size={15} />
                    <span>
                      {isTopicalLabel
                        ? isUrdu
                          ? 'Istemal aur Ajza ki Warnings'
                          : 'Ingredient & Usage Warnings'
                        : isUrdu
                        ? 'Sugar, Sodium aur Warnings'
                        : 'Sugar, Sodium & Additive Warnings'}
                    </span>
                  </div>
                  <div className="warnings-pill-row">
                    {data.labelAnalysis.warnings.map((w, idx) => {
                      const lvl = (w.level || '').toLowerCase();
                      const tone = lvl === 'high' ? 'alert' : lvl === 'low' ? 'normal' : 'borderline';
                      return (
                        <span key={idx} className={`warning-pill warning-pill--${tone}`}>
                          {w.nutrient}: {w.level}
                        </span>
                      );
                    })}
                  </div>
                  <div className="warnings-list">
                    {data.labelAnalysis.warnings.map((w, idx) => (
                      <div key={idx} className="warning-row">
                        <p>
                          <strong>{w.nutrient}:</strong> {w.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.labelAnalysis.allergens?.length > 0 && (
                <div className="label-subcard">
                  <div className="section-heading">
                    <ShieldAlert size={15} />
                    <span>{isUrdu ? 'Allergens (Hassasiyat)' : 'Allergen Pill Badges'}</span>
                  </div>
                  <div className="chip-list">
                    {data.labelAnalysis.allergens.map((allergen, idx) => (
                      <span key={idx} className="allergen-chip">
                        {allergen}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {data.labelAnalysis.ingredientsSummary?.length > 0 && (
                <div className="label-subcard">
                  <div className="section-heading">
                    <span>{isUrdu ? 'Ahem Ajza (Ingredients)' : 'Key Ingredients Breakdown'}</span>
                  </div>
                  <ul className="plain-list">
                    {data.labelAnalysis.ingredientsSummary.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {data.labelAnalysis.storageNotes && (
                <div className="label-subcard">
                  <div className="section-heading">
                    <PackageCheck size={15} />
                    <span>{isUrdu ? 'Storage Hidayat' : 'Storage Notes'}</span>
                  </div>
                  <p className="storage-text">{data.labelAnalysis.storageNotes}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* What Happens If Used in Excess / Over-Applied? */}
        {data.excessEffects?.length > 0 && (
          <div className="excess-effects-box">
            <div className="section-heading excess-effects-heading">
              <AlertOctagon size={15} />
              <span>
                {isTopicalLabel
                  ? isUrdu
                    ? 'Zyada Lagane Se Kya Asar Hota Hai?'
                    : 'What Happens If Over-Applied?'
                  : isUrdu
                  ? 'Zyada Istemal Se Kya Asar Hota Hai?'
                  : 'What Happens If Used in Excess?'}
              </span>
            </div>
            <ul className="excess-effects-list">
              {data.excessEffects.map((effect, idx) => (
                <li key={idx}>{effect}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Questions to Ask Your Doctor (Direct Q&A) */}
        {data.questionsForDoctor?.length > 0 && (
          <div className="doctor-questions-box">
            <div className="section-heading section-heading--teal">
              <HelpCircle size={15} />
              <span>
                {isUrdu ? 'Doctor se Poochne ke Liye Sawalat' : 'Questions to Ask Your Doctor'}
              </span>
            </div>
            <ol className="qa-list">
              {data.questionsForDoctor.map((item, idx) => {
                const isObj = item && typeof item === 'object';
                const question = isObj ? item.question : item;
                const answer = isObj ? item.answer : '';
                return (
                  <li key={idx} className="qa-item">
                    <div className="qa-question">{question}</div>
                    {answer && <div className="qa-answer">{answer}</div>}
                  </li>
                );
              })}
            </ol>
            <p className="qa-footer-note">
              {isUrdu
                ? 'Note: Yeh aam maloomat hain—apni sehat ke mutabiq sahi mashware ke liye hamesha apne doctor se tasdeeq karein.'
                : 'Note: These answers offer general guidance—always confirm with your doctor for personal medical advice.'}
            </p>
          </div>
        )}

        {/* Safety Disclaimer */}
        {data.disclaimer && (
          <div className="disclaimer-box">
            <ShieldAlert size={14} className="disclaimer-icon" />
            <span>{data.disclaimer}</span>
          </div>
        )}
      </div>

      {/* Follow-Up Quick Chips (#6) */}
      {onFollowUpChip && (
        <div className="followup-chips-row" role="group" aria-label="Suggested follow-up questions">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isBusy}
              onClick={() => onFollowUpChip(chip, data.mode)}
              className="followup-chip"
            >
              <MessageSquarePlus size={13} />
              <span>{chip}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
