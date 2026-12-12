import { Link } from "react-router-dom";

// Shared layout for Privacy Policy and Terms & Conditions.
const LegalPage = ({ badge, title, updated, children }) => (
  <main className="min-h-screen bg-gradient-to-b from-stone-50/80 to-white">
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-20 min-w-0">
      <header className="text-center mb-10 sm:mb-14">
        <span className="inline-block px-3 py-1.5 mb-4 text-xs font-semibold tracking-wider text-amber-800 uppercase rounded-full bg-amber-200/80">
          {badge}
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 prata-regular mb-4">{title}</h1>
        <p className="text-stone-500 text-sm">Last updated: {updated}</p>
      </header>
      <article className="bg-white rounded-2xl border border-stone-100 p-6 sm:p-8 shadow-sm space-y-6 text-stone-700 text-sm sm:text-[15px] leading-relaxed [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-stone-900 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-amber-700 [&_a]:font-medium hover:[&_a]:text-amber-800">
        {children}
      </article>
      <p className="mt-10 text-center text-stone-600 text-sm">
        Questions? <Link to="/contact" className="font-medium text-amber-600 hover:text-amber-700">Contact us</Link>
      </p>
    </div>
  </main>
);

export const BUSINESS = {
  name: "JSK Handloom (Jai Sri Krishna Handloom House)",
  address: "Bhawanipur Shivpur, Varanasi, Uttar Pradesh, India – 221003",
  email: "jsk.handloom@gmail.com",
  phone: "+91 93050 58581",
  phoneHref: "tel:+919305058581",
};

export default LegalPage;
