import { Link } from "react-router-dom";
import '../../styles/reusable_styles/not-found.css';
export default function NotFound() {
  return (
    <main className="midad-notfound" dir="rtl">
      {/* Background */}
      <div className="nf-background">
        <span className="nf-orb nf-orb-1" />
        <span className="nf-orb nf-orb-2" />
        <span className="nf-orb nf-orb-3" />
      </div>

      {/* Decorations */}
      <div className="nf-decoration nf-star-1">✦</div>
      <div className="nf-decoration nf-star-2">✧</div>
      <div className="nf-decoration nf-plus">+</div>
      <div className="nf-decoration nf-dot">•</div>

      <section className="nf-container">

        {/* Illustration */}
        <div className="nf-illustration">

          <div className="nf-illustration-glow" />

          <div className="nf-floating-card nf-card-left">
            <span>?</span>
          </div>

          <div className="nf-floating-card nf-card-right">
            <span>404</span>
          </div>

          <div className="nf-book">
            <svg
              viewBox="0 0 260 190"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Book shadow */}
              <ellipse
                cx="130"
                cy="165"
                rx="100"
                ry="12"
                fill="#0F3460"
                opacity=".12"
              />

              {/* Left pages */}
              <path
                d="M130 58C103 34 61 38 30 48V137C67 125 104 132 130 151V58Z"
                fill="#EAF2FC"
                stroke="#0F3460"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              <path
                d="M130 58C104 38 65 42 38 51V131C72 123 105 132 130 151"
                fill="white"
                stroke="#1A5B92"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Right pages */}
              <path
                d="M130 58C157 34 199 38 230 48V137C193 125 156 132 130 151V58Z"
                fill="#FDF0D8"
                stroke="#0F3460"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              <path
                d="M130 58C156 38 195 42 222 51V131C188 123 155 132 130 151"
                fill="white"
                stroke="#1A5B92"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Center */}
              <path
                d="M130 58V151"
                stroke="#0F3460"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Text lines */}
              <g stroke="#A9BDD2" strokeWidth="3" strokeLinecap="round">
                <path d="M51 68L104 68" />
                <path d="M51 82L109 82" />
                <path d="M51 96L95 96" />
                <path d="M155 68L208 68" />
                <path d="M151 82L208 82" />
                <path d="M165 96L208 96" />
              </g>

              {/* Orange bookmark */}
              <path
                d="M117 47V20L130 29L143 20V47"
                fill="#F39C12"
                stroke="#E67E22"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Stars */}
              <path
                d="M24 25L28 15L32 25L42 29L32 33L28 43L24 33L14 29L24 25Z"
                fill="#F39C12"
              />

              <circle cx="231" cy="28" r="5" fill="#F39C12" />
            </svg>
          </div>

          <div className="nf-floating-pencil">
            <svg viewBox="0 0 40 40" fill="none">
              <path
                d="M9 29L11 21L25 7C27 5 30 5 32 7C34 9 34 12 32 14L18 28L9 29Z"
                fill="#F39C12"
                stroke="#0F3460"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M23 9L30 16" stroke="#0F3460" strokeWidth="2" />
              <path d="M9 29L8 33L12 32" fill="#E67E22" />
            </svg>
          </div>

        </div>

        {/* Error Content */}
        <div className="nf-content">

          <div className="nf-error-badge">
            <span className="nf-badge-dot" />
            PAGE NOT FOUND
          </div>

          <h1 className="nf-number">404</h1>

          <h2>يبدو أنك ضللت طريقك!</h2>

          <p className="nf-description">
            الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها إلى مكان آخر.
            لا تقلق، ما زالت رحلة المعرفة مستمرة!
          </p>

          {/* Actions */}
          <div className="nf-actions">
            <Link to="/" className="nf-home-btn">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 10.5L12 3L21 10.5" />
                <path d="M5 9.5V20H19V9.5" />
                <path d="M9 20V14H15V20" />
              </svg>

              العودة للرئيسية
            </Link>
          </div>

          <div className="nf-footer">
            <span className="nf-footer-line" />
            <span>LEARN · SHARE · GROW</span>
            <span className="nf-footer-line" />
          </div>

        </div>
      </section>
    </main>
  );
}
