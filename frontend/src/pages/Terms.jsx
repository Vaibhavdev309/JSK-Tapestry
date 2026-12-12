import { Link } from "react-router-dom";
import LegalPage, { BUSINESS } from "../components/LegalPage";

const Terms = () => (
  <LegalPage badge="Legal" title="Terms & Conditions" updated="12 December 2026">
    <p>
      These terms apply to your use of this website and to every order placed with {BUSINESS.name} (“JSK Handloom”,
      “we”, “us”). By using the site or placing an order you agree to them. Please also read our{" "}
      <Link to="/privacy-policy">Privacy Policy</Link>.
    </p>

    <section>
      <h2>Our products</h2>
      <ul>
        <li>Our tapestries are handloom products. Small variations in weave, colour and finish are part of handmade work and are not defects.</li>
        <li>Colours can look slightly different on different screens. Sizes are approximate.</li>
        <li>Product photos and descriptions are given in good faith to show the product as accurately as possible.</li>
      </ul>
    </section>

    <section>
      <h2>Prices and price requests</h2>
      <ul>
        <li>To get a price, add products to your cart and send a price request. We review it and may call or message you to discuss it.</li>
        <li>Once we approve your request, the approved prices are shown to you and you can place the order. All prices are in Indian Rupees (₹).</li>
        <li>An approved price applies only to that request and the products, sizes and quantities in it.</li>
        <li>We may decline a request, for example if a product is unavailable.</li>
      </ul>
    </section>

    <section>
      <h2>Orders and payment</h2>
      <ul>
        <li>You can pay online through Razorpay or choose Cash on Delivery where available.</li>
        <li>An order is confirmed once it is placed successfully and, for online payments, once the payment is verified.</li>
        <li>We may cancel an order in rare cases, such as a product becoming unavailable or a suspected fraudulent order. If you have already paid online for an order we cancel, we will refund the full amount to your original payment method.</li>
      </ul>
    </section>

    <section>
      <h2>Shipping</h2>
      <p>
        We ship across India. Delivery usually takes about 7 days from order confirmation, but it can take longer
        because of the courier, your location, holidays or other events outside our control. You can follow your order
        status on your <Link to="/orders">Orders</Link> page.
      </p>
    </section>

    <section>
      <h2>Exchange policy (no returns or refunds)</h2>
      <ul>
        <li>We offer <strong>exchanges only</strong>. We do not accept returns and do not give refunds for delivered orders.</li>
        <li>To request an exchange, contact us within <strong>7 days of delivery</strong> with your order ID and photos of the product.</li>
        <li>The product must be unused and in its original condition and packaging.</li>
        <li>You can exchange it for another design or size. We will confirm the exchange and shipping details with you.</li>
        <li>If you receive a damaged or wrong product, please tell us within 7 days of delivery with photos and we will arrange a replacement.</li>
      </ul>
    </section>

    <section>
      <h2>Cancellations</h2>
      <p>
        To cancel an order, contact us as soon as possible, before it is dispatched. Once an order has been dispatched it
        cannot be cancelled; the exchange policy above applies after delivery.
      </p>
    </section>

    <section>
      <h2>Your account</h2>
      <ul>
        <li>Please give accurate details and keep your password private. You are responsible for activity on your account.</li>
        <li>Do not misuse the site, for example by trying to access other people’s data or interfering with its working.</li>
      </ul>
    </section>

    <section>
      <h2>Content</h2>
      <p>
        The designs, photos, text and logo on this site belong to JSK Handloom and may not be copied or used without our
        written permission.
      </p>
    </section>

    <section>
      <h2>Liability</h2>
      <p>
        To the extent allowed by law, our liability for any order is limited to the amount you paid for it. Nothing in
        these terms limits your rights as a consumer under Indian law.
      </p>
    </section>

    <section>
      <h2>Governing law</h2>
      <p>
        These terms are governed by the laws of India. Courts in Varanasi, Uttar Pradesh have jurisdiction over any
        dispute.
      </p>
    </section>

    <section>
      <h2>Contact</h2>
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

export default Terms;
