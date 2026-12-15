import { Metadata } from "next";
import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export const metadata: Metadata = {
  title: "Delete Your Account - The Power Trainer",
  description:
    "How to delete your The Power Trainer account and associated data, from the Android app, the website, or by email.",
  alternates: { canonical: "/delete-account" },
};

const SUPPORT_EMAIL = "supporttpt@gmail.com";

export default function DeleteAccountPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-4 xl:px-12 2xl:px-16 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 md:p-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Delete your account</h1>
          <p className="text-gray-500 mb-8">
            Applies to The Power Trainer website and The Power Trainer Android app (published on Google Play by
            NexaVelos on behalf of The Power Trainer).
          </p>

          <div className="space-y-8 text-gray-600">
            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Option 1: In the Android app</h2>
              <ol className="list-decimal pl-6 space-y-2">
                <li>Open The Power Trainer app and log in.</li>
                <li>
                  Go to <strong>Profile</strong> and scroll down to <strong>Delete Account</strong>.
                </li>
                <li>Confirm. Your account is deleted immediately and you are signed out.</li>
              </ol>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Option 2: On the website</h2>
              <ol className="list-decimal pl-6 space-y-2">
                <li>
                  <Link href="/login" className="text-emerald-700 font-medium underline">
                    Log in
                  </Link>{" "}
                  to your account.
                </li>
                <li>
                  Open{" "}
                  <Link href="/profile" className="text-emerald-700 font-medium underline">
                    Profile
                  </Link>{" "}
                  and use <strong>Delete Account</strong>.
                </li>
                <li>Confirm with your password. Deletion is immediate.</li>
              </ol>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Option 3: By email (if you can&apos;t log in)</h2>
              <p>
                Email{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=Account%20deletion%20request`}
                  className="text-emerald-700 font-medium underline"
                >
                  {SUPPORT_EMAIL}
                </a>{" "}
                from the email address registered on your account, with the subject &quot;Account deletion
                request&quot;. We verify the request and delete the account within 7 days, and confirm by email.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">What is deleted</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>Your profile: name, email address, phone number and password.</li>
                <li>All saved delivery addresses.</li>
                <li>Your order history, including UPI transaction references you entered.</li>
                <li>All active login sessions on every device.</li>
              </ul>
              <p className="mt-3">
                Your cart and wishlist are stored only on your device or browser; they are cleared when you sign
                out, clear the app&apos;s data, or uninstall the app.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">What may be kept, and for how long</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  Encrypted server backups may still contain your data for up to <strong>14 days</strong>, after
                  which those backups are permanently overwritten.
                </li>
                <li>
                  Records we are legally required to keep (for example tax invoices) are retained only for the period
                  the law requires and are not used for any other purpose.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Questions</h2>
              <p>
                See our{" "}
                <Link href="/privacy" className="text-emerald-700 font-medium underline">
                  Privacy Policy
                </Link>{" "}
                or contact {SUPPORT_EMAIL}.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
