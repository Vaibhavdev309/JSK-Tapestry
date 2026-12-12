# JSK Handloom – Marketing Guide

How to bring more people to krishnatapestry.com and turn them into customers.
Work through it top to bottom; each part builds on the one before.

---

## Part 1 – One-time setup after this deploy (about 1 hour)

The website now has SEO tags, a sitemap, share previews, Privacy/Terms pages and
tracking built in. A few switches have to be flipped in Google and Meta's own
dashboards; the code can't do these for you.

### 1.1 Confirm the main domain
The code assumes the main address is **https://krishnatapestry.com** (without `www`).
Open both `https://krishnatapestry.com` and `https://www.krishnatapestry.com`:
the one the browser ends up on is the main one. If it is the `www` one:
- set `VITE_SITE_URL=https://www.krishnatapestry.com` in Vercel (frontend project → Settings → Environment Variables), and
- replace `https://krishnatapestry.com` with the `www` address in `frontend/index.html` and `frontend/public/robots.txt`.

Also check that `VITE_BACKEND_URL` in Vercel is available to **all** environments (Production, Preview, Development).
The sitemap function reads it when it runs, not only during the build.

### 1.2 Google Search Console (free – how Google finds you)
1. Go to search.google.com/search-console → **Add property** → **Domain** → `krishnatapestry.com`.
2. Verify it by adding the TXT record it shows you at your domain provider.
3. **Sitemaps** → submit `https://krishnatapestry.com/sitemap.xml`.
4. **URL inspection** → paste your home page and a few product pages → **Request indexing**.
5. Check back weekly: **Performance** shows which searches bring people to you.

### 1.3 Google Analytics 4 – two switches
The site now sends its own page views (with the correct page titles), plus these events:

| Event | When it fires |
|---|---|
| `view_item` | someone opens a product |
| `add_to_cart` | someone adds to cart |
| `generate_lead` | someone sends a **price request** (your main conversion) |
| `begin_checkout` | someone clicks Place order |
| `purchase` | an order is placed (COD or Razorpay), with the amount |
| `sign_up` / `login` | account created / signed in |
| `contact` | contact form sent, or a click on a phone, WhatsApp or email link |

In GA4 (analytics.google.com):
1. **Admin → Data streams → your web stream → Enhanced measurement → ⚙️** and turn **off**
   “Page changes based on browser history events”. Otherwise every page view is counted twice.
2. **Admin → Events** (or **Key events**): mark `generate_lead`, `purchase` and `contact` as **key events**.
   These become the numbers your ads optimise for.

### 1.4 Meta Pixel (needed before running Instagram/Facebook ads)
1. business.facebook.com → **Events Manager → Connect data sources → Web → Meta Pixel** → name it “JSK Handloom”.
2. Copy the **Pixel ID** (a long number).
3. In Vercel add `VITE_META_PIXEL_ID=<that number>` and redeploy.
4. In Events Manager use **Test events** and browse your site: you should see PageView, ViewContent, AddToCart, Lead.

The same events go to Meta under Meta's names (ViewContent, AddToCart, Lead, InitiateCheckout, Purchase, CompleteRegistration, Contact).
The Privacy Policy already mentions the Pixel.

### 1.5 Tag every link you share (UTM)
Add these to links you post so GA4 shows which channel brought each visitor and sale:

```
https://krishnatapestry.com/?utm_source=instagram&utm_medium=social&utm_campaign=diwali2026
https://krishnatapestry.com/?utm_source=linkedin&utm_medium=social&utm_campaign=designers
https://krishnatapestry.com/?utm_source=whatsapp&utm_medium=broadcast&utm_campaign=janmashtami
```
Google's free “Campaign URL Builder” makes these for you. You can see the results in GA4 under **Reports → Acquisition → Traffic acquisition**.

### 1.6 Check the link preview
Paste `https://krishnatapestry.com` into a WhatsApp chat (to yourself). It should show the Ganesh ji image,
the title and a description. If it shows an old preview, Facebook's “Sharing Debugger” and LinkedIn's “Post Inspector”
can refresh their copy.

---

## Part 2 – Prices on the website

Showing prices sells more. With “price on request”, most visitors leave before asking.
Google Shopping and Instagram Shopping also **require** a price, so you can't use those channels today.

Suggested middle path: show prices (or “from ₹X”) on standard sizes with a direct **Buy now**, and keep **Request a quote**
for bulk, custom sizes and wholesale. Prices are already stored for every product, but the checkout currently only works
through an approved price request, so this needs a code change before it can go live.

---

## Part 3 – Free channels

### Google Business Profile (do this first)
You have a real shop address in Varanasi, so this is the best free visibility you can get.
1. business.google.com → add **JSK Handloom / Jai Sri Krishna Handloom House**, category “Handicraft store” or “Textile store”.
2. Add your address, phone and WhatsApp, the website, opening hours and 15–20 photos (loom, finished pieces, shop).
3. Ask **every** customer for a Google review after delivery. Reviews are the biggest factor for appearing in local searches and on Maps.
4. Post an update or offer every week (new design, festival offer).

### Instagram
You plan to automate this with Claude later. When you do, the content that works best for wall decor is:
weaving in progress, before/after of a wall, festival styling (puja room, Diwali), packing an order, and customer photos.

### Pinterest
Home-decor shoppers plan purchases on Pinterest, and pins keep bringing traffic for months.
Create a business account, claim your website, and pin every product image with a keyword-rich title
(“Ganesh ji handloom tapestry for puja room”) linking to its product page.

### WhatsApp Business
- Catalog with your best 20–30 pieces, quick replies, and an away message with your website link.
- A broadcast list of past buyers: new designs and festival offers 1–2 times a month (not more).

### Festival calendar (your biggest lever)
Your Ganesh and Krishna designs suit gifting. Start each campaign 3–4 weeks early:

| When | Occasion |
|---|---|
| Aug | Janmashtami |
| Aug–Sep | Ganesh Chaturthi |
| Sep–Oct | Navratri, Durga Puja |
| Oct–Nov | Diwali (also corporate gifting – contact HR teams in September) |
| Nov–Feb | Wedding season, housewarmings (griha pravesh) |

---

## Part 4 – LinkedIn: reaching people who buy for others

Yes, LinkedIn is a good fit. It won't bring many individual home buyers, but it is the best place to reach the people
who buy **again and again**, or in bulk:

| Who | Why they buy | Search for (job title) |
|---|---|---|
| Interior designers & architects | Need authentic Indian art for client homes, offices, hotels | “Interior Designer”, “Principal Architect”, “Design Studio” |
| Hotel, resort & restaurant owners / procurement | Heritage decor for lobbies, rooms, restaurants | “Hotel Owner”, “Procurement Manager” + hospitality, “F&B Owner” |
| Corporate gifting & HR teams | Diwali and client gifts in bulk | “HR Manager”, “Employee Engagement”, “Admin Manager”, “Corporate Gifting” |
| Home décor & gifting store owners | Stock for their shops | “Founder” + home decor / handicrafts / gifting |
| Export buyers & importers | Indian handloom for overseas shops | “Importer”, “Sourcing Manager” + home textiles / handicrafts |
| Yoga studios, spiritual & wellness centres | Devotional and calming wall art | “Founder” + yoga / wellness |

### Set up (one evening)
1. **Your personal profile** matters more than the company page: people connect with people.
   - Photo of you at the loom or with a tapestry.
   - Headline: *“Handloom tapestries from Varanasi | Jai Sri Krishna Handloom House | Custom & bulk orders for designers, hotels and corporate gifting”*.
   - About: your family/weaving story, what you make, who you work with, and the website link.
   - **Featured** section: website, your best product photos and a short PDF catalog.
2. **Company page** “JSK Handloom – Jai Sri Krishna Handloom House” with logo, cover image, website and location.
3. A **trade catalog PDF** (10–15 pages: best designs, sizes, materials, custom options, minimum order, lead time, contact details).
   This is what you send when someone shows interest.

### Post 2–3 times a week
- The making: “This Ganesh ji tapestry took 18 days on the loom – here's how.”
- Projects: “Supplied 12 pieces for a boutique hotel in Jaipur” (with permission and photos).
- The craft: Varanasi weaving heritage, what makes handloom different from printed.
- Gifting ideas before Diwali, aimed at HR and admin teams.

Photos and short videos do better than text-only posts. Reply to every comment.

### Outreach (about 20 minutes a day)
1. Use search with the filters **People**, **Location** (Delhi, Mumbai, Bengaluru, Pune, Hyderabad, Jaipur, Goa…) and the job titles above.
2. Send **10–15 connection requests a day** with a short personal note. LinkedIn limits how many invites you can send
   each week, so make each one count. Don't send a sales pitch in the invite.
3. After they accept, wait a day or two, then send something useful, not a sales pitch.

**Connection note (under 300 characters):**
> Hi Priya, I saw your work on heritage-style interiors – lovely projects. I run a handloom tapestry studio in Varanasi
> and work with designers on custom wall pieces. Would be glad to connect.

**First message after they accept:**
> Thanks for connecting, Priya! In case it's useful for a future project: we weave handloom tapestries in Varanasi –
> devotional, floral and custom designs, in any size. Here's a short catalog: [link]. We offer trade pricing for
> designers. Happy to send fabric samples if you ever have a project in mind.

**Follow-up (once, after 7–10 days, only if no reply):**
> Hi Priya, just sharing a recent piece we made for a client's puja room [photo]. If a project comes up where handmade
> Indian art would fit, I'd love to help. Have a great week!

Then stop. Two messages and no reply means not now. Stay connected; your posts will keep you in their mind.

### Offers that work for these buyers
- **Trade pricing** for designers and stores (for example 15–20% off retail).
- **Free samples** (small swatches) for serious designers and hotels.
- **Custom sizes and designs** with a clear lead time.
- **Corporate gifting packs**: gift box, card with the company's message, delivery to multiple addresses.

### Rules
- **Don't use LinkedIn automation tools or bots** for invites or messages. They break LinkedIn's rules and can get your
  account restricted. Keep LinkedIn manual, even if Instagram gets automated.
- **Sales Navigator** (paid) has better search filters and a free trial. Try it for one month once you're doing outreach
  regularly, and keep it only if it brings real conversations.
- Track every conversation in a simple sheet (name, company, date contacted, reply, next step).
- Tag your links with `utm_source=linkedin` so you can see in GA4 what LinkedIn brings.

---

## Part 5 – Marketplaces (borrow their traffic)
- **Amazon** – look into **Amazon Karigar**, Amazon's programme for artisans and handloom.
- **Flipkart** – **Flipkart Samarth** supports artisans and weavers.
- **Etsy** – for international buyers who pay well for handmade tapestries.
- Government handloom programmes and the **Handloom Mark** add credibility. Check each site for current rules.

Put a card in every parcel with your website and WhatsApp, so marketplace buyers come to you directly next time.

---

## Part 6 – Paid ads (after Parts 1 and 3 are running)
1. **Instagram/Facebook ads** – start at ₹300–500/day promoting your best-performing post.
   Audience: India, 25–55, interests in home décor, interior design, spirituality. Run for 2 weeks; keep what works, stop the rest.
   Optimise for the **Lead** event (price requests) or **Purchase**.
2. **Retargeting** – show ads to people who visited the site but didn't buy. This usually gives the best return; it needs the Meta Pixel (Part 1.4).
3. **Google search ads** – specific phrases only (“Ganesh tapestry buy online”, “handloom wall hanging Varanasi”), never broad words like “tapestry”.
4. **Google Shopping** – needs prices on the site (Part 2) and a Merchant Center product feed.

---

## Part 7 – Keep customers coming back
- Ask for a Google review and a photo 7 days after delivery. Share photos on social media with permission.
- “Refer a friend” discount for both people.
- Festival broadcast to past buyers. A repeat buyer costs almost nothing to win.

---

## 30-day plan

| Week | Tasks |
|---|---|
| 1 | Part 1 setup (domain, Search Console, GA4 switches, Meta Pixel). Google Business Profile. WhatsApp Business catalog. |
| 2 | Decide on prices. LinkedIn profile + company page + trade catalog PDF. Pinterest account. |
| 3 | LinkedIn: 10–15 invites a day, 2 posts. Apply to one marketplace. Contact 10 designers / hotels. |
| 4 | Start Meta ads (₹300–500/day). Check GA4: which channel brings price requests? Plan the next festival campaign. |
