import { Link } from 'react-router-dom';
import LegalPage, { LegalSection } from '@/components/legal/LegalPage';

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This page explains what information CryptoNice handles when you use the app, why it is used, and which services process it."
    >
      <LegalSection title="Information we store">
        <ul>
          <li><strong>Account details:</strong> your email address and name. If you sign in with Google, we receive the name, email address, and profile picture Google shares with us. Passwords are handled by our authentication provider, Supabase.</li>
          <li><strong>Chat history:</strong> the conversations and messages you exchange with the CryptoNice AI agent.</li>
          <li><strong>Analysis and strategy data:</strong> saved signals, predictions, analyses, strategies, backtests, and paper-trading activity.</li>
          <li><strong>Portfolio and alerts:</strong> portfolio holdings and transactions recorded in your account, your watchlist, and the alerts you configure.</li>
          <li><strong>Credits:</strong> your AI credit balance and a history of credit usage and purchases.</li>
          <li><strong>Community activity:</strong> posts, comments, likes, friendships, direct messages, content reports, published signals, and prediction-market activity you create.</li>
          <li><strong>Wallet address:</strong> if you connect a wallet, its public address may be associated with your activity. CryptoNice never asks for or stores your private keys or recovery phrase.</li>
        </ul>
      </LegalSection>

      <LegalSection title="How information is used">
        <p>We use this information to sign you in, run AI analysis, save your history, track credit usage, evaluate the alerts you set up, and operate community features.</p>
      </LegalSection>

      <LegalSection title="AI processing">
        <p>When you use an AI feature, your prompt and relevant context are sent through the Lovable AI Gateway to a third-party AI model to generate a response. Depending on the feature, that context can include your saved portfolio holdings, the asset you selected, and the parameters you entered. Avoid including sensitive personal information in your prompts.</p>
      </LegalSection>

      <LegalSection title="Service providers">
        <ul>
          <li><strong>Supabase</strong> provides authentication, database storage, and server-side functions.</li>
          <li><strong>Google</strong> is used only if you choose Google sign-in.</li>
          <li><strong>Market data providers</strong> such as CoinGecko, alternative.me, CryptoCompare, and public exchange APIs supply prices, sentiment, and news. Some of these requests are made directly from your browser, so those providers can see standard connection information such as your IP address.</li>
          <li><strong>Wallet software</strong> such as MetaMask is used only when you choose to connect a wallet.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What other users can see">
        <p>Your display name and profile picture can be visible to other signed-in users through community features. Community posts, comments, and signals you publish are visible to other users. Direct messages are visible to the people in that conversation.</p>
      </LegalSection>

      <LegalSection title="Browser storage">
        <p>CryptoNice uses your browser's local storage to keep you signed in and to remember recent agent runs on your device. CryptoNice does not use advertising cookies.</p>
      </LegalSection>

      <LegalSection title="Your choices">
        <p>You can update your profile, delete individual conversations, strategies, and saved insights inside the app, and disconnect your wallet at any time. Clearing your browser storage removes locally saved data.</p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>We may update this policy as CryptoNice changes. The current version is always available on this page. See also our <Link to="/terms">Terms of Service</Link>.</p>
      </LegalSection>
    </LegalPage>
  );
}
