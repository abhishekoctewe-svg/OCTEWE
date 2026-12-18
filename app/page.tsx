import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DemoButton, Icon, type IconName, MarketingHeader, WaitlistForm } from "./marketing-interactions";
import styles from "./marketing.module.css";

export const metadata: Metadata = {
  title: { absolute: "Octewe — AI product content for online sellers" },
  description: "Prepare product catalogs, listing details, and product images in one AI workspace. Join the Octewe early access list.",
};

const features = [
  { id: "ai-product-images", title: "AI Product Images", icon: "images", status: "Separate plan · Pre-launch", text: "Use AI Image Studio to create product image variations for your listings from a photo of the item you sell." },
  { id: "catalog-generator", title: "Catalog Generator", icon: "catalog", status: "Standalone tool", text: "Turn product inputs into a draft catalog with a title, description, and category-specific attributes." },
  { id: "shipping-optimizer", title: "Shipping Optimizer", icon: "truck", status: "Standalone tool", text: "Compare image variations for shipping review. Final shipping charges depend on your marketplace and shipment." },
  { id: "product-details", title: "Product Details", icon: "details", status: "Part of Catalog Generator", text: "Capture product attributes, inventory information, and category-specific fields as you build your catalog." },
] as const;

const marketplaces = [
  { id: "meesho", name: "Meesho", logo: "/marketplaces/meesho.png", width: 1080, height: 1080, status: "Integration paused" },
  { id: "amazon", name: "Amazon", logo: "/marketplaces/amazon.png", width: 2048, height: 1043, status: "Planned integration" },
  { id: "flipkart", name: "Flipkart", logo: "/marketplaces/flipkart.svg", width: 1200, height: 800, status: "Planned integration" },
];

const workflow = [
  { title: "Add your product", description: "Start with a clear product photo, choose a category, and fill in the details that matter to buyers.", icon: "upload", preview: "product-details" },
  { title: "Create with AI", description: "Draft a product title and description with Catalog Generator. Use AI Image Studio separately for image variations when the plan launches.", icon: "sparkles", preview: "catalog-generator" },
  { title: "Prepare your listing", description: "Review the generated details and images, then use the finished material when publishing your listing manually.", icon: "check", preview: "shipping-optimizer" },
] as const;

const faqs = [
  { question: "What can I do with Octewe?", answer: "Catalog Generator and Shipping Optimizer are standalone workspace tools. Product Details is part of Catalog Generator. AI Image Studio is planned as a separate subscription. Public access is in pre-launch." },
  { question: "How much does Octewe cost?", answer: "The main Octewe subscription is ₹349 per month and includes Shipping Optimizer. A separate AI Image Studio plan is proposed at ₹499 per month. Billing is still in pre-launch." },
  { question: "Can I connect my marketplace account?", answer: "Meesho integration is paused. Amazon and Flipkart integrations are planned. You can prepare listing content independently of a marketplace connection and publish it yourself." },
  { question: "Do I need an account to get started?", answer: "You can explore the demo and join the waitlist with your email. An Octewe account is required for workspace access, which is currently restricted during pre-launch." },
  { question: "Will Shipping Optimizer reduce my shipping charges?", answer: "Shipping Optimizer helps you prepare and compare product image variations. Final charges depend on how the marketplace calculates shipping for your product and shipment." },
  { id: "support", question: "Where can I get support?", answer: "A public support channel is pending. You can find current workspace access, pricing, and integration information here and join the waitlist for launch updates." },
];

const footer = [
  { name: "Product", links: [["Features", "#features"], ["Marketplaces", "#marketplaces"], ["Pricing", "#pricing"]] },
  { name: "Resources", links: [["How it works", "#how-it-works"], ["FAQs", "#faq"]] },
  { name: "Company", links: [["About Octewe", "#about"], ["Early access", "#early-access"]] },
  { name: "Support", links: [["Support availability", "#support"], ["Login", "/login"]] },
  { name: "Legal", links: [["Terms & privacy status", "#legal"]] },
];

type FeatureId = (typeof features)[number]["id"];

function FeaturePreview({ feature }: { feature: FeatureId }) {
  if (feature === "ai-product-images") {
    return <div className={`${styles.featurePreview} ${styles.imagePreview}`} aria-hidden="true">
      <div className={styles.previewTitle}><Icon name="images" /> AI Image Studio <span>Example</span></div>
      <div className={styles.previewToolbar}><b>Generated image variations</b><span>PNG</span></div>
      <div className={styles.variants}>
        {["Original", "Studio", "Lifestyle"].map((label) => <div key={label}><div className={styles.productBottle} /><small>{label}</small></div>)}
      </div>
      <div className={styles.previewFooter}><span>Compare compositions</span><span><Icon name="arrow" /> Download</span></div>
    </div>;
  }

  if (feature === "shipping-optimizer") {
    return <div className={`${styles.featurePreview} ${styles.shippingPreview}`} aria-hidden="true">
      <div className={styles.previewTitle}><Icon name="truck" /> Shipping Optimizer <span>Example</span></div>
      <div className={styles.previewToolbar}><b>Generated image variations</b><span>Product-only</span></div>
      <div className={`${styles.variants} ${styles.shippingVariants}`}>
        {["Original", "Studio 1", "Studio 2"].map((label) => <div key={label}><div className={styles.productBottle} /><small>{label}</small></div>)}
      </div>
      <div className={styles.previewFooter}><span>Compare compositions</span><span><Icon name="arrow" /> Download Selected</span></div>
    </div>;
  }

  const details = feature === "product-details";
  return <div className={`${styles.featurePreview} ${details ? styles.detailsPreview : styles.catalogPreview}`} aria-hidden="true">
    <div className={styles.previewTitle}><Icon name={details ? "details" : "catalog"} /> {details ? "Product Details" : "Catalog Generator"} <span>Example</span></div>
    <div className={styles.previewToolbar}><b>{details ? "Product & Inventory" : "Generated Catalogs"}</b><span>{details ? "Step 2 of 2" : "Catalog 1"}</span></div>
    {details ? <div className={styles.previewFields}>
      <div><small>Product name</small><b>Stainless steel bottle</b></div>
      <div><small>Material</small><b>Stainless steel</b></div>
      <div><small>Capacity</small><b>500 ml</b></div>
    </div> : <div className={styles.previewFields}>
      <div><small>Product title</small><b>Insulated Stainless Steel Bottle, 500 ml</b></div>
      <div><small>Description</small><b>Reusable bottle with a screw-top lid.</b></div>
    </div>}
    <div className={styles.previewFooter}><span>{details ? "Product attributes" : "Review draft details"}</span><span>{details ? "Product Description" : "Edit Product"}</span></div>
  </div>;
}

function LaptopPreview() {
  const sidebar: { label: string; icon: IconName }[] = [
    { label: "Dashboard", icon: "home" },
    { label: "Catalog Generator", icon: "catalog" },
    { label: "Shipping Optimizer", icon: "truck" },
    { label: "AI Image Studio", icon: "sparkles" },
  ];
  return <figure className={styles.laptop}>
    <div className={styles.laptopLid} aria-hidden="true">
      <div className={styles.screen}>
        <div className={styles.screenSidebar}>
          <div className={styles.screenBrand}><Image src="/octewe-mark.png" width={24} height={24} alt="" /><b className="octewe-wordmark">octewe</b></div>
          {sidebar.map(({ label, icon }, index) => <div className={styles.screenNav} data-selected={index === 0} key={label}><Icon name={icon} />{label}</div>)}
        </div>
        <div className={styles.screenMain}>
          <div className={styles.screenBar}>Dashboard <div><span>Demo data</span><i>O</i></div></div>
          <div className={styles.screenContent}>
            <strong className={styles.screenHeading}>Your business at a glance.</strong>
            <div className={styles.screenSection}><b>Business performance</b><span className={styles.screenMuted}>Last 30 days</span></div>
            <div className={styles.screenMetrics}>
              {[["Total Sales", "₹24,800"], ["Total Orders", "128"], ["Product Views", "3,240"], ["Total Clicks", "460"]].map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}
            </div>
            <div className={styles.screenAnalytics}>
              <div className={styles.screenChart}>
                <b>Sales performance</b><span>Illustrative revenue trend</span>
                <svg viewBox="0 0 220 85" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 18h220M0 41h220M0 64h220M0 84h220" stroke="#e2ebef" strokeWidth="1" />
                  <path d="M0 71 20 67 40 69 60 50 80 55 100 43 120 48 140 33 160 39 180 21 200 29 220 9V85H0Z" fill="#e9f5f9" />
                  <path d="M0 71 20 67 40 69 60 50 80 55 100 43 120 48 140 33 160 39 180 21 200 29 220 9" stroke="#3285a5" strokeWidth="2" fill="none" />
                </svg>
                <div className={styles.screenDates}><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div>
              </div>
              <div className={styles.screenQuick}><b>Quick actions</b><span><Icon name="catalog" /> Create Catalog</span><span><Icon name="truck" /> Shipping Optimizer</span><span><Icon name="sparkles" /> AI Image Studio</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className={styles.laptopBase} aria-hidden="true" />
    <figcaption>Octewe workspace preview · Illustrative demo data</figcaption>
  </figure>;
}

export default function HomePage() {
  return <div className={styles.marketing}>
    <a className={styles.skip} href="#main-content">Skip to content</a>
    <MarketingHeader />
    <main id="main-content" tabIndex={-1}>
      <section className={styles.hero} id="about" aria-labelledby="hero-title">
        <div className={styles.waves} aria-hidden="true" />
        <div className={`${styles.shell} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span /> AI workspace for online sellers</p>
            <h1 id="hero-title"><span>Create, List &amp; Grow</span>{" "}<span>Your Online Business</span>{" "}<em>with AI</em></h1>
            <p className={styles.lead}>Create product images, draft catalog content, and prepare your listings in one workspace built for online sellers.</p>
            <div className={styles.ctas}>
              <a className={styles.primary} href="#early-access">Get Started <Icon name="arrow" /></a>
              <DemoButton steps={workflow.map(({ title, description, preview }) => ({ title, description, preview: <FeaturePreview feature={preview} /> }))} />
            </div>
          </div>
          <LaptopPreview />
        </div>
      </section>

      <section className={styles.marketplaceBand} id="marketplaces" aria-labelledby="marketplace-title">
        <div className={`${styles.shell} ${styles.marketplaceGrid}`}>
          <div>
            <h2 id="marketplace-title">Prepare listings for your marketplace</h2>
            <p>Use standalone tools to prepare your content and publish it yourself.</p>
          </div>
          <ul className={styles.marketplaces}>
            {marketplaces.map(({ id, name, logo, width, height, status }) => <li key={id} id={id}>
              <div className={`${styles.marketplaceLogo} ${styles[id]}`}><Image src={logo} alt={name} width={width} height={height} sizes={id === "meesho" ? "38px" : "110px"} /></div>
              <span>{status}</span>
            </li>)}
          </ul>
        </div>
      </section>

      <section className={`${styles.shell} ${styles.section}`} id="features" aria-labelledby="feature-title">
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>The workspace</p>
          <h2 id="feature-title">Tools to prepare your next listing.</h2>
        </div>
        <div className={styles.featureGrid}>
          {features.map(({ id, title, icon, status, text }) => <article className={styles.featureCard} id={id} key={id}>
            <div className={styles.featureCopy}><span className={styles.iconTile}><Icon name={icon} /></span><h3>{title}</h3><p>{text}</p><span className={styles.featureStatus}>{status}</span></div>
            <FeaturePreview feature={id} />
          </article>)}
        </div>
      </section>

      <section className={styles.workflowBand} id="how-it-works" aria-labelledby="workflow-title">
        <div className={`${styles.shell} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow}>How it works</p>
            <h2 id="workflow-title">From product to listing in three steps.</h2>
          </div>
          <ol className={styles.workflow}>
            {workflow.map(({ title, description, icon }, index) => <li key={title}>
              <div className={styles.stepTop}><span className={styles.iconTile}><Icon name={icon} /></span><span className={styles.stepNumber}>STEP 0{index + 1}</span></div>
              <h3>{title}</h3><p>{description}</p>
            </li>)}
          </ol>
        </div>
      </section>

      <section className={`${styles.shell} ${styles.section} ${styles.pricing}`} id="pricing" aria-labelledby="pricing-title">
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Pricing</p>
          <h2 id="pricing-title">Choose your workspace.</h2>
          <p>Octewe is in pre-launch. Billing is pending.</p>
        </div>
        <div className={styles.planGrid}>
          <article className={`${styles.plan} ${styles.mainPlan}`}>
            <span className={styles.planStatus}>Main subscription</span>
            <h3>Octewe Workspace</h3>
            <p className={styles.price}><strong>₹349</strong><span> / month</span></p>
            <ul className={styles.planFeatures} aria-label="Shipping Optimizer features">
              <li><Icon name="check" /> Shipping Optimizer included</li>
              <li><Icon name="check" /> Create and compare product image variations</li>
              <li><Icon name="check" /> Download selected variations</li>
            </ul>
            <a className={styles.primary} href="#early-access">Join waitlist <Icon name="arrow" /></a>
          </article>
          <article className={styles.plan}>
            <span className={styles.planStatus}>Separate subscription · Proposed</span>
            <h3>AI Image Studio</h3>
            <p className={styles.price}><strong>₹499</strong><span> / month</span></p>
            <ul className={styles.planFeatures} aria-label="AI Image Studio features">
              <li><Icon name="check" /> Generate AI variations from a product photo</li>
              <li><Icon name="check" /> Choose an image output format</li>
              <li><Icon name="check" /> Review and download generated images</li>
            </ul>
            <a className={styles.secondary} href="#early-access">Join waitlist <Icon name="arrow" /></a>
          </article>
        </div>
      </section>

      <section className={styles.faqBand} id="faq" aria-labelledby="faq-title">
        <div className={`${styles.shell} ${styles.section} ${styles.faqGrid}`}>
          <div className={styles.sectionHead}><p className={styles.eyebrow}>FAQs</p><h2 id="faq-title">Frequently asked questions</h2></div>
          <div className={styles.faqList}>
            {faqs.map(({ id, question, answer }) => <details name="marketing-faq" id={id} key={question}>
              <summary>{question}<Icon name="chevron" /></summary><p>{answer}</p>
            </details>)}
          </div>
        </div>
      </section>

      <section className={styles.closing} id="early-access" aria-labelledby="closing-title">
        <div className={`${styles.shell} ${styles.closingGrid}`}>
          <div><p className={styles.eyebrow}>Early access</p><h2 id="closing-title">Ready for your next listing?</h2><p>Join the Octewe waitlist for launch updates and early access news.</p></div>
          <WaitlistForm />
        </div>
      </section>
    </main>
    <footer className={styles.footer}>
      <div className={`${styles.shell} ${styles.footerGrid}`}>
        <div><Link className={styles.brand} href="/" aria-label="Octewe home"><Image src="/octewe-mark.png" alt="" width={30} height={29} /><span className="octewe-wordmark">octewe</span></Link><p>AI workspace for online sellers.</p></div>
        {footer.map(({ name, links }) => <nav aria-label={`Footer ${name}`} key={name}><h2>{name}</h2><ul>{links.map(([label, target]) => <li key={label}><a href={target}>{label}</a></li>)}</ul></nav>)}
      </div>
      <div className={`${styles.shell} ${styles.footerBottom}`}><p>© 2026 Octewe</p><p id="legal">Terms of use and privacy policy are pending publication.</p></div>
    </footer>
  </div>;
}
