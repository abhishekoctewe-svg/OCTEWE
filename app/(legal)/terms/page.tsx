import type { Metadata } from "next";
import Link from "next/link";
import LegalDocument from "../legal-document";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Draft terms for Octewe’s pre-launch website, seller workspace, and AI-assisted listing tools.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalDocument title="Terms of Service"
    intro="Draft terms for using the Octewe website and seller workspace during pre-launch."
    sections={[
      {
        id: "operator",
        title: "Who operates Octewe",
        body: <>
          <p>Octewe is the trade name for a proposed Indian sole proprietorship. Subject to her informed consent and final confirmation, the individual proprietor will own the business and operate the website and workspace under that trade name. The founder will manage technical and product development and carry out business operations within the authority the proprietor grants.</p>
          <p>The proprietor’s full legal name, principal business address, and official legal and support contacts are awaiting confirmation before publication.</p>
        </>,
      },
      {
        id: "service",
        title: "The service and early access",
        body: <p>The public website and waitlist are available during pre-launch. The Catalog Generator, Product Details, and Shipping Optimizer are standalone workspace tools with restricted access. Joining the waitlist does not guarantee workspace access. Google sign-in and public access to AI Image Studio are pending rollout. Marketplace automation is paused, and sellers publish listings themselves through the marketplaces they use.</p>,
      },
      {
        id: "accounts",
        title: "Accounts and acceptable use",
        body: <p>Use accurate account information and keep your password and verification codes private. Use only accounts and materials you are authorized to access. Respect request limits and access controls. Do not use Octewe to submit unlawful or misleading content, interfere with the service, or impersonate another seller or business.</p>,
      },
      {
        id: "content",
        title: "Your inputs and outputs",
        body: <>
          <p>Only upload material you have the right to use and share for processing. By requesting a feature, you authorize Octewe and the relevant providers described in the <Link href="/privacy">Privacy Policy</Link> to process those inputs to provide the requested feature.</p>
          <p>AI-assisted drafts and edited images can be incomplete or inaccurate. Review and correct results before using them. Check that descriptions, product attributes, and images represent what customers will receive, and follow any applicable marketplace rules and disclosure requirements. Keep copies of exports you need, since browser history can be cleared or evicted.</p>
        </>,
      },
      {
        id: "marketplaces",
        title: "Marketplaces and shipping",
        body: <p>You manage your marketplace accounts, listings, and shipments separately. Shipping Optimizer prepares listing images. Marketplace rules and shipment details determine shipping charges. Octewe makes no promise about shipping charges, marketplace acceptance, or listing results.</p>,
      },
      {
        id: "pricing",
        title: "Plans and billing",
        body: <p>The published pre-launch Workspace price is ₹349 per month and includes Shipping Optimizer. A separate AI Image Studio plan is proposed at ₹499 per month. Billing is still in pre-launch. Final billing, renewal, cancellation, and refund terms are pending confirmation.</p>,
      },
      {
        id: "consumer-rights",
        title: "Consumer rights and grievances",
        body: <>
          <p>These terms preserve any rights and remedies available under applicable Indian law, including the Consumer Protection Act, 2019 and the Consumer Protection (E-Commerce) Rules, 2020, as amended, where applicable.</p>
          <p>The grievance contact and process, any required grievance officer details, the effective date, and any additional dispute terms are awaiting founder confirmation before publication.</p>
        </>,
      },
    ]}
  />;
}
