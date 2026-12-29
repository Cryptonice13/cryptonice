import { Link } from "react-router-dom";
import brandLogo from "@/assets/cryptonice-logo.png";
import { loginPath } from "@/lib/redirect";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Markets", to: loginPath("/chat?tab=markets") },
      { label: "Community", to: loginPath("/community") },
      { label: "AI Signals", to: "/#signals" },
      { label: "Strategy Intelligence", to: loginPath("/chat?tab=strategy") },
      { label: "Pricing", to: "/#pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Getting Started Guide", to: "/#how-it-works" },
      { label: "Market Analysis", to: "/#market-preview" },
      { label: "FAQ", to: "/#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="w-full py-12">
      <div className="container px-4">
        <div className="glass rounded-xl p-6 sm:p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1 space-y-4">
              <Link to="/" className="inline-flex items-center gap-2">
                <img src={brandLogo} alt="" className="w-7 h-7 rounded-md" />
                <span className="font-display font-semibold text-lg">CryptoNice</span>
              </Link>
              <p className="text-sm text-muted-foreground">
                AI crypto market analysis, trading signals, and portfolio intelligence in one workspace.
              </p>
            </div>

            {columns.map((column) => (
              <div key={column.title} className="space-y-4">
                <h3 className="font-medium">{column.title}</h3>
                <ul className="space-y-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        onClick={() => {
                          const [path, id] = link.to.split("#");
                          if (id && window.location.pathname === path && window.location.hash === `#${id}`) {
                            document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
                          }
                        }}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between text-sm text-muted-foreground">
            <p>For informational purposes only — not financial advice</p>
            <p>© {new Date().getFullYear()} CryptoNice</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
