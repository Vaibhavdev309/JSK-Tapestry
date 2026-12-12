import { Link } from "react-router-dom";
import LegalPage, { BUSINESS } from "../components/LegalPage";

const Privacy = () => (
  <LegalPage badge="Legal" title="Privacy Policy" updated="12 December 2026">
    <p>
      This policy explains how {BUSINESS.name} (“JSK Handloom”, “we”, “us”) collects, uses and protects your
      personal information when you use this website. By using the site you agree to this policy.
    </p>

    <section>
      <h2>Information we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address, mobile number and password (stored only in encrypted, hashed form). If you sign in with Google, we receive your name, email address and Google account ID from Google.</li>
        <li><strong>Delivery details:</strong> the addresses and phone numbers you save or enter at checkout.</li>
        <li><strong>Orders and price requests:</strong> the products, sizes and quantities you request, the prices we approve, and your order history.</li>
        <li><strong>Messages:</strong> what you send us through the chat or the contact form.</li>
        <li><strong>Payments:</strong> online payments are processed by Razorpay. We never see or store your card, UPI or bank details; we only keep the Razorpay order and payment reference for your order.</li>
        <li><strong>Usage data:</strong> pages visited, device and browser type, approximate location and how you arrived at the site, collected through cookies and similar technologies (see below).</li>
      </ul>
    </section>

    <section>
      <h2>How we use it</h2>
      <ul>
        <li>To create and manage your account and keep you signed in.</li>
        <li>To respond to price requests, process and deliver orders, and arrange exchanges.</li>
        <li>To reply to your chat and contact messages, and to contact you about your orders by phone, WhatsApp or email.</li>
        <li>To understand how the site is used, improve it, and measure our advertising.</li>
        <li>To prevent fraud and keep the site secure, and to meet legal and tax obligations.</li>
      </ul>
    </section>

    <section>
      <h2>Cookies, analytics and advertising</h2>
      <p>
        We use Google Analytics to understand how visitors use the site. We may also use the Meta (Facebook/Instagram)
        Pixel to measure the results of our ads and show our ads to people who have visited the site. These services set
        cookies and receive information such as the pages you view and actions like adding to cart. They do not receive
        your password or payment details.
      </p>
      <p>
        Your browser also stores your login session and, if you are not signed in, your cart. You can clear cookies and
        site data in your browser settings at any time; the site will then forget your cart and sign you out.
      </p>
    </section>

    <section>
      <h2>Who we share it with</h2>
      <p>We do not sell your personal information. We share it only as needed to run the shop:</p>
      <ul>
        <li>Razorpay, to process online payments.</li>
        <li>Courier and delivery partners, who receive your name, address and phone number to deliver your order.</li>
        <li>Service providers that host and operate the site and send emails on our behalf (for example our hosting, database and email providers).</li>
        <li>Google (sign-in and analytics) and Meta (ad measurement), as described above.</li>
        <li>Authorities, when the law requires it.</li>
      </ul>
    </section>

    <section>
      <h2>How long we keep it</h2>
      <p>
        We keep your account information while your account is active, and order records for as long as needed for
        accounting, tax and legal purposes. You can ask us to delete your account at any time.
      </p>
    </section>

    <section>
      <h2>Your rights</h2>
      <p>
        You can ask us to access, correct or delete your personal information, or withdraw consent for its use, by
        writing to <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>. You can update your name, phone and
        addresses yourself on your <Link to="/profile">profile</Link>. We will respond within a reasonable time, in line
        with applicable Indian law including the Digital Personal Data Protection Act, 2023.
      </p>
    </section>

    <section>
      <h2>Security</h2>
      <p>
        Passwords are hashed, connections to the site are encrypted (HTTPS), and access to customer data is limited to
        what is needed to fulfil orders. No method of transmission or storage is completely secure, but we work to
        protect your information.
      </p>
    </section>

    <section>
      <h2>Children</h2>
      <p>This site is meant for adults. If you are under 18, please use it with the consent of a parent or guardian.</p>
    </section>

    <section>
      <h2>Changes to this policy</h2>
      <p>We may update this policy from time to time. The date at the top shows when it was last changed.</p>
    </section>

    <section>
      <h2>Contact and grievances</h2>
      <p>
        {BUSINESS.name}
        <br />
        {BUSINESS.address}
        <br />
        Email: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> · Phone: <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
      </p>
    </section>
  </LegalPage>
);

export default Privacy;
