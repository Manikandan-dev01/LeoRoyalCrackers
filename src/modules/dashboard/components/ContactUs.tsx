import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";

const LAT = 9.366417;
const LNG = 77.882556;

const PHONE_NUMBERS = [
  "+91 9361463782",
  "+91 8072897501",
  "+91 9865962897",
];
const EMAIL = "info@LeoRoyal Crackers.com";

export default function ContactUs() {
  const { t } = useLanguage();
  /* ADDED: footer oda own width ah paathu mobile layout decide pannum
     (CSS cascade / viewport meta ku dependent illa) */
  const footerRef = useRef<HTMLElement | null>(null);
  const [narrow, setNarrow] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const update = () => setNarrow(el.getBoundingClientRect().width < 760);
    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const m = (style: React.CSSProperties): React.CSSProperties | undefined =>
    narrow ? style : undefined;

  const stackStyle = m({ gridTemplateColumns: "minmax(0, 1fr)", gap: 28 });
  const dividerStyle = m({
    borderRight: "none",
    paddingRight: 0,
    paddingBottom: 24,
    borderBottom: "1px solid rgba(174, 198, 220, 0.15)",
  });

  return (
    <section className="leo-contact-section">
      <footer className="leo-footer" ref={footerRef} data-layout={narrow ? "mobile" : "desktop"}>

        {/* Crackers Animation Background */}
        <div className="leo-crackers-bg">
          <div className="cracker c-1" />
          <div className="cracker c-2" />
          <div className="cracker c-3" />
          <div className="cracker c-4" />
          <div className="cracker c-5" />
        </div>

        {/* Footer Content */}
        <div className="leo-footer-content" style={stackStyle}>

          {/* Brand Section */}
          <div className="leo-brand-section leo-divider-col" style={dividerStyle}>
            <div className="leo-brand-content">
              <div className="leo-brand" style={m({ flexWrap: "wrap" })}>
                <div
                  className="leo-logo-crest"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: "linear-gradient(135deg, rgba(16, 185, 129, 0.22) 0%, rgba(0, 200, 130, 0.08) 100%)",
                    border: "1.5px solid rgba(16, 185, 129, 0.5)",
                    boxShadow: "0 0 18px rgba(16, 185, 129, 0.28), inset 0 1px 0 rgba(255,255,255,0.12)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 36 36"
                    fill="none"
                    aria-label="Leo Crackers Logo"
                  >
                    {/* Radiant firework spark rays */}
                    <path d="M18 3V9" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M18 27V33" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M3 18H9" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M27 18H33" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M7.4 7.4L11.6 11.6" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
                    <path d="M24.4 24.4L28.6 28.6" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
                    <path d="M28.6 7.4L24.4 11.6" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
                    <path d="M11.6 24.4L7.4 28.6" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
                    {/* Crisp white central 4-point spark star */}
                    <path
                      d="M18 9.5L20.3 15.7L26.5 18L20.3 20.3L18 26.5L15.7 20.3L9.5 18L15.7 15.7L18 9.5Z"
                      fill="#ffffff"
                    />
                    <circle cx="18" cy="18" r="2.2" fill="#10b981" />
                    {/* Tiny emerald spark dots */}
                    <circle cx="11" cy="12" r="1.1" fill="#6ee7b7" />
                    <circle cx="25" cy="12" r="1.1" fill="#6ee7b7" />
                    <circle cx="25" cy="24" r="1.1" fill="#6ee7b7" />
                    <circle cx="11" cy="24" r="1.1" fill="#6ee7b7" />
                  </svg>
                </div>

                <h2 style={m({ whiteSpace: "normal", fontSize: 24 })}>
                  <span>Leo</span>
                  <strong>Crackers</strong>
                </h2>
              </div>

              <p className="leo-description" style={m({ maxWidth: "none" })}>
                {t("brandDescription")}
              </p>
            </div>
          </div>

          {/* Contact Details */}
          {/* Contact Details */}
          <div className="leo-contact-info leo-divider-col" style={dividerStyle}>
            <h3>{t("contactUsHeading")}</h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {PHONE_NUMBERS.map((phone, index) => (
                <a
                  key={index}
                  href={`tel:${phone.replace(/\s/g, "")}`}
                  className="leo-detail"
                  style={{ marginBottom: 0 }}
                >
                  {index === 0 ? (
                    <span className="leo-detail-icon">☎</span>
                  ) : (
                    <span style={{ width: 18, flexShrink: 0 }} />
                  )}
                  <span>{phone}</span>
                </a>
              ))}
            </div>

            <a href={`mailto:${EMAIL}`} className="leo-detail" style={{ marginTop: 15 }}>
              <span className="leo-detail-icon">✉</span>
              <span>{EMAIL}</span>
            </a>
          </div>

          {/* Address */}
          <div className="leo-address-info leo-divider-col" style={dividerStyle}>
            <h3>{t("addressHeading")}</h3>
            <div className="leo-detail address-detail">
              <span className="leo-detail-icon">⌖</span>
              <p>
                Leo Royal Crackers,
                <br />
                1C/586, Mela Gandhi Nagar,
                <br />
                Sattur - 626203,
                <br />
                Tamil Nadu, India.
              </p>
            </div>
          </div>

          {/* Social Media */}
          <div className="leo-social-section leo-divider-col" style={dividerStyle}>
            <h3>FOLLOW US</h3>
            <div className="leo-social-icons">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">f</a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">◎</a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">in</a>
              <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X">𝕏</a>
            </div>
          </div>

          {/* Google Map */}
          <div className="leo-map-section" style={m({ gridColumn: "1 / -1" })}>
            <iframe
              title="Leo Royal Crackers Location"
              style={m({ height: 220 })}
              src={`https://maps.google.com/maps?q=${LAT},${LNG}&z=16&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a
              href={`https://www.google.com/maps?q=${LAT},${LNG}`}
              target="_blank"
              rel="noopener noreferrer"
              className="leo-map-link"
            >
              Open in Google Maps ↗
            </a>
          </div>

        </div>

        {/* Copyright Section */}
        <div className="leo-footer-bottom">
          <p>
            © {new Date().getFullYear()} Leo Royal Crackers. All Rights Reserved.
          </p>
          <div className="leo-policy-links">
            <a href="/terms">Terms of Service</a>
            <span className="policy-divider" />
            <a href="/privacy">Privacy Policy</a>
          </div>
        </div>

      </footer>

      <style>{`

        .leo-contact-section {
          width: 100%;
          padding: 0 35px 10px;
          box-sizing: border-box;
          background: linear-gradient(-45deg, #e1fff4, #e6edff, #f4edff, #d5fff0);
          background-size: 400% 400%;
          animation: gradientBG 15s ease infinite;
          font-family: Arial, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        @keyframes gradientBG {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        .leo-footer {
          width: 100%;
          max-width: 1700px;
          margin: 0 auto;
          padding: 55px 48px 10px;
          box-sizing: border-box;
          border-radius: 20px;
          overflow: hidden;
          position: relative;
          background: linear-gradient(135deg, #071c35 0%, #0b294b 55%, #063a45 100%);
          color: #ffffff;
          box-shadow: 0 25px 50px rgba(10, 36, 65, 0.25);
        }

        /* --- FIREWORK / CRACKERS ANIMATION --- */
        .leo-crackers-bg {
          position: absolute;
          top: 0; left: 0; width: 100%; height: 100%;
          overflow: hidden; pointer-events: none; z-index: 0;
        }
        
        .cracker {
          position: absolute;
          width: 4px; height: 4px;
          border-radius: 50%;
          animation: fireworkBurst 3s infinite ease-out;
        }

        .c-1 { top: 15%; left: 15%; animation-delay: 0s; }
        .c-2 { top: 35%; left: 85%; animation-delay: 1.2s; }
        .c-3 { top: 75%; left: 40%; animation-delay: 0.5s; }
        .c-4 { top: 20%; left: 55%; animation-delay: 2.1s; }
        .c-5 { top: 60%; left: 10%; animation-delay: 1.8s; }

        @keyframes fireworkBurst {
          0% {
            box-shadow: 0 0 #fff, 0 0 #10b981, 0 0 #10dca0, 0 0 #fff, 0 0 #10b981, 0 0 #10dca0;
            opacity: 1;
            transform: scale(0.5);
          }
          100% {
            box-shadow: 
              -45px -45px 0 -1px #10dca0,
               45px -45px 0 -1px #10b981,
               45px  45px 0 -1px #ffffff,
              -45px  45px 0 -1px #10dca0,
                0   -60px 0 -1px #10b981,
                0    60px 0 -1px #ffffff;
            opacity: 0;
            transform: scale(1);
          }
        }

        /* Main Layout */
        .leo-footer-content {
          position: relative;
          display: grid;
          grid-template-columns: 1.5fr 1.1fr 1.3fr 0.9fr 1.2fr;
          gap: 20px;
          align-items: stretch; /* Change to stretch to make vertical lines equal height */
          z-index: 1;
        }

        .leo-footer-content > div {
          min-width: 0;
        }

        /* --- VERTICAL DIVIDERS --- */
        .leo-divider-col {
          border-right: 1px solid rgba(174, 198, 220, 0.15); /* Mockup padi divider line */
          padding-right: 25px;
        }

        .leo-brand-content {
          position: relative;
          z-index: 2;
        }

        .leo-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .leo-logo-icon {
          position: relative;
          width: 35px;
          height: 35px;
        }

        .logo-dot {
          position: absolute;
          display: block;
          width: 13px;
          height: 13px;
          border-radius: 50%;
          background: #ffffff;
        }

        .dot-one { top: 2px; left: 13px; }
        .dot-two { top: 15px; left: 1px; background: #10b981; }
        .dot-three { bottom: 0; left: 13px; }

        .leo-brand h2 {
          margin: 0;
          font-size: 26px;
          font-weight: 400;
          letter-spacing: -0.5px;
          white-space: nowrap;
        }

        .leo-brand h2 span { color: #10b981; }
        .leo-brand h2 strong { color: #ffffff; font-weight: 700; }

        .leo-description {
          max-width: 300px;
          margin-top: 20px;
          color: #aab8cb;
          font-size: 14px;
          line-height: 1.8;
        }

        /* Section Titles */
        .leo-footer-content h3 {
          margin: 0 0 20px 0; 
          color: #10c7a0;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        /* Contact & Address */
        .leo-detail {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 15px;
          color: #c1ccda;
          font-size: 14px;
          line-height: 1.6;
          text-decoration: none;
          overflow-wrap: anywhere;
        }

        .leo-detail-icon {
          flex-shrink: 0;
          color: #10c995;
          font-size: 18px;
        }

        .leo-detail:hover { color: #10dca0; }

        .address-detail p {
          margin: 0;
          color: #c1ccda;
          font-size: 14px;
          line-height: 1.7;
        }

        /* Social */
        .leo-social-icons {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .leo-social-icons a {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.08); 
          color: #10c995;
          font-size: 16px;
          font-weight: 700;
          text-decoration: none;
          transition: all 0.3s ease;
        }

        .leo-social-icons a:hover {
          background: #10b981;
          color: #ffffff;
          transform: translateY(-3px);
        }

        /* Map */
        .leo-map-section {
          margin-top: 0;
        }
        
        .leo-map-section iframe {
          width: 100%;
          height: 160px; 
          display: block;
          border: 0;
          border-radius: 12px;
        }

        .leo-map-link {
          display: inline-block;
          margin-top: 12px;
          color: #10dca0;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
        }

        .leo-map-link:hover { color: #ffffff; }

        /* Bottom */
        .leo-footer-bottom {
          position: relative;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 20px;
          margin-top: 35px;
          padding: 20px 0;
          border-top: 1px solid rgba(174, 198, 220, 0.15);
        }

        .leo-footer-bottom p {
          color: #e0e8f2;
          font-size: 13px;
          margin: 0;
        }

        .leo-policy-links {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .leo-policy-links a {
          color: #aab8cb;
          font-size: 13px;
          text-decoration: none;
        }

        .leo-policy-links a:hover { color: #10dca0; }

        .policy-divider {
          height: 14px;
          width: 1px;
          background: rgba(255,255,255,0.3);
        }

        /* Responsive */
        @media (max-width: 1200px) {
          .leo-footer-content {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 35px;
          }
          .leo-divider-col { border-right: none; padding-right: 0; }
          .leo-map-section { grid-column: span 2; }
          .leo-map-section iframe { height: 280px; }
        }

        @media (max-width: 650px) {
          .leo-contact-section { padding: 0 15px 10px; }
          .leo-footer { padding: 35px 23px 10px; border-radius: 22px; }
          .leo-footer-content { grid-template-columns: 1fr; gap: 26px; }
          .leo-brand h2 { font-size: 25px; }
          .leo-description { margin-top: 15px; font-size: 14px; }
          .leo-footer-content h3 { margin: 0 0 15px 0; }
          .leo-map-section iframe { height: 230px; border-radius: 18px; }
          .leo-footer-bottom { margin-top: 25px; align-items: flex-start; flex-direction: column; gap: 15px; }
          .leo-policy-links { gap: 12px; flex-wrap: wrap; }
        }

        /* ===================================================== */
        /* ===== ADDED: all-device responsive (appended only) ===== */
        /* ===================================================== */

        /* Laptop / small desktop: 5 columns cramped aagama */
        @media (min-width: 1201px) and (max-width: 1450px) {
          .leo-footer { padding: 50px 32px 10px; }
          .leo-footer-content { gap: 16px; }
          .leo-divider-col { padding-right: 16px; }
          .leo-description { font-size: 13px; }
        }

        /* Tablet */
        @media (min-width: 651px) and (max-width: 900px) {
          .leo-footer { padding: 45px 32px 10px; }
          .leo-description { max-width: none; }
        }

        /* Mobile + small tablets: force single column, fix logo overlap */
        @media (max-width: 768px) {
          .leo-contact-section .leo-footer-content {
            grid-template-columns: minmax(0, 1fr);
            gap: 26px;
          }

          .leo-contact-section .leo-map-section {
            grid-column: 1 / -1;
          }

          .leo-contact-section .leo-divider-col {
            border-right: none;
            padding-right: 0;
            padding-bottom: 24px;
            border-bottom: 1px solid rgba(174, 198, 220, 0.15);
          }

          /* Logo overlap fix */
          .leo-contact-section .leo-brand {
            flex-wrap: wrap;
          }
          .leo-contact-section .leo-logo-icon {
            flex-shrink: 0;
          }
          .leo-contact-section .leo-brand h2 {
            white-space: normal;
            font-size: 24px;
          }

          .leo-contact-section .leo-description {
            max-width: none;
          }

          .leo-contact-section .leo-map-section iframe {
            height: 220px;
          }

          /* Touch-friendly tap sizes */
          .leo-contact-section .leo-social-icons a { width: 44px; height: 44px; }
          .leo-contact-section .leo-detail { margin-bottom: 12px; }
          .leo-contact-section .leo-map-link { padding: 8px 0; }
        }

        /* Small phones */
        @media (max-width: 400px) {
          .leo-contact-section { padding: 0 10px 10px; }
          .leo-footer { padding: 30px 18px 10px; border-radius: 18px; }
          .leo-contact-section .leo-brand h2 { font-size: 22px; }
          .leo-contact-section .leo-map-section iframe { height: 200px; }
          .leo-footer-bottom p { font-size: 12px; }
        }

        /* Touch devices: no hover jump */
        @media (hover: none) {
          .leo-social-icons a:hover { transform: none; }
        }

        /* Accessibility: reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .cracker,
          .leo-contact-section { animation: none; }
        }

        /* ===================================================== */
        /* ===== ADDED: footer-width based fix (always works) ===== */
        /* Viewport meta / global CSS irundhaalum idhu footer oda  */
        /* own width ah paathu single column ku maathum            */
        /* ===================================================== */
        .leo-footer {
          container-type: inline-size;
          container-name: leofooter;
        }

        @container leofooter (max-width: 700px) {
          .leo-footer-content {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 26px !important;
          }

          .leo-map-section { grid-column: 1 / -1 !important; }

          .leo-divider-col {
            border-right: none !important;
            padding-right: 0 !important;
            padding-bottom: 24px;
            border-bottom: 1px solid rgba(174, 198, 220, 0.15);
          }

          .leo-brand { flex-wrap: wrap; }
          .leo-brand h2 {
            white-space: normal !important;
            font-size: 24px !important;
          }

          .leo-description { max-width: none !important; }
          .leo-map-section iframe { height: 220px !important; }
          .leo-social-icons a { width: 44px; height: 44px; }
        }

        /* ===================================================== */
        /* ===== ADDED: no content should ever get hidden ===== */
        /* ===================================================== */
        .leo-contact-section {
          height: auto;
          min-height: 0;
          max-height: none;
        }

        .leo-footer {
          height: auto;
          max-height: none;
        }

        .leo-footer-content > div,
        .leo-map-section {
          overflow: visible;
        }

        .leo-map-section iframe { max-width: 100%; }

      `}</style>

    </section>
  );
}
