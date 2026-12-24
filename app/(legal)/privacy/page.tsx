import type { Metadata } from "next";
import LegalDocument from "../legal-document";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Octewe handles account information, waitlist signups, Google sign-in, and product content.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalDocument title="Privacy Policy"
    intro="How Octewe handles information when you visit the website, join the waitlist, or use the seller workspace."
    sections={[
      {
        id: "operator",
        title: "Who operates Octewe",
        body: <>
          <p>Octewe is the trade name for a proposed Indian sole proprietorship. This draft assumes that the proposed proprietor gives her informed consent and confirms that she will operate Octewe. Under that structure, the proprietor will be responsible for how Octewe handles personal information. The founder will manage technical and product development and carry out business operations within the authority she grants.</p>
          <p>The proprietor’s full legal name, principal business address, and official privacy and grievance contacts are awaiting confirmation before publication.</p>
        </>,
      },
      {
        id: "information",
        title: "Information we handle",
        body: <>
          <ul>
            <li><strong>Waitlist.</strong> We collect the email address you enter to manage early access and send launch updates.</li>
            <li><strong>Account.</strong> We collect your name, email address, and mobile number during account setup. Supabase Auth handles passwords for email/password accounts. Octewe uses email verification codes for account verification, sign-in, and password recovery. The mobile number is contact information and is unverified in the email-based flow.</li>
            <li><strong>Service operation.</strong> We use account identifiers, session and verification records, and usage counters to manage access, enforce request limits, and reduce abuse. If enabled, Cloudflare Turnstile helps check for automated abuse. Hosting and service providers may process request and diagnostic information in operating their services.</li>
          </ul>
        </>,
      },
      {
        id: "google",
        title: "Sign in with Google",
        body: <>
          <p>Google sign-in is implemented but pending public rollout. If it is enabled and you choose it, Google shares basic sign-in information with Supabase Auth. This can include your Google account identifier, your email address and its verification status, and basic profile information such as your name and profile picture. Octewe uses this information to identify your account, complete sign-in and account setup, and send the additional verification code to your email.</p>
          <p>The implemented sign-in flow does not request access to Gmail, Drive, contacts, or other Google account content. Google profile information is used for authentication and account setup and is separate from product content sent to AI services.</p>
        </>,
      },
      {
        id: "product-content",
        title: "Product content and AI",
        body: <>
          <ul>
            <li><strong>Catalog Generator and Product Details.</strong> Product details and attributes you submit are processed by Octewe. Candidate titles, description topics, and keyword sets derived from those inputs are sent to the OpenAI API for ranking. The optional Catalog Generator photo is previewed in your browser and is excluded from the catalog generation request.</li>
            <li><strong>Shipping Optimizer.</strong> Image preparation runs in your browser. If you use optional background removal, the browser may download public model files. The tool keeps the original and saved variations in this browser’s local history.</li>
            <li><strong>AI Image Studio.</strong> Public access is in pre-launch. When the feature is enabled and you request generation, Octewe sends the submitted photo and generation instructions to the OpenAI API to plan and generate variations. Provider processing and retention depend on the service and applicable settings. <a href="https://developers.openai.com/api/docs/guides/your-data">OpenAI API data controls</a>.</li>
          </ul>
          <p>Only submit information and images needed for your listing. Keep customer records, account credentials, and other sensitive information out of product uploads.</p>
        </>,
      },
      {
        id: "providers",
        title: "Service providers",
        body: <ul>
          <li><strong>Supabase</strong> provides authentication and database services for information such as account records, verification and usage controls, and waitlist emails. <a href="https://supabase.com/privacy">Supabase Privacy Policy</a>.</li>
          <li><strong>Google</strong> provides optional account sign-in. <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</li>
          <li><strong>Resend</strong> is the default delivery provider configured in the application for additional sign-in codes. Where Resend is used, it processes the recipient email address, the verification message, and delivery information. Supabase Auth handles delivery of signup and recovery messages using its configured email service. <a href="https://resend.com/legal/privacy-policy">Resend Privacy Policy</a>.</li>
          <li><strong>OpenAI</strong> processes inputs for the AI features described above.</li>
          <li><strong>Vercel</strong> hosts the public site. <a href="https://vercel.com/legal/privacy-policy">Vercel Privacy Policy</a>.</li>
        </ul>,
      },
      {
        id: "storage",
        title: "Cookies, retention, and local history",
        body: <>
          <p>Octewe uses authentication cookies to maintain sessions and carry verification steps between screens. Your browser stores your appearance preference and the Shipping Optimizer history for your account. Signing out ends the workspace session. Saved local batches remain in the browser so you can reopen them when you sign in again.</p>
          <p>You can delete individual batches or clear all Shipping Optimizer history from the tool. Clearing site data also removes browser settings and local history. Browser deletion applies to that browser and does not remove separately downloaded files or hosted records.</p>
        </>,
      },
      {
        id: "privacy-requests",
        title: "Indian privacy law and requests",
        body: <>
          <p>Indian privacy requirements apply according to their scope and commencement dates. These include the Information Technology Act, 2000 and its applicable rules on sensitive personal data, and the Digital Personal Data Protection Act, 2023 and its rules as their provisions take effect. Where applicable law provides these rights, you may request access to information about your personal data, correction or erasure, withdraw consent for processing that relies on consent, or raise a privacy grievance.</p>
          <p>The privacy and grievance contacts, request process, hosted retention periods, and effective date are awaiting founder confirmation before publication.</p>
        </>,
      },
    ]}
  />;
}
