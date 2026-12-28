import { Link } from 'react-router-dom';
import LegalPage, { LegalSection } from '@/components/legal/LegalPage';

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="These terms apply to your use of CryptoNice. By creating an account or using the service, you agree to them."
    >
      <LegalSection title="The service">
        <p>CryptoNice provides AI-assisted crypto market analysis, signals, price outlooks, strategy generation, backtesting, paper trading, alerts, and community features. CryptoNice does not hold your funds or place trades on any exchange or wallet on your behalf.</p>
      </LegalSection>

      <LegalSection title="Financial and market-data disclaimer">
        <p>All output is informational. AI-generated content can be wrong, incomplete, or out of date, and confidence scores are estimates rather than guarantees. Backtests and paper-trading results are simulated and do not predict future performance. You are solely responsible for any financial decision you make.</p>
      </LegalSection>

      <LegalSection title="Your account">
        <p>You are responsible for keeping your login credentials secure and for activity that happens under your account. Provide accurate information and do not share your account in a way that misuses the service.</p>
      </LegalSection>

      <LegalSection title="Credits">
        <p>AI features consume credits. New accounts receive a welcome balance and a daily bonus, and additional credit packs are available in the app. Credits have no cash value and cannot be withdrawn. Community prediction markets use credits only.</p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <ul>
          <li>Do not attempt to disrupt, overload, or gain unauthorized access to the service.</li>
          <li>Do not post unlawful, abusive, misleading, or spam content in community areas.</li>
          <li>Do not use CryptoNice to manipulate markets or impersonate others.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Third-party data and services">
        <p>CryptoNice relies on third-party market data, AI, and infrastructure providers. Their availability and accuracy are outside our control, and features that depend on them may be interrupted.</p>
      </LegalSection>

      <LegalSection title="Availability and liability">
        <p>CryptoNice is provided as is and as available, without warranties of any kind. To the extent permitted by law, CryptoNice is not liable for losses arising from your use of the service or reliance on its content.</p>
      </LegalSection>

      <LegalSection title="Privacy and changes">
        <p>Our <Link to="/privacy">Privacy Policy</Link> describes how information is handled. We may update these terms; continued use after an update means you accept the revised terms.</p>
      </LegalSection>
    </LegalPage>
  );
}
