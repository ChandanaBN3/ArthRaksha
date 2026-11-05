import { useAccessibility } from '../context/AccessibilityContext.jsx'
import { t } from '../i18n.js'
import { readAloud, stopSpeaking, TTS_SUPPORTED } from '../utils/speech.js'
import { Volume2, VolumeX, MessageSquare, CreditCard, PiggyBank, AlertCircle } from 'lucide-react'
import { useState } from 'react'

const ACTIONS = [
  {
    emoji: '🔍',
    icon: MessageSquare,
    colorClass: 'easy-card-blue',
    titleKey: 'card1Title',
    descKey: 'card1Desc',
    btnKey: 'card1Btn',
    target: 'check'
  },
  {
    emoji: '💸',
    icon: CreditCard,
    colorClass: 'easy-card-teal',
    titleKey: 'card2Title',
    descKey: 'card2Desc',
    btnKey: 'card2Btn',
    target: 'check'
  },
  {
    emoji: '📊',
    icon: PiggyBank,
    colorClass: 'easy-card-green',
    titleKey: 'card3Title',
    descKey: 'card3Desc',
    btnKey: 'card3Btn',
    target: 'advisor'
  },
  {
    emoji: '🆘',
    icon: AlertCircle,
    colorClass: 'easy-card-red',
    titleKey: 'card4Title',
    descKey: 'card4Desc',
    btnKey: 'card4Btn',
    target: 'recovery'
  }
]

export default function EasyHome({ navigate }) {
  const { language, isSpeaking, setIsSpeaking } = useAccessibility()
  const [localSpeaking, setLocalSpeaking] = useState(false)

  const pageText = [
    t('easyHomeTitle', language),
    t('easyHomeSubtitle', language),
    ...ACTIONS.flatMap(a => [t(a.titleKey, language), t(a.descKey, language)])
  ].join('. ')

  const handleReadAloud = () => {
    if (localSpeaking) {
      stopSpeaking()
      setLocalSpeaking(false)
      setIsSpeaking(false)
    } else {
      const ctrl = readAloud(pageText, language)
      if (ctrl) {
        setLocalSpeaking(true)
        setIsSpeaking(true)
        const orig = ctrl.utterance?.onend
        ctrl.utterance.onend = (...args) => {
          setLocalSpeaking(false)
          setIsSpeaking(false)
          if (orig) orig(...args)
        }
      }
    }
  }

  return (
    <div className="easy-home">
      {/* Easy Home Header */}
      <div className="easy-home-header">
        <div className="easy-home-brand">
          <span className="easy-brand-icon">🛡️</span>
          <div>
            <h1 className="easy-home-title">{t('easyHomeTitle', language)}</h1>
            <p className="easy-home-subtitle">{t('easyHomeSubtitle', language)}</p>
          </div>
        </div>

        {TTS_SUPPORTED && (
          <button
            className={`speak-btn ${localSpeaking ? 'speaking' : ''}`}
            onClick={handleReadAloud}
            aria-label={localSpeaking ? t('stopReading', language) : t('readAloud', language)}
            title={localSpeaking ? t('stopReading', language) : t('readAloud', language)}
          >
            {localSpeaking
              ? <><VolumeX size={18} /> {t('stopReading', language)}</>
              : <><Volume2 size={18} /> {t('readAloud', language)}</>
            }
          </button>
        )}
      </div>

      {/* 4 Large Action Cards */}
      <div className="easy-actions-grid">
        {ACTIONS.map((action) => (
          <button
            key={action.target + action.titleKey}
            className={`easy-action-card ${action.colorClass}`}
            onClick={() => navigate(action.target)}
            aria-label={`${t(action.titleKey, language)}: ${t(action.descKey, language)}`}
          >
            <div className="easy-action-emoji" aria-hidden="true">{action.emoji}</div>
            <div className="easy-action-body">
              <div className="easy-action-title">{t(action.titleKey, language)}</div>
              <div className="easy-action-desc">{t(action.descKey, language)}</div>
            </div>
            <div className={`easy-action-btn-row`}>
              <span className="easy-action-btn">{t(action.btnKey, language)} →</span>
            </div>
          </button>
        ))}
      </div>

      {/* Quick safety tip */}
      <div className="easy-safety-tip">
        <span className="easy-tip-icon" aria-hidden="true">💡</span>
        <div>
          <strong>Golden Rule:</strong>{' '}
          {language === 'en' && 'You never need to enter your UPI PIN to receive money. Never share OTP with anyone.'}
          {language === 'hi' && 'पैसे पाने के लिए आपको कभी UPI PIN नहीं डालना है। OTP किसी को न दें।'}
          {language === 'kn' && 'ಹಣ ಪಡೆಯಲು ನಿಮ್ಮ UPI PIN ಎಂದಿಗೂ ನಮೂದಿಸಬೇಡಿ. OTP ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.'}
          {language === 'ta' && 'பணம் பெற உங்கள் UPI PIN ஒருபோதும் உள்ளிட வேண்டாம். OTP யாரிடமும் சொல்லாதீர்கள்.'}
          {language === 'te' && 'డబ్బు అందుకోవడానికి మీ UPI PIN ఎప్పుడూ నమోదు చేయకండి. OTP ఎవరికీ చెప్పకండి.'}
        </div>
      </div>

      {/* Disclaimer */}
      <p className="easy-disclaimer">
        {language === 'en' && 'ArthRaksha is an educational tool. It does not guarantee fraud prevention or replace professional financial advice.'}
        {language === 'hi' && 'ArthRaksha एक शैक्षणिक उपकरण है। यह धोखाधड़ी को रोकने की गारंटी नहीं देता और पेशेवर वित्तीय सलाह का विकल्प नहीं है।'}
        {language === 'kn' && 'ArthRaksha ಒಂದು ಶೈಕ್ಷಣಿಕ ಸಾಧನ. ಇದು ವಂಚನೆ ತಡೆಯಲು ಖಾತ್ರಿ ನೀಡುವುದಿಲ್ಲ ಮತ್ತು ವೃತ್ತಿಪರ ಆರ್ಥಿಕ ಸಲಹೆಯ ಬದಲಾಗಿ ಅಲ್ಲ.'}
        {language === 'ta' && 'ArthRaksha ஒரு கல்வி கருவி. இது மோசடியை தடுக்கும் உத்தரவாதம் அளிக்கவில்லை மற்றும் தொழில்முறை நிதி ஆலோசனையை மாற்றாது.'}
        {language === 'te' && 'ArthRaksha ఒక విద్యా సాధనం. ఇది మోసాన్ని నివారించే హామీ ఇవ్వదు మరియు నిపుణుల ఆర్థిక సలహాను భర్తీ చేయదు.'}
      </p>
    </div>
  )
}
