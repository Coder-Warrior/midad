import '../../styles/reusable_styles/loading.css'
export default function Loading() {
  return (
    <div className="midad-loading" role="status" aria-label="جاري التحميل">
      {/* Animated Background */}
      <div className="loading-bg">
        <span className="loading-orb orb-one" />
        <span className="loading-orb orb-two" />
        <span className="loading-orb orb-three" />
      </div>

      {/* Decorative Elements */}
      <div className="loading-decoration decoration-one">✦</div>
      <div className="loading-decoration decoration-two">✧</div>
      <div className="loading-decoration decoration-three">+</div>

      {/* Main Content */}
      <div className="loading-content">
        <div className="loading-logo">
          <div className="logo-glow" />

          <div className="book-icon">
            <svg
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M32 19C25 12 13 13 7 16V47C15 43 25 43 32 50V19Z"
                fill="url(#bookGradient)"
                stroke="white"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M32 19C39 12 51 13 57 16V47C49 43 39 43 32 50V19Z"
                fill="url(#bookGradient2)"
                stroke="white"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M32 19V50"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M13 23C18 22 23 23 27 26M13 30C18 29 23 30 27 33"
                stroke="white"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity=".7"
              />
              <path
                d="M37 26C41 23 46 22 51 23M37 33C41 30 46 29 51 30"
                stroke="white"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity=".7"
              />
              <defs>
                <linearGradient id="bookGradient" x1="7" y1="13" x2="32" y2="50">
                  <stop stopColor="#1A5B92" />
                  <stop offset="1" stopColor="#0F3460" />
                </linearGradient>
                <linearGradient id="bookGradient2" x1="32" y1="13" x2="57" y2="50">
                  <stop stopColor="#F39C12" />
                  <stop offset="1" stopColor="#E67E22" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <span className="orbit orbit-one" />
          <span className="orbit orbit-two" />
        </div>

        <div className="loading-brand">
          <h1>مِداد<span>.</span></h1>
          <p>MIDAD LEARNING COMMUNITY</p>
        </div>

        <div className="loading-message">
          <h2>نُحضّر لك مساحة من المعرفة</h2>
          <p>كل فكرة عظيمة تبدأ بخطوة من التعلّم.</p>
        </div>

        {/* Progress Animation */}
        <div className="loading-progress">
          <div className="progress-track">
            <div className="progress-fill" />
          </div>
          <div className="progress-caption">
            <span>جاري التحميل</span>
            <span className="loading-dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>

        <div className="loading-footer">
          <span className="footer-line" />
          <span>LEARN · SHARE · GROW</span>
          <span className="footer-line" />
        </div>
      </div>
    </div>
  );
}
